import { useState } from 'react';

/**
 * Tells which items were added after the first render. Content that is there when a page opens
 * shows at once, and only a newly added line fades in.
 */
export function useNewcomers(ids: string[]): (id: string) => string {
  const [first] = useState(() => new Set(ids));
  return (id) => (first.has(id) ? '' : 'enter');
}
