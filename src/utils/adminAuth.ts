// Only the salted double-hash verifier is stored in client code — never the plaintext password or proof token.
const ADMIN_VERIFIER_B64 = '1p1BiFMPcsGMd3EsOIMaZoqiRyh/69y9uAlbaC5e0Fo=';

export async function sha256Bytes(value: string): Promise<Uint8Array> {
  const encoded = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return new Uint8Array(digest);
}

export async function sha256Hex(value: string): Promise<string> {
  const bytes = await sha256Bytes(value);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function sha256Base64(value: string): Promise<string> {
  const bytes = await sha256Bytes(value);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export async function verifyAdminPassword(password: string): Promise<string | null> {
  const trimmed = password.trim();
  if (!trimmed) return null;
  const proofHex = await sha256Hex(trimmed);
  const verifierB64 = await sha256Base64(`peksis25:${proofHex}`);
  if (verifierB64 !== ADMIN_VERIFIER_B64) {
    return null;
  }
  return proofHex;
}
