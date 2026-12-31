/** Selects a field, or the text inside any other element. */
function select(source: HTMLElement | null): void {
  if (source instanceof HTMLTextAreaElement || source instanceof HTMLInputElement) {
    source.focus();
    source.select();
  } else if (source) {
    window.getSelection()?.selectAllChildren(source);
  }
}

/**
 * Copies text. When the browser refuses, it selects the same text on the page and tries the older
 * way, so the person can still copy it by hand. Returns false when that is what is left to do.
 */
export async function copyText(text: string, source: () => HTMLElement | null): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    select(source());
    try {
      return document.execCommand('copy');
    } catch {
      return false;
    }
  }
}
