import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

export default function CustomCursor() {
  const cursorRef = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState<string>('');
  const [isPointerHover, setIsPointerHover] = useState(false);
  const [isDarkReticle, setIsDarkReticle] = useState(false);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const media = window.matchMedia('(hover: hover) and (pointer: fine)');
    if (!media.matches) return;

    setEnabled(true);
    document.body.classList.add('custom-cursor-ready');

    return () => {
      document.body.classList.remove('custom-cursor-ready');
    };
  }, []);

  useEffect(() => {
    if (!enabled || !cursorRef.current) return;

    const el = cursorRef.current;
    const xTo = gsap.quickTo(el, 'x', { duration: 0.18, ease: 'power3.out' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.18, ease: 'power3.out' });

    const handleMove = (e: MouseEvent) => {
      xTo(e.clientX);
      yTo(e.clientY);
    };

    const handleOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      const tagged = target.closest<HTMLElement>('[data-cursor]');
      if (tagged) {
        setLabel(tagged.dataset.cursor || '');
        setIsPointerHover(true);
        return;
      }

      const interactive = target.closest('a, button, input, textarea');
      const onVoltSurface = Boolean(target.closest('[data-cursor-surface="volt"]'));
      const staysVoltOnHover = Boolean(target.closest('[data-cursor-on-volt]'));
      setLabel('');
      setIsPointerHover(Boolean(interactive));
      // Over #C8FF00 Volt surface, keep cursor Obsidian #0E0E0E unless hovering an element that inverts to #0E0E0E
      setIsDarkReticle(onVoltSurface && (!interactive || staysVoltOnHover));
    };

    window.addEventListener('mousemove', handleMove, { passive: true });
    document.addEventListener('mouseover', handleOver, { passive: true });

    return () => {
      window.removeEventListener('mousemove', handleMove);
      document.removeEventListener('mouseover', handleOver);
    };
  }, [enabled]);

  if (!enabled) return null;

  const hasTag = label.length > 0;

  return (
    <div
      ref={cursorRef}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-[120] -translate-x-1/2 -translate-y-1/2 will-change-transform"
    >
      {hasTag ? (
        <div className="border border-monolith-deep bg-acid-volt px-2.5 py-1 font-mono text-[11px] font-bold uppercase leading-none tracking-telemetry text-monolith-deep transition-transform duration-150">
          {label}
        </div>
      ) : (
        <div
          className={`relative flex items-center justify-center transition-all duration-150 ${
            isPointerHover
              ? isDarkReticle
                ? 'h-3.5 w-3.5 border border-[#0E0E0E] bg-[#0E0E0E]/20'
                : 'h-3.5 w-3.5 border border-acid-volt bg-acid-volt/25'
              : isDarkReticle
                ? 'h-2 w-2 bg-[#0E0E0E]'
                : 'h-2 w-2 bg-acid-volt'
          }`}
        >
          <span
            className={`pointer-events-none absolute h-[1px] w-3.5 ${
              isDarkReticle ? 'bg-[#0E0E0E]/65' : 'bg-canvas/50'
            }`}
          />
          <span
            className={`pointer-events-none absolute h-3.5 w-[1px] ${
              isDarkReticle ? 'bg-[#0E0E0E]/65' : 'bg-canvas/50'
            }`}
          />
        </div>
      )}
    </div>
  );
}
