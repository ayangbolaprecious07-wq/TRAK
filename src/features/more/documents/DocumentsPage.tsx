import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CloudDownload,
  Download,
  Eye,
  FileImage,
  FileText,
  Folder,
  HardDriveDownload,
  Plus,
  Trash2,
} from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input, Select } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/features/auth/AuthContext';
import { db } from '@/lib/dexie';
import {
  deleteDocument,
  formatFileSize,
  getDocumentBlob,
  uploadDocument,
} from '@/services/documentService';
import type { DocumentCategory, DocumentRecord } from '@/types/database';

const CATEGORIES: Array<{
  key: DocumentCategory;
  label: string;
}> = [
  { key: 'siwes_docs', label: 'SIWES Docs' },
  { key: 'reports', label: 'Reports' },
  { key: 'letters', label: 'Letters' },
  { key: 'others', label: 'Others' },
];

export function DocumentsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedCategory, setSelectedCategory] = useState<
    DocumentCategory | 'all'
  >('all');
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [docTitle, setDocTitle] = useState('');
  const [docCategory, setDocCategory] =
    useState<DocumentCategory>('siwes_docs');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const [previewDoc, setPreviewDoc] = useState<DocumentRecord | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [deletingDoc, setDeletingDoc] = useState<DocumentRecord | null>(null);

  const documents = useLiveQuery(
    async () => {
      if (!user) return [];
      const rows = await db.documents
        .where('user_id')
        .equals(user.id)
        .toArray();
      return rows.sort((a, b) => b.created_at.localeCompare(a.created_at));
    },
    [user?.id],
    []
  );

  const cachedBlobs = useLiveQuery(
    async () => {
      if (!user) return [];
      return db.document_blobs.where('user_id').equals(user.id).toArray();
    },
    [user?.id],
    []
  );

  const cachedIds = useMemo(
    () => new Set(cachedBlobs.map((b) => b.id)),
    [cachedBlobs]
  );

  const filteredDocs = useMemo(() => {
    if (selectedCategory === 'all') return documents;
    return documents.filter((d) => d.category === selectedCategory);
  }, [documents, selectedCategory]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleUpload = async () => {
    if (!user || !selectedFile) return;
    setUploading(true);
    try {
      await uploadDocument({
        userId: user.id,
        file: selectedFile,
        title: docTitle || selectedFile.name,
        category: docCategory,
      });
      showToast('Document uploaded and cached for offline viewing.', 'success');
      setUploadModalOpen(false);
      setDocTitle('');
      setSelectedFile(null);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Document upload failed.',
        'error'
      );
    } finally {
      setUploading(false);
    }
  };

  const handlePreview = async (doc: DocumentRecord) => {
    if (!user) return;
    try {
      const { blob } = await getDocumentBlob(user.id, doc, {
        saveOffline: true,
      });
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      const url = URL.createObjectURL(blob);
      setPreviewUrl(url);
      setPreviewDoc(doc);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Unable to open document.',
        'error'
      );
    }
  };

  const handleDownload = async (doc: DocumentRecord) => {
    if (!user) return;
    try {
      const { blob } = await getDocumentBlob(user.id, doc, {
        saveOffline: true,
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = doc.file_name;
      anchor.click();
      URL.revokeObjectURL(url);
      showToast('Document downloaded and available offline.', 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Unable to download document.',
        'error'
      );
    }
  };

  return (
    <div className="space-y-4">
      {/* 2x2 Category Folder Grid matching reference */}
      <div className="grid grid-cols-2 gap-3">
        {CATEGORIES.map((cat) => {
          const count = documents.filter((d) => d.category === cat.key).length;
          const active = selectedCategory === cat.key;
          return (
            <button
              key={cat.key}
              type="button"
              onClick={() =>
                setSelectedCategory((prev) =>
                  prev === cat.key ? 'all' : cat.key
                )
              }
              className="text-left"
            >
              <Card
                className={`flex flex-col items-center py-4 text-center transition-colors ${
                  active ? 'border-[var(--ih-primary)] ring-1 ring-[var(--ih-primary)]' : ''
                }`}
              >
                <Folder className="h-7 w-7 text-[var(--ih-primary)]" />
                <p className="mt-2 text-sm font-bold text-[var(--ih-text)]">
                  {cat.label}
                </p>
                <p className="text-xs text-[var(--ih-text-secondary)]">
                  {count} {count === 1 ? 'file' : 'files'}
                </p>
              </Card>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-[var(--ih-text)]">
          {selectedCategory === 'all'
            ? 'All Uploaded Files'
            : CATEGORIES.find((c) => c.key === selectedCategory)?.label}
        </h2>
        <div className="flex items-center gap-2">
          {selectedCategory !== 'all' && (
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className="text-xs font-semibold text-[var(--ih-primary)] hover:underline"
            >
              Show all
            </button>
          )}
          <Button
            size="sm"
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => setUploadModalOpen(true)}
          >
            Upload
          </Button>
        </div>
      </div>

      {filteredDocs.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-5 w-5" />}
          title="Upload your first document"
          description="Supported formats: PDF and images (JPG, JPEG, PNG, WebP) up to 10 MB. DOCX files are not supported."
          action={
            <Button
              size="sm"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => setUploadModalOpen(true)}
            >
              Upload Document
            </Button>
          }
        />
      ) : (
        <div className="space-y-2.5">
          {filteredDocs.map((doc) => {
            const isCached = cachedIds.has(doc.id);
            const isPdf = doc.mime_type === 'application/pdf';

            return (
              <Card
                key={doc.id}
                className="flex items-center justify-between gap-3 py-3.5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--ih-primary-soft)] text-[var(--ih-primary)]">
                    {isPdf ? (
                      <FileText className="h-5 w-5" />
                    ) : (
                      <FileImage className="h-5 w-5" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[var(--ih-text)]">
                      {doc.title}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[var(--ih-text-secondary)]">
                      <span>{formatFileSize(doc.file_size)}</span>
                      {isCached ? (
                        <Badge variant="success">
                          <HardDriveDownload className="h-3 w-3" />
                          Offline ready
                        </Badge>
                      ) : (
                        <Badge variant="neutral">
                          <CloudDownload className="h-3 w-3" />
                          Online
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => void handlePreview(doc)}
                    aria-label="Preview document"
                    className="rounded-xl p-2 text-[var(--ih-primary)] hover:bg-[var(--ih-primary-soft)]"
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDownload(doc)}
                    aria-label="Download document"
                    className="rounded-xl p-2 text-[var(--ih-primary)] hover:bg-[var(--ih-primary-soft)]"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingDoc(doc)}
                    aria-label="Delete document"
                    className="rounded-xl p-2 text-[var(--ih-danger)] hover:bg-[var(--ih-danger-soft)]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Upload Modal */}
      <Modal
        open={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        title="Upload Document"
        subtitle="Only PDF, JPG, JPEG, PNG, and WebP files (max 10 MB) are supported."
      >
        <div className="space-y-4">
          <Input
            label="Document Title"
            value={docTitle}
            onChange={(e) => setDocTitle(e.target.value)}
          />

          <Select
            label="Category"
            value={docCategory}
            onChange={(e) =>
              setDocCategory(e.target.value as DocumentCategory)
            }
          >
            {CATEGORIES.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </Select>

          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-[var(--ih-text-secondary)]">
              Select File (PDF or Image only)
            </span>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,image/jpeg,image/png,image/webp,.pdf,.jpg,.jpeg,.png,.webp"
              onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
              className="block w-full rounded-2xl border border-[var(--ih-border)] bg-[var(--ih-surface)] p-2.5 text-xs text-[var(--ih-text)] file:mr-3 file:rounded-xl file:border-0 file:bg-[var(--ih-primary-soft)] file:px-3 file:py-1.5 file:font-semibold file:text-[var(--ih-primary)]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setUploadModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              loading={uploading}
              disabled={!selectedFile}
              onClick={() => void handleUpload()}
            >
              Upload File
            </Button>
          </div>
        </div>
      </Modal>

      {/* Preview Modal */}
      <Modal
        open={Boolean(previewDoc && previewUrl)}
        onClose={() => {
          setPreviewDoc(null);
          if (previewUrl) URL.revokeObjectURL(previewUrl);
          setPreviewUrl(null);
        }}
        title={previewDoc?.title ?? 'Preview'}
        maxWidthClass="max-w-2xl"
      >
        {previewDoc && previewUrl && (
          <div className="space-y-3">
            {previewDoc.mime_type === 'application/pdf' ? (
              <iframe
                src={previewUrl}
                title={previewDoc.title}
                className="h-[65dvh] w-full rounded-2xl border border-[var(--ih-border)]"
              />
            ) : (
              <img
                src={previewUrl}
                alt={previewDoc.title}
                className="max-h-[65dvh] w-full rounded-2xl object-contain"
              />
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingDoc)}
        title="Delete Document"
        description={
          deletingDoc
            ? `Permanently delete "${deletingDoc.title}" from Supabase Storage and your offline cache?`
            : ''
        }
        onClose={() => setDeletingDoc(null)}
        onConfirm={async () => {
          if (!user || !deletingDoc) return;
          try {
            await deleteDocument(user.id, deletingDoc);
            showToast('Document deleted.', 'success');
          } catch (err) {
            showToast(
              err instanceof Error ? err.message : 'Unable to delete document.',
              'error'
            );
          } finally {
            setDeletingDoc(null);
          }
        }}
      />
    </div>
  );
}