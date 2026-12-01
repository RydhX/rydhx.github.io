import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion } from '../lib/lenis';

gsap.registerPlugin(ScrollTrigger);

interface SpatialPathOverlayProps {
  isReady: boolean;
}

interface Sample {
  len: number;
  x: number;
  y: number;
  /** running max of y so the lookup stays monotonic */
  maxY: number;
}

interface Waypoint {
  len: number;
  el: SVGGElement;
}

const BASE_LAT = 6.9175;
const BASE_LNG = 107.6191;

/**
 * Each section declares its own flight-plan route via `data-path="x x x"`
 * (x as fraction of viewport width). Nodes are distributed evenly through the
 * section height, so the spline always hugs the actual layout.
 */
function collectNodes(root: HTMLElement, W: number, H: number) {
  const rootTop = root.getBoundingClientRect().top;
  const nodes: { x: number; y: number }[] = [{ x: W * 0.985, y: -24 }];
  const crossings: { y: number; label: string }[] = [];

  const sections = Array.from(root.querySelectorAll<HTMLElement>('[data-path]'));
  sections.forEach((section, sIdx) => {
    const rect = section.getBoundingClientRect();
    // Pin spacers expand the travel distance of pinned sections
    const spacer = section.parentElement?.classList.contains('pin-spacer')
      ? section.parentElement
      : null;
    const box = spacer ? spacer.getBoundingClientRect() : rect;
    const top = box.top - rootTop;
    const height = box.height;
    const xs = (section.dataset.path || '0.5')
      .split(/\s+/)
      .map(Number)
      .filter((n) => !Number.isNaN(n));

    xs.forEach((fx, i) => {
      nodes.push({
        x: W * fx,
        y: top + (height * (i + 0.5)) / xs.length,
      });
    });

    if (sIdx > 0) {
      crossings.push({ y: top, label: section.dataset.pathLabel || `WP.${String(sIdx).padStart(2, '0')}` });
    }
  });

  nodes.push({ x: W * 0.5, y: H });
  return { nodes, crossings };
}

/** Uniform Catmull-Rom → cubic Bézier, keeps the spline silky and y-monotonic. */
function toSpline(pts: { x: number; y: number }[]) {
  if (pts.length < 2) return '';
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export default function SpatialPathOverlay({ isReady }: SpatialPathOverlayProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const ghostRef = useRef<SVGPathElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const headRef = useRef<SVGGElement>(null);
  const headLabelRef = useRef<SVGTextElement>(null);
  const waypointLayerRef = useRef<SVGGElement>(null);
  const introRef = useRef({ value: 0 });
  const renderRef = useRef<() => void>(() => {});

  useEffect(() => {
    const svg = svgRef.current;
    const path = pathRef.current;
    const ghost = ghostRef.current;
    const head = headRef.current;
    const headLabel = headLabelRef.current;
    const wpLayer = waypointLayerRef.current;
    const root = svg?.parentElement as HTMLElement | null;
    if (!svg || !path || !ghost || !head || !headLabel || !wpLayer || !root) return;

    const reduced = prefersReducedMotion();
    const state = { progress: 0 };
    let samples: Sample[] = [];
    let total = 1;
    let W = 0;
    let H = 0;
    let vh = window.innerHeight;
    let waypoints: Waypoint[] = [];
    let lastDashoffset = '';
    let lastHeadTransform = '';
    let lastHeadOpacity = '';
    let lastFlip: boolean | null = null;
    let lastLabelText = '';

    const svgNS = 'http://www.w3.org/2000/svg';

    const lengthAtY = (y: number) => {
      if (!samples.length) return 0;
      if (y <= samples[0].maxY) return 0;
      const last = samples[samples.length - 1];
      if (y >= last.maxY) return total;
      let lo = 0;
      let hi = samples.length - 1;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (samples[mid].maxY < y) lo = mid;
        else hi = mid;
      }
      const a = samples[lo];
      const b = samples[hi];
      const span = b.maxY - a.maxY || 1;
      return a.len + ((y - a.maxY) / span) * (b.len - a.len);
    };

    const pointAtLen = (len: number) => {
      if (!samples.length) return { x: 0, y: 0 };
      const step = samples.length > 1 ? samples[1].len : 1;
      const idx = Math.min(samples.length - 2, Math.max(0, Math.floor(len / step)));
      const a = samples[idx];
      const b = samples[idx + 1] || a;
      const t = gsap.utils.clamp(0, 1, (len - a.len) / (b.len - a.len || 1));
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    };

    const render = () => {
      if (!samples.length) return;
      const p = state.progress;
      const intro = introRef.current.value;
      // Drawing head tracks a line that slides from 42% → 100% of the viewport
      const scrollY = p * Math.max(0, H - vh);
      const targetY = (scrollY + vh * (0.42 + 0.58 * p)) * intro;
      const drawn = reduced ? total : lengthAtY(targetY);

      const nextDashoffset = `${(total - drawn).toFixed(1)}`;
      if (nextDashoffset !== lastDashoffset) {
        path.style.strokeDashoffset = nextDashoffset;
        lastDashoffset = nextDashoffset;
      }

      const pt = pointAtLen(drawn);
      const nextTransform = `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`;
      if (nextTransform !== lastHeadTransform) {
        head.setAttribute('transform', nextTransform);
        lastHeadTransform = nextTransform;
      }

      const nextOpacity = drawn > 2 && drawn < total - 2 ? '1' : '0';
      if (nextOpacity !== lastHeadOpacity) {
        head.style.opacity = nextOpacity;
        lastHeadOpacity = nextOpacity;
      }

      const flipLabel = pt.x > W - 190;
      if (flipLabel !== lastFlip) {
        headLabel.setAttribute('x', flipLabel ? '-12' : '12');
        headLabel.setAttribute('text-anchor', flipLabel ? 'end' : 'start');
        lastFlip = flipLabel;
      }
      const lat = (BASE_LAT + (pt.y / Math.max(H, 1)) * 0.0412).toFixed(4);
      const lng = (BASE_LNG + (pt.x / Math.max(W, 1)) * 0.0186).toFixed(4);
      const nextLabel = `-${lat}° S // ${lng}° E`;
      if (nextLabel !== lastLabelText) {
        headLabel.textContent = nextLabel;
        lastLabelText = nextLabel;
      }

      for (const wp of waypoints) {
        const active = drawn >= wp.len;
        if ((wp.el.dataset.active === '1') !== active) {
          wp.el.dataset.active = active ? '1' : '0';
        }
      }
    };
    renderRef.current = render;

    const build = () => {
      const mainEl = root.querySelector('main');
      W = root.clientWidth;
      H = mainEl ? mainEl.offsetHeight : root.offsetHeight;
      vh = window.innerHeight;
      if (!W || !H) return;
      lastDashoffset = '';
      lastHeadTransform = '';
      lastHeadOpacity = '';
      lastFlip = null;
      lastLabelText = '';

      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.setAttribute('width', `${W}`);
      svg.setAttribute('height', `${H}`);

      const { nodes, crossings } = collectNodes(root, W, H);
      const d = toSpline(nodes);
      path.setAttribute('d', d);
      ghost.setAttribute('d', d);

      total = path.getTotalLength() || 1;
      path.style.strokeDasharray = `${total.toFixed(2)} ${total.toFixed(2)}`;

      // Pre-sample the spline once per layout so scroll frames stay cheap
      const step = 10;
      const count = Math.ceil(total / step);
      samples = [];
      let maxY = -Infinity;
      for (let i = 0; i <= count; i++) {
        const len = Math.min(total, i * step);
        const pt = path.getPointAtLength(len);
        maxY = Math.max(maxY, pt.y);
        samples.push({ len, x: pt.x, y: pt.y, maxY });
      }

      // Waypoint crosshairs at every section crossing
      while (wpLayer.firstChild) wpLayer.removeChild(wpLayer.firstChild);
      waypoints = crossings.map((c) => {
        const len = lengthAtY(c.y);
        const pt = pointAtLen(len);
        const g = document.createElementNS(svgNS, 'g');
        g.setAttribute('class', 'spatial-wp');
        g.setAttribute('transform', `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`);
        g.dataset.active = '0';

        const h = document.createElementNS(svgNS, 'line');
        h.setAttribute('x1', '-9');
        h.setAttribute('x2', '9');
        const v = document.createElementNS(svgNS, 'line');
        v.setAttribute('y1', '-9');
        v.setAttribute('y2', '9');
        const ring = document.createElementNS(svgNS, 'rect');
        ring.setAttribute('x', '-4');
        ring.setAttribute('y', '-4');
        ring.setAttribute('width', '8');
        ring.setAttribute('height', '8');
        const label = document.createElementNS(svgNS, 'text');
        const flip = pt.x > W - 140;
        label.setAttribute('x', flip ? '-16' : '16');
        label.setAttribute('y', '-10');
        label.setAttribute('text-anchor', flip ? 'end' : 'start');
        label.textContent = c.label;

        g.append(h, v, ring, label);
        wpLayer.appendChild(g);
        return { len, el: g };
      });

      render();
    };

    const ctx = gsap.context(() => {
      gsap.to(state, {
        progress: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: root,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.9,
          invalidateOnRefresh: true,
        },
        onUpdate: render,
      });
    });

    ScrollTrigger.addEventListener('refresh', build);
    const initBuildTimer = window.setTimeout(build, 220);

    return () => {
      window.clearTimeout(initBuildTimer);
      ScrollTrigger.removeEventListener('refresh', build);
      ctx.revert();
    };
  }, []);

  // Intro: path launches from the hero once the preloader curtain lifts
  useEffect(() => {
    if (!isReady) return;
    const tween = gsap.to(introRef.current, {
      value: 1,
      duration: 2.2,
      delay: 0.35,
      ease: 'power3.inOut',
      onUpdate: () => renderRef.current(),
    });
    return () => {
      tween.kill();
    };
  }, [isReady]);

  return (
    <svg
      ref={svgRef}
      aria-hidden="true"
      shapeRendering="optimizeSpeed"
      className="spatial-path pointer-events-none absolute left-0 top-0 z-[2] overflow-hidden"
      fill="none"
    >
      {/* Flight plan (ghost route) */}
      <path
        ref={ghostRef}
        shapeRendering="optimizeSpeed"
        stroke="rgba(244,244,242,0.07)"
        strokeWidth="1"
        strokeDasharray="2 7"
      />
      {/* Flown track (scroll-drawn) */}
      <path
        ref={pathRef}
        shapeRendering="optimizeSpeed"
        stroke="#B8F200"
        strokeWidth="1.5"
        strokeLinecap="square"
        style={{ strokeDasharray: '1 1', strokeDashoffset: 1 }}
      />
      <g ref={waypointLayerRef} />
      {/* Live drawing head */}
      <g ref={headRef} style={{ opacity: 0 }}>
        <rect x="-3.5" y="-3.5" width="7" height="7" fill="#B8F200" />
        <rect x="-9" y="-9" width="18" height="18" stroke="#B8F200" strokeWidth="1" opacity="0.45" />
        <text
          ref={headLabelRef}
          x="12"
          y="4"
          fill="#B8F200"
          className="tabular-telemetry"
          style={{ font: '500 10px "Space Grotesk", sans-serif', letterSpacing: '0.1em' }}
        />
      </g>
    </svg>
  );
}
