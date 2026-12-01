import type Lenis from 'lenis';

/**
 * Tiny module-level store so motion components (marquee, WebGL camera,
 * spatial path) can read live Lenis velocity/direction without prop drilling
 * or re-rendering React on every scroll frame.
 */
let instance: Lenis | null = null;

export function setLenis(lenis: Lenis | null) {
  instance = lenis;
}

export function getLenis(): Lenis | null {
  return instance;
}

/** Current smoothed scroll velocity in px/frame (positive = scrolling down). */
export function getScrollVelocity(): number {
  return instance ? instance.velocity : 0;
}

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}
