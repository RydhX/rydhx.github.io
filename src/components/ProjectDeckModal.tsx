import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { getLenis, prefersReducedMotion } from '../lib/lenis';

export interface ProjectDeckConfig {
  code: string;
  title: string;
  category?: string;
  slides: string[];
  liveUrl?: string;
  liveLabel?: string;
  pdfUrl?: string;
  pdfDownloadName?: string;
}

interface ProjectDeckModalProps {
  isOpen: boolean;
  deck: ProjectDeckConfig | null;
  onClose: () => void;
}

const SWIPE_THRESHOLD_PX = 48;
const WHEEL_THRESHOLD = 28;
const WHEEL_COOLDOWN_MS = 380;

export default function ProjectDeckModal({
  isOpen,
  deck,
  onClose,
}: ProjectDeckModalProps) {
  const titleId = useId();
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const preloadedRef = useRef<Set<string>>(new Set());

  // Pointer / touch swipe state
  const pointerStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const isHorizontalDragRef = useRef(false);
  const lastWheelNavRef = useRef(0);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const reducedMotion = prefersReducedMotion();
  const slides = deck?.slides ?? [];
  const totalSlides = slides.length;

  // Reset to slide 0 whenever modal opens or deck changes
  useEffect(() => {
    if (isOpen) {
      setCurrentIndex(0);
      setDragOffsetX(0);
      setIsDragging(false);
    }
  }, [isOpen, deck]);

  const goToSlide = useCallback(
    (index: number) => {
      if (totalSlides === 0) return;
      const clamped = Math.max(0, Math.min(totalSlides - 1, index));
      setCurrentIndex(clamped);
    },
    [totalSlides]
  );

  const goPrev = useCallback(() => {
    setCurrentIndex((prev) => Math.max(0, prev - 1));
  }, []);

  const goNext = useCallback(() => {
    setCurrentIndex((prev) => Math.min(totalSlides - 1, prev + 1));
  }, [totalSlides]);

  // Body scroll lock + Lenis pause/resume
  useEffect(() => {
    if (!isOpen) return;

    const lenis = getLenis();
    const prevOverflow = document.body.style.overflow;

    lenis?.stop();
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = prevOverflow;
      lenis?.start();
    };
  }, [isOpen]);

  // Keyboard navigation + focus management
  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus({ preventScroll: true });
    }, 45);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'Home') {
        e.preventDefault();
        goToSlide(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        goToSlide(totalSlides - 1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
      previousFocusRef.current?.focus?.({ preventScroll: true });
    };
  }, [isOpen, onClose, goPrev, goNext, goToSlide, totalSlides]);

  // Preload adjacent slides (current - 1, current + 1, and current + 2) for zero-flicker swiping
  useEffect(() => {
    if (!isOpen || totalSlides === 0) return;

    const candidates = [
      currentIndex - 1,
      currentIndex + 1,
      currentIndex + 2,
    ].filter((idx) => idx >= 0 && idx < totalSlides);

    for (const idx of candidates) {
      const src = slides[idx];
      if (!src || preloadedRef.current.has(src)) continue;
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
      preloadedRef.current.add(src);
    }
  }, [isOpen, currentIndex, slides, totalSlides]);

  // Pointer drag handlers (covers touch swipe on mobile + mouse drag on desktop)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Only primary mouse button or touch/pen
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    // Ignore clicks starting on buttons/links
    if ((e.target as HTMLElement).closest('button, a')) return;

    pointerStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      time: performance.now(),
    };
    isHorizontalDragRef.current = false;
    setIsDragging(true);
    setDragOffsetX(0);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = pointerStartRef.current;
    if (!start) return;

    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;

    if (!isHorizontalDragRef.current) {
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
        isHorizontalDragRef.current = true;
      } else if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) {
        // Vertical gesture — abort horizontal swipe tracking
        pointerStartRef.current = null;
        setIsDragging(false);
        setDragOffsetX(0);
        return;
      }
    }

    if (isHorizontalDragRef.current) {
      // Apply subtle resistance at deck boundaries
      const atStart = currentIndex === 0 && dx > 0;
      const atEnd = currentIndex === totalSlides - 1 && dx < 0;
      const dampedDx = atStart || atEnd ? dx * 0.28 : dx;
      setDragOffsetX(dampedDx);
    }
  };

  const finishPointerDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = pointerStartRef.current;
    if (!start) return;

    const dx = e.clientX - start.x;
    const elapsed = Math.max(1, performance.now() - start.time);
    const velocity = Math.abs(dx) / elapsed; // px/ms

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (isHorizontalDragRef.current && (Math.abs(dx) >= SWIPE_THRESHOLD_PX || velocity > 0.45)) {
      if (dx < 0 && currentIndex < totalSlides - 1) {
        goNext();
      } else if (dx > 0 && currentIndex > 0) {
        goPrev();
      }
    }

    pointerStartRef.current = null;
    isHorizontalDragRef.current = false;
    setIsDragging(false);
    setDragOffsetX(0);
  };

  // Trackpad two-finger horizontal swipe support
  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    if (Math.abs(e.deltaX) < WHEEL_THRESHOLD) return;

    const now = performance.now();
    if (now - lastWheelNavRef.current < WHEEL_COOLDOWN_MS) return;

    lastWheelNavRef.current = now;
    if (e.deltaX > 0) {
      goNext();
    } else {
      goPrev();
    }
  };

  if (!deck) return null;

  const formattedCurrent = String(currentIndex + 1).padStart(2, '0');
  const formattedTotal = String(totalSlides).padStart(2, '0');
  const canGoPrev = currentIndex > 0;
  const canGoNext = currentIndex < totalSlides - 1;
  const activeSlideSrc = slides[currentIndex];

  const modalContent = (
    <div
      aria-hidden={!isOpen}
      inert={!isOpen || undefined}
      data-lenis-prevent=""
      className={`fixed inset-0 z-[105] flex items-center justify-center p-0 sm:p-4 md:p-6 ${
        isOpen
          ? 'visible pointer-events-auto [transition:visibility_0s_linear_0s]'
          : reducedMotion
            ? 'invisible pointer-events-none [transition:visibility_0s_linear_120ms]'
            : 'invisible pointer-events-none [transition:visibility_0s_linear_320ms]'
      }`}
    >
      {/* Dimmed Monolith Backdrop */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={`absolute inset-0 bg-[#070707]/88 backdrop-blur-[4px] ${
          reducedMotion
            ? 'transition-opacity duration-100'
            : 'transition-opacity duration-300 ease-out'
        } ${isOpen ? 'opacity-100' : 'opacity-0'}`}
      />

      {/* Brutalist-Swiss Slide Deck Surface */}
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        data-lenis-prevent=""
        className={`relative z-10 flex h-[100dvh] w-full max-w-[1320px] flex-col border border-[#2A2A2A] bg-[#0E0E0E] text-canvas shadow-[0_32px_96px_rgba(0,0,0,0.92)] will-change-transform sm:h-[92dvh] ${
          reducedMotion
            ? 'transition-opacity duration-100'
            : 'transition-[transform,opacity] duration-[320ms] ease-[cubic-bezier(0.16,1,0.3,1)]'
        } ${
          isOpen
            ? 'translate-y-0 scale-100 opacity-100'
            : reducedMotion
              ? 'translate-y-0 scale-100 opacity-0'
              : 'translate-y-5 scale-[0.985] opacity-0'
        }`}
      >
        {/* Top 2px Acid Volt Lock Bar */}
        <span aria-hidden="true" className="block h-[2px] w-full shrink-0 bg-acid-volt" />

        {/* Top Header Bar: Project Code & Title, Counter, Actions */}
        <header className="flex shrink-0 flex-wrap items-stretch justify-between border-b border-[#2A2A2A] bg-[#0E0E0E]">
          {/* Left: Project Identity + Slide Counter */}
          <div className="flex min-w-0 flex-1 items-center gap-3 px-4 py-2.5 md:px-6">
            <span className="shrink-0 font-mono text-[11px] font-bold uppercase tracking-telemetry text-acid-volt">
              {deck.code}
            </span>
            <span aria-hidden="true" className="h-3.5 w-px shrink-0 bg-[#2A2A2A]" />
            <div className="min-w-0">
              <h2
                id={titleId}
                className="truncate font-sans text-xs font-extrabold uppercase tracking-[-0.02em] text-canvas sm:text-sm md:text-base"
              >
                {deck.title}
              </h2>
              {deck.category && (
                <p className="hidden truncate font-mono text-[9px] font-bold uppercase tracking-telemetry text-canvas/50 md:block">
                  {deck.category}
                </p>
              )}
            </div>

            <div className="ml-auto flex shrink-0 items-center gap-2 border border-[#2A2A2A] bg-[#141414] px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-telemetry md:ml-4 md:text-[11px]">
              <span aria-hidden="true" className="hud-live-dot h-1.5 w-1.5 bg-acid-volt" />
              <span className="tabular-telemetry text-canvas">{formattedCurrent}</span>
              <span className="text-signal-pulse">/</span>
              <span className="tabular-telemetry text-canvas/55">{formattedTotal}</span>
            </div>
          </div>

          {/* Right: Action Buttons */}
          <div className="flex w-full items-stretch border-t border-[#2A2A2A] lg:w-auto lg:border-t-0">
            {deck.liveUrl && (
              <a
                href={deck.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-1 items-center justify-center gap-1.5 border-r border-[#2A2A2A] bg-acid-volt px-3 py-2.5 font-mono text-[10px] font-bold uppercase tracking-telemetry text-monolith-deep transition-colors duration-150 hover:bg-canvas lg:flex-initial lg:border-l lg:border-r-0 lg:px-4 lg:text-[11px]"
              >
                <span>{deck.liveLabel ?? 'LAUNCH LIVE SDSS ↗'}</span>
              </a>
            )}

            {deck.pdfUrl && (
              <a
                href={deck.pdfUrl}
                download={deck.pdfDownloadName}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-1 items-center justify-center gap-1.5 border-r border-[#2A2A2A] bg-[#0E0E0E] px-3 py-2.5 font-mono text-[10px] font-bold uppercase tracking-telemetry text-canvas/85 transition-colors duration-150 hover:bg-[#171717] hover:text-acid-volt lg:flex-initial lg:border-l lg:border-r-0 lg:px-4 lg:text-[11px]"
              >
                <span>DOWNLOAD PDF</span>
              </a>
            )}

            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              aria-label="Close slide deck"
              className="flex items-center justify-center gap-1.5 bg-[#0E0E0E] px-3.5 py-2.5 font-mono text-[10px] font-bold uppercase tracking-telemetry text-canvas/85 transition-colors duration-150 hover:bg-signal-pulse hover:text-canvas focus-visible:bg-signal-pulse focus-visible:text-canvas lg:border-l lg:border-[#2A2A2A] lg:px-4 lg:text-[11px]"
            >
              <span>CLOSE</span>
              <span className="hidden text-canvas/55 sm:inline">[ESC]</span>
            </button>
          </div>
        </header>

        {/* Main Swipeable Slide Viewport */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishPointerDrag}
          onPointerCancel={finishPointerDrag}
          onWheel={handleWheel}
          style={{ touchAction: 'pan-y' }}
          className="swiss-grid-bg relative flex min-h-0 flex-1 select-none items-center justify-center overflow-hidden bg-[#0A0A0A] px-3 py-4 sm:px-14 md:px-20 md:py-6"
        >
          {/* Floating Left Prev Control (Desktop / Tablet) */}
          <button
            type="button"
            onClick={goPrev}
            disabled={!canGoPrev}
            aria-label="Previous slide"
            className={`absolute left-3 top-1/2 z-20 hidden h-12 w-12 -translate-y-1/2 items-center justify-center border font-mono text-base font-bold transition-colors duration-150 sm:flex md:left-5 ${
              canGoPrev
                ? 'border-[#2A2A2A] bg-[#0E0E0E]/90 text-canvas hover:border-acid-volt hover:bg-acid-volt hover:text-monolith-deep'
                : 'cursor-not-allowed border-[#1F1F1F] bg-[#0E0E0E]/40 text-canvas/20'
            }`}
          >
            ←
          </button>

          {/* Slide Canvas Frame */}
          <div
            className={`relative flex h-full w-full items-center justify-center ${
              isDragging || reducedMotion
                ? ''
                : 'transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]'
            }`}
            style={{
              transform: `translate3d(${dragOffsetX}px, 0, 0)`,
            }}
          >
            {activeSlideSrc && (
              <div className="relative flex max-h-full max-w-full items-center justify-center border border-[#2A2A2A] bg-[#121212] shadow-[0_24px_64px_rgba(0,0,0,0.75)]">
                {/* Corner Swiss Tick Accents */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -left-px -top-px h-2.5 w-2.5 border-l-2 border-t-2 border-acid-volt"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-px -top-px h-2.5 w-2.5 border-r-2 border-t-2 border-acid-volt"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-px -left-px h-2.5 w-2.5 border-b-2 border-l-2 border-acid-volt"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-px -right-px h-2.5 w-2.5 border-b-2 border-r-2 border-acid-volt"
                />

                <img
                  key={activeSlideSrc}
                  src={activeSlideSrc}
                  alt={`${deck.title} — Slide ${formattedCurrent} of ${formattedTotal}`}
                  draggable={false}
                  decoding="async"
                  className="block max-h-[calc(100dvh-13.5rem)] w-auto max-w-full object-contain sm:max-h-[calc(92dvh-11.5rem)]"
                />
              </div>
            )}
          </div>

          {/* Floating Right Next Control (Desktop / Tablet) */}
          <button
            type="button"
            onClick={goNext}
            disabled={!canGoNext}
            aria-label="Next slide"
            className={`absolute right-3 top-1/2 z-20 hidden h-12 w-12 -translate-y-1/2 items-center justify-center border font-mono text-base font-bold transition-colors duration-150 sm:flex md:right-5 ${
              canGoNext
                ? 'border-[#2A2A2A] bg-[#0E0E0E]/90 text-canvas hover:border-acid-volt hover:bg-acid-volt hover:text-monolith-deep'
                : 'cursor-not-allowed border-[#1F1F1F] bg-[#0E0E0E]/40 text-canvas/20'
            }`}
          >
            →
          </button>
        </div>

        {/* Bottom Telemetry & Progress Control Rail */}
        <footer className="shrink-0 border-t border-[#2A2A2A] bg-[#0E0E0E] px-4 py-3 md:px-6">
          {/* Clickable Segmented Progress Bar / Slide Dots */}
          <div
            role="tablist"
            aria-label="Slide selector"
            className="grid gap-1.5"
            style={{
              gridTemplateColumns: `repeat(${Math.max(1, totalSlides)}, minmax(0, 1fr))`,
            }}
          >
            {slides.map((_, idx) => {
              const isCurrent = idx === currentIndex;
              const isPassed = idx < currentIndex;
              const slideNum = String(idx + 1).padStart(2, '0');
              return (
                <button
                  key={idx}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  aria-label={`Go to slide ${slideNum}`}
                  onClick={() => goToSlide(idx)}
                  className="group relative flex h-5 items-center py-1.5 focus-visible:outline-none"
                >
                  <span
                    className={`block w-full transition-all duration-150 ${
                      isCurrent
                        ? 'h-[4px] bg-acid-volt'
                        : isPassed
                          ? 'h-[2px] bg-acid-volt/45 group-hover:h-[4px] group-hover:bg-acid-volt'
                          : 'h-[2px] bg-[#2A2A2A] group-hover:h-[4px] group-hover:bg-canvas/70'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Controls + Navigation Hints */}
          <div className="mt-2 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={goPrev}
                disabled={!canGoPrev}
                className={`flex h-8 items-center gap-1.5 border px-3 font-mono text-[10px] font-bold uppercase tracking-telemetry transition-colors duration-150 ${
                  canGoPrev
                    ? 'border-[#2A2A2A] bg-[#141414] text-canvas hover:border-acid-volt hover:bg-acid-volt hover:text-monolith-deep'
                    : 'cursor-not-allowed border-[#1F1F1F] bg-[#0E0E0E] text-canvas/25'
                }`}
              >
                <span>←</span>
                <span>PREV</span>
              </button>

              <button
                type="button"
                onClick={goNext}
                disabled={!canGoNext}
                className={`flex h-8 items-center gap-1.5 border px-3 font-mono text-[10px] font-bold uppercase tracking-telemetry transition-colors duration-150 ${
                  canGoNext
                    ? 'border-[#2A2A2A] bg-[#141414] text-canvas hover:border-acid-volt hover:bg-acid-volt hover:text-monolith-deep'
                    : 'cursor-not-allowed border-[#1F1F1F] bg-[#0E0E0E] text-canvas/25'
                }`}
              >
                <span>NEXT</span>
                <span>→</span>
              </button>
            </div>

            <span className="hidden font-mono text-[10px] font-bold uppercase tracking-telemetry text-canvas/45 sm:inline">
              SWIPE OR USE ← / → KEYS
            </span>

            <span className="tabular-telemetry font-mono text-[10px] font-bold uppercase tracking-telemetry text-canvas/65">
              SLIDE <span className="text-acid-volt">{formattedCurrent}</span> / {formattedTotal}
            </span>
          </div>
        </footer>
      </section>
    </div>
  );

  return createPortal(modalContent, document.body);
}
