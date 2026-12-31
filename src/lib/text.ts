const NONE = /^(?:none|no|nope|nothing|n\/?a|not applicable|-+)[.!]?$/i;

/** True when a free-text answer only says there is nothing to add. */
export const isNone = (text: string): boolean => NONE.test(text.trim());

export const isBlank = (text: string): boolean => text.trim() === '';

/** Trims the ends, normalizes line breaks and collapses runs of blank lines. */
export const tidy = (text: string): string =>
  text
    .replace(/\r\n?/g, '\n')
    .replace(/(?<![ \t])[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

export const formatCount = (count: number): string => count.toLocaleString('en-US');

/** File name for the downloaded brief. Falls back when the name has no usable letters. */
export function fileName(projectName: string): string {
  const slug = projectName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return slug ? `${slug}-brief.txt` : 'brief.txt';
}
