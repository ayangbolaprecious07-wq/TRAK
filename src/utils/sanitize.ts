const CONTROL_CHARS_REGEX = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export function sanitizeText(value: string): string {
  return value.replace(CONTROL_CHARS_REGEX, '').trim();
}

export function sanitizeNullableText(value?: string | null): string | null {
  if (!value) return null;
  const cleaned = sanitizeText(value);
  return cleaned.length > 0 ? cleaned : null;
}

/**
 * Strips path separators, traversal tokens, and unsafe characters from uploaded filenames.
 */
export function sanitizeFileName(fileName: string): string {
  const baseName = fileName.split(/[\\/]/).pop() ?? 'document';
  const cleaned = baseName
    .replace(/\.\.+/g, '.')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/^_+/, '')
    .slice(0, 120);

  return cleaned.length > 0 ? cleaned : `document_${Date.now()}`;
}

export function formatSafePhoneHref(phone?: string | null): string | null {
  if (!phone) return null;
  const normalized = phone.replace(/[^+\d]/g, '');
  if (normalized.length < 7 || normalized.length > 20) return null;
  return `tel:${normalized}`;
}

export function formatSafeMailtoHref(email?: string | null): string | null {
  if (!email) return null;
  const trimmed = email.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return null;
  return `mailto:${encodeURIComponent(trimmed)}`;
}

export function getInitials(fullName?: string | null): string {
  if (!fullName) return '';
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ''}${parts[parts.length - 1]![0] ?? ''}`.toUpperCase();
}