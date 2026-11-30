/**
 * Password protection for short links uses a SHA-256 digest rather than bcrypt:
 * it runs on both the Node (server action) and Edge (redirect route) runtimes
 * with no dependency, which matters for a fire-and-forget redirect. A digest is
 * acceptable here because the value guards a public redirect target, not an
 * account credential.
 */
export async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}
