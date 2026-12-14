const SAFE_ASSET_PATH_RE = /^\/assets\/[a-zA-Z0-9_\-./]+$/;
const SAFE_DATA_IMAGE_RE = /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i;
const HAS_SCHEME_RE = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;

function stripControlChars(value: string): string {
  return value.replace(/[\u0000-\u001F\u007F]/g, '').trim();
}

export function isSafeHttpUrl(rawUrl: string): boolean {
  const cleaned = stripControlChars(rawUrl);
  if (!cleaned || /\s/.test(cleaned)) return false;
  try {
    const parsed = new URL(cleaned);
    return (
      (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
      !parsed.username &&
      !parsed.password
    );
  } catch {
    return false;
  }
}

export function sanitizeExternalHref(rawUrl: string, fallbackBase = 'https://instagram.com/'): string {
  const cleaned = stripControlChars(rawUrl);
  if (!cleaned) return fallbackBase || '#';

  if (HAS_SCHEME_RE.test(cleaned)) {
    return isSafeHttpUrl(cleaned) ? cleaned : fallbackBase || '#';
  }

  if (cleaned.startsWith('@')) {
    const handle = cleaned.slice(1).replace(/^\/+/, '');
    if (!handle || /\s/.test(handle)) return fallbackBase || '#';
    return `https://instagram.com/${encodeURIComponent(handle)}`;
  }

  if (cleaned.startsWith('//')) {
    const candidate = `https:${cleaned}`;
    return isSafeHttpUrl(candidate) ? candidate : fallbackBase || '#';
  }

  if (cleaned.includes('.') && !/\s/.test(cleaned)) {
    const candidate = `https://${cleaned}`;
    return isSafeHttpUrl(candidate) ? candidate : fallbackBase || '#';
  }

  if (fallbackBase && !/\s/.test(cleaned)) {
    return `${fallbackBase}${encodeURIComponent(cleaned)}`;
  }

  return '#';
}

export function sanitizeImageSrc(rawSrc: string): string {
  const cleaned = stripControlChars(rawSrc);
  if (!cleaned) return '';

  if (SAFE_ASSET_PATH_RE.test(cleaned) && !cleaned.includes('..')) {
    return cleaned;
  }

  if (SAFE_DATA_IMAGE_RE.test(cleaned)) {
    return cleaned;
  }

  if (isSafeHttpUrl(cleaned)) {
    return cleaned;
  }

  return '';
}
