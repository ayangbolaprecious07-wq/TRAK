import { db } from '@/lib/dexie';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';
import { sanitizeFileName, sanitizeText } from '@/utils/sanitize';
import { validateDocumentFile } from '@/utils/validation';
import type { DocumentCategory, DocumentRecord } from '@/types/database';

const STORAGE_BUCKET = 'student-documents';

export async function uploadDocument(params: {
  userId: string;
  file: File;
  title: string;
  category: DocumentCategory;
}): Promise<DocumentRecord> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase must be configured to upload documents.');
  }
  if (!navigator.onLine) {
    throw new Error('Document uploads require an active internet connection.');
  }

  const validation = await validateDocumentFile(params.file);
  if (!validation.valid || !validation.detectedMime) {
    throw new Error(validation.error ?? 'Invalid document file.');
  }

  const safeName = sanitizeFileName(params.file.name);
  const documentId = crypto.randomUUID();
  const storagePath = `${params.userId}/${documentId}_${safeName}`;
  const supabase = getSupabaseClient();

  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(storagePath, params.file, {
      contentType: validation.detectedMime,
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`Storage upload failed: ${uploadError.message}`);
  }

  const now = new Date().toISOString();
  const metadata: DocumentRecord = {
    id: documentId,
    user_id: params.userId,
    title: sanitizeText(params.title) || safeName,
    category: params.category,
    file_name: safeName,
    mime_type: validation.detectedMime,
    file_size: params.file.size,
    storage_path: storagePath,
    created_at: now,
    updated_at: now,
    version: 1,
  };

  const { data: inserted, error: dbError } = await supabase
    .from('documents')
    .insert(metadata)
    .select('*')
    .single();

  if (dbError || !inserted) {
    await supabase.storage.from(STORAGE_BUCKET).remove([storagePath]);
    throw new Error(dbError?.message ?? 'Failed to save document metadata.');
  }

  await db.documents.put(inserted as DocumentRecord);
  // Cache uploaded file locally right away so it is immediately available offline
  await db.document_blobs.put({
    id: documentId,
    user_id: params.userId,
    file_name: safeName,
    mime_type: validation.detectedMime,
    blob: params.file,
    cached_at: now,
  });

  return inserted as DocumentRecord;
}

export async function getDocumentBlob(
  userId: string,
  doc: DocumentRecord,
  options: { saveOffline?: boolean } = {}
): Promise<{ blob: Blob; fromCache: boolean }> {
  if (doc.user_id !== userId) {
    throw new Error('Unauthorized document access.');
  }

  const cached = await db.document_blobs.get(doc.id);
  if (cached && cached.user_id === userId) {
    return { blob: cached.blob, fromCache: true };
  }

  if (!navigator.onLine) {
    throw new Error(
      'This document has not been saved for offline access yet. Connect to the internet to download it.'
    );
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .download(doc.storage_path);

  if (error || !data) {
    throw new Error(error?.message ?? 'Unable to download document.');
  }

  if (options.saveOffline !== false) {
    await db.document_blobs.put({
      id: doc.id,
      user_id: userId,
      file_name: doc.file_name,
      mime_type: doc.mime_type,
      blob: data,
      cached_at: new Date().toISOString(),
    });
  }

  return { blob: data, fromCache: false };
}

export async function removeOfflineCachedDocument(
  userId: string,
  docId: string
): Promise<void> {
  const cached = await db.document_blobs.get(docId);
  if (cached && cached.user_id === userId) {
    await db.document_blobs.delete(docId);
  }
}

export async function deleteDocument(
  userId: string,
  doc: DocumentRecord
): Promise<void> {
  if (doc.user_id !== userId) {
    throw new Error('Unauthorized document deletion.');
  }
  if (!navigator.onLine) {
    throw new Error('Deleting remote documents requires an internet connection.');
  }

  const supabase = getSupabaseClient();
  await supabase.storage.from(STORAGE_BUCKET).remove([doc.storage_path]);

  const { error } = await supabase
    .from('documents')
    .delete()
    .eq('id', doc.id)
    .eq('user_id', userId);

  if (error) {
    throw new Error(error.message);
  }

  await db.documents.delete(doc.id);
  await db.document_blobs.delete(doc.id);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}