import { useEffect, useRef } from 'react';
import type { Ribbons } from '../lib/ribbons';
import { startRibbons } from '../lib/ribbons';

/** Ribbons of light. "bright" scrolls away with the hero, "dim" stays behind working pages. */
export function Backdrop({ mode }: { mode: 'bright' | 'dim' }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ribbonsRef = useRef<Ribbons | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ribbons = startRibbons(canvas);
    if (!ribbons) return;
    ribbonsRef.current = ribbons;
    canvas.dataset.ready = 'true';

    const still = window.matchMedia('(prefers-reduced-motion: reduce)');
    let onScreen = true;
    let lost = false;
    const update = () =>
      ribbons.setRunning(onScreen && !lost && !document.hidden && !still.matches);
    const onLost = () => {
      lost = true;
      delete canvas.dataset.ready;
      update();
    };
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry?.isIntersecting ?? true;
      update();
    });

    observer.observe(canvas);
    document.addEventListener('visibilitychange', update);
    still.addEventListener('change', update);
    canvas.addEventListener('webglcontextlost', onLost);
    update();
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', update);
      still.removeEventListener('change', update);
      canvas.removeEventListener('webglcontextlost', onLost);
      ribbons.dispose();
      ribbonsRef.current = null;
    };
  }, []);

  useEffect(() => {
    ribbonsRef.current?.setRate(mode === 'bright' ? 30 : 15);
  }, [mode]);

  return (
    <div className="backdrop" data-mode={mode} aria-hidden="true">
      <canvas ref={canvasRef} className="backdrop-light" />
      <div className="backdrop-grain" />
    </div>
  );
}
