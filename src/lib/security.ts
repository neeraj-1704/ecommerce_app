/**
 * Lightweight defense-in-depth sanitizer for user-generated text.
 * React already escapes JSX text nodes, and this strips HTML tags & control chars
 * before persisting comments, names, or delivery notes.
 */
export function sanitizeUserText(input: string): string {
  return input
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim();
}
