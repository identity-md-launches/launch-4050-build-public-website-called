import type { RefObject } from 'react';
import { useLayoutEffect, useRef } from 'react';
import { blockKey } from '../components/BriefView';
import type { BriefSection } from './brief';
import { reveal } from './reveal';

const blockTexts = (sections: BriefSection[]) =>
  new Map(
    sections.flatMap(({ heading, blocks }) =>
      blocks.map(({ id, text }): [string, string] => [blockKey(heading, id), text]),
    ),
  );

/** Where the change ends in the new text: everything after this point is as it was before. */
function changeEnd(before: string, after: string): number {
  let same = 0;
  const most = Math.min(before.length, after.length);
  while (same < most && before.at(-1 - same) === after.at(-1 - same)) same += 1;
  return after.length - same;
}

/**
 * Keeps the part of the brief that an answer changes in view. A person who is reading the panel,
 * with the pointer or the focus in it, keeps their place.
 */
export function useFollowBrief(sections: BriefSection[]): RefObject<HTMLDivElement | null> {
  const panelRef = useRef<HTMLDivElement>(null);
  const lastRef = useRef<Map<string, string> | null>(null);

  useLayoutEffect(() => {
    const texts = blockTexts(sections);
    const last = lastRef.current;
    lastRef.current = texts;
    const panel = panelRef.current;
    if (!last || !panel) return;
    const changed = [...texts].find(([key, text]) => last.get(key) !== text);
    if (!changed || panel.matches(':hover, :focus-within')) return;

    const [key, text] = changed;
    const block = panel.querySelector(`[data-block="${CSS.escape(key)}"]`);
    if (!block) return;
    const box = block.getBoundingClientRect();
    const line = block.lastChild;
    if (box.height < panel.clientHeight / 2 || !line) return reveal(panel, box);
    // A long answer does not fit, so show the line being typed.
    const end = Math.max(changeEnd(last.get(key) ?? '', text), 1);
    const range = document.createRange();
    range.setStart(line, end - 1);
    range.setEnd(line, end);
    reveal(panel, range.getBoundingClientRect());
  }, [sections]);

  return panelRef;
}
