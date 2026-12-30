/** Space kept between the revealed part and the edge, so it never touches it. */
const MARGIN = 16;

/**
 * Scrolls a container just enough to show a part of it, and never moves the page. It jumps, so a
 * line that fades in is already in view.
 */
export function reveal(container: HTMLElement, part: DOMRect): void {
  const view = container.getBoundingClientRect();
  if (view.height === 0) return;
  const above = part.top - MARGIN - view.top;
  const below = part.bottom + MARGIN - view.bottom;
  if (above < 0) container.scrollTop += above;
  else if (below > 0) container.scrollTop += Math.min(below, above);
}
