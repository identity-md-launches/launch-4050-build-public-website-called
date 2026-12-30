import { useEffect, useRef, useState } from 'react';
import type { Check, Level } from '../lib/checks';
import { buildHash } from '../lib/router';
import type { BriefType } from '../lib/types';
import { useNewcomers } from '../lib/useNewcomers';

const EXIT_MS = 200;

/** Keeps a cleared item on screen just long enough to fade out. */
function useFadingChecks(checks: Check[]): (Check & { leaving?: boolean })[] {
  const [leaving, setLeaving] = useState<Check[]>([]);
  const previous = useRef(checks);

  useEffect(() => {
    const removed = previous.current.filter(({ id }) => !checks.some((c) => c.id === id));
    previous.current = checks;
    if (removed.length === 0) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // An item can clear again before its last fade ends. Only the newest copy stays.
    setLeaving((items) => [
      ...items.filter(({ id }) => !removed.some((item) => item.id === id)),
      ...removed,
    ]);
    window.setTimeout(
      () => setLeaving((items) => items.filter((item) => !removed.includes(item))),
      EXIT_MS,
    );
  }, [checks]);

  const gone = leaving.filter(({ id }) => !checks.some((c) => c.id === id));
  return [...checks, ...gone.map((item) => ({ ...item, leaving: true }))];
}

const GROUPS: [Level, string][] = [
  ['fix', 'Needs fixing'],
  ['check', 'Worth checking'],
];

export function Checklist({ checks, type }: { checks: Check[]; type: BriefType }) {
  const items = useFadingChecks(checks);
  const enter = useNewcomers(checks.length === 0 ? ['clear'] : checks.map(({ id }) => id));
  const count = (level: Level) => checks.filter((c) => c.level === level).length;
  const summary =
    checks.length === 0
      ? 'No common problems found'
      : `${count('fix')} needs fixing, ${count('check')} worth checking`;

  return (
    <>
      <p className="visually-hidden" role="status">
        {summary}
      </p>
      {checks.length === 0 && (
        <p className={`all-clear ${enter('clear')}`}>
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <path d="M2.5 8.5 6.5 12.5 13.5 4" fill="none" stroke="currentColor" strokeWidth="2" />
          </svg>
          No common problems found
        </p>
      )}
      {GROUPS.map(([level, name]) => {
        const group = items.filter((item) => item.level === level);
        if (group.length === 0) return null;
        return (
          <section key={level} className="check-group" data-level={level}>
            <h3 className="label check-group-title">
              <span className="check-mark" aria-hidden="true" />
              {name}
              <span className="muted">{count(level)}</span>
            </h3>
            <ul>
              {group.map((item) => (
                <li
                  key={item.id}
                  className={`check ${item.leaving ? 'leave' : enter(item.id)}`}
                  aria-hidden={item.leaving}
                >
                  <div>
                    <p>{item.title}</p>
                    <p className="small muted">{item.advice}</p>
                  </div>
                  {item.step !== undefined && !item.leaving && (
                    <a className="text-link small" href={buildHash(type, item.step)}>
                      Edit<span className="visually-hidden"> answer: {item.title}</span>
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}
