import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion } from '../lib/lenis';

gsap.registerPlugin(ScrollTrigger);

interface NavbarProps {
  onNavigate: (targetId: string) => void;
  onOpenCommission: () => void;
  onOpenCv: () => void;
  isReady: boolean;
}

const NAV_ITEMS = [
  { index: '01', label: 'WORK', href: '#work' },
  { index: '02', label: 'ABOUT', href: '#about' },
  { index: '03', label: 'RECEIPTS', href: '#receipts' },
  { index: '04', label: 'CONTACT', href: '#contact' },
];

export default function Navbar({ onNavigate, onOpenCommission, onOpenCv, isReady }: NavbarProps) {
  const headerRef = useRef<HTMLElement>(null);
  const topScanRef = useRef<HTMLSpanElement>(null);
  const bottomScanRef = useRef<HTMLSpanElement>(null);
  const isRevealedRef = useRef(false);
  const [activeHref, setActiveHref] = useState<string>('');

  // Ensure hidden initial state before first paint
  useLayoutEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    gsap.set(header, {
      opacity: 0,
      y: -8,
      clipPath: 'inset(0% 0% 100% 0%)',
    });
  }, []);

  // Mechanical shutter reveal once user scrolls past Hero into Section 2 (KineticMarquee / SelectedWorks)
  useEffect(() => {
    const header = headerRef.current;
    const topScan = topScanRef.current;
    const bottomScan = bottomScanRef.current;
    const heroEl = document.getElementById('top');
    if (!header || !topScan || !bottomScan || !heroEl) return;

    const revealNavbar = (withFlash: boolean) => {
      if (isRevealedRef.current) return;
      isRevealedRef.current = true;

      header.classList.remove('pointer-events-none', 'opacity-0');
      header.classList.add('pointer-events-auto');

      gsap.killTweensOf([header, topScan, bottomScan]);

      if (prefersReducedMotion()) {
        gsap.set(header, { opacity: 1, clearProps: 'clipPath,transform' });
        gsap.set([topScan, bottomScan], { opacity: 0 });
        return;
      }

      gsap.fromTo(
        header,
        {
          opacity: 1,
          clipPath: 'inset(0% 0% 100% 0%)',
          y: -8,
        },
        {
          opacity: 1,
          clipPath: 'inset(0% 0% 0% 0%)',
          y: 0,
          duration: 0.38,
          ease: 'power3.out',
          onComplete: () => {
            if (isRevealedRef.current) {
              gsap.set(header, { clearProps: 'clipPath,transform' });
            }
          },
        }
      );

      if (withFlash) {
        gsap.fromTo(
          [topScan, bottomScan],
          { opacity: 0.9 },
          {
            opacity: 0,
            duration: 0.45,
            ease: 'power2.out',
            delay: 0.04,
          }
        );
      } else {
        gsap.set([topScan, bottomScan], { opacity: 0 });
      }
    };

    const hideNavbar = (immediate = false) => {
      if (!isRevealedRef.current && !immediate) return;
      isRevealedRef.current = false;

      header.classList.remove('pointer-events-auto');
      header.classList.add('pointer-events-none');

      gsap.killTweensOf([header, topScan, bottomScan]);

      if (immediate || prefersReducedMotion()) {
        gsap.set([topScan, bottomScan], { opacity: 0 });
        gsap.set(header, {
          opacity: 0,
          clipPath: 'inset(0% 0% 100% 0%)',
          y: -8,
        });
        header.classList.add('opacity-0');
        return;
      }

      gsap.to([topScan, bottomScan], {
        opacity: 0,
        duration: 0.16,
        ease: 'power2.out',
      });

      gsap.fromTo(
        header,
        {
          opacity: 1,
          clipPath: 'inset(0% 0% 0% 0%)',
          y: 0,
        },
        {
          clipPath: 'inset(0% 0% 100% 0%)',
          y: -8,
          duration: 0.3,
          ease: 'power3.in',
          onComplete: () => {
            if (!isRevealedRef.current) {
              gsap.set(header, { opacity: 0 });
              header.classList.add('opacity-0');
            }
          },
        }
      );
    };

    const st = ScrollTrigger.create({
      trigger: heroEl,
      start: 'bottom 20%',
      onEnter: () => revealNavbar(true),
      onLeaveBack: () => hideNavbar(false),
      onRefresh: (self) => {
        if (self.scroll() >= self.start) {
          revealNavbar(false);
        } else {
          hideNavbar(true);
        }
      },
    });

    if (st.scroll() >= st.start) {
      revealNavbar(false);
    } else {
      hideNavbar(true);
    }

    return () => {
      st.kill();
      gsap.killTweensOf([header, topScan, bottomScan]);
    };
  }, [isReady]);

  // Active section tracker
  useEffect(() => {
    let raf = 0;

    const computeNextActive = (): string => {
      const vh = window.innerHeight;
      const contact = document.getElementById('contact');
      if (contact) {
        const cRect = contact.getBoundingClientRect();
        const atPageBottom =
          window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24;
        if (cRect.top <= vh * 0.52 || atPageBottom) {
          return '#contact';
        }
      }

      const ordered = ['#receipts', '#about', '#work'];
      for (const id of ordered) {
        const el = document.querySelector<HTMLElement>(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= vh * 0.42 && rect.bottom > 96) {
          return id;
        }
      }

      return '';
    };

    const updateActiveSection = () => {
      raf = 0;
      const next = computeNextActive();
      setActiveHref((prev) => (prev === next ? prev : next));
    };

    const onScrollOrResize = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(updateActiveSection);
    };

    updateActiveSection();
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (href.startsWith('#')) {
      e.preventDefault();
      if (href === '#top') {
        setActiveHref('');
      } else {
        setActiveHref(href);
      }
      onNavigate(href);
    }
  };

  return (
    <header
      ref={headerRef}
      data-main-navbar=""
      className="pointer-events-none fixed inset-x-0 top-0 z-50 w-full border-b border-monolith-border bg-monolith-deep/95 opacity-0"
    >
      {/* 1px Tactical #B8F200 Top & Bottom Lock-In Scan-Line Flash */}
      <span
        ref={topScanRef}
        aria-hidden="true"
        style={{ opacity: 0 }}
        className="pointer-events-none absolute inset-x-0 top-0 z-20 h-px bg-acid-volt"
      />
      <span
        ref={bottomScanRef}
        aria-hidden="true"
        style={{ opacity: 0 }}
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-px bg-acid-volt shadow-[0_0_8px_rgba(184,242,0,0.65)]"
      />

      <div className="mx-auto flex h-14 max-w-[1600px] items-stretch justify-between px-5 md:px-10">
        {/* Clean Minimal Left Brand Mark */}
        <div className="flex items-stretch">
          <a
            href="#top"
            onClick={(e) => handleClick(e, '#top')}
            aria-label="DOCI Home"
            className="flex items-center border-r border-monolith-border py-2 pr-5 md:pr-7"
          >
            <img
              src={`${import.meta.env.BASE_URL}assets/logo/logo-main-white-landscape.svg`}
              alt="DOCI"
              className="h-7 w-auto select-none md:h-8"
            />
          </a>
        </div>

        {/* Right Indexed Links + CV CTA */}
        <div className="flex items-stretch">
          <nav aria-label="Primary" className="hidden items-stretch md:flex">
            {NAV_ITEMS.map((item) => {
              const isActive = activeHref === item.href;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={(e) => handleClick(e, item.href)}
                  className={`relative flex items-center border-l border-monolith-border px-4 font-mono text-[11px] font-medium uppercase tracking-telemetry transition-colors duration-150 hover:text-acid-volt lg:px-5 ${
                    isActive ? 'text-canvas' : 'text-canvas/75'
                  }`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="mr-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-signal-pulse"
                    />
                  )}
                  <span className={`mr-1.5 ${isActive ? 'text-signal-pulse' : 'text-canvas/40'}`}>
                    {item.index}
                  </span>
                  <span>{item.label}</span>
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left bg-signal-pulse transition-transform duration-200 ${
                      isActive ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </a>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={onOpenCv}
            className="flex items-center border-l border-monolith-border px-3.5 font-mono text-[11px] font-bold uppercase tracking-telemetry text-canvas/85 transition-colors duration-150 hover:bg-monolith hover:text-acid-volt focus-visible:text-acid-volt md:px-4"
          >
            CV ↗
          </button>

          <button
            type="button"
            onClick={onOpenCommission}
            className="flex items-center gap-1.5 border-l border-monolith-border bg-acid-volt px-3.5 font-mono text-[11px] font-bold uppercase tracking-telemetry text-monolith-deep outline-none transition-colors duration-200 hover:bg-signal-pulse hover:text-canvas focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-canvas md:px-5"
          >
            <span>ORDER ↗</span>
          </button>
        </div>
      </div>

      {/* Compact Mobile Sub-bar for Indexed Navigation (Zero Overflow) */}
      <nav
        aria-label="Mobile navigation"
        className="grid grid-cols-4 border-t border-monolith-border md:hidden"
      >
        {NAV_ITEMS.map((item, idx) => {
          const isActive = activeHref === item.href;
          return (
            <a
              key={item.href}
              href={item.href}
              onClick={(e) => handleClick(e, item.href)}
              className={`relative flex h-9 items-center justify-center gap-1 font-mono text-[10px] font-medium uppercase tracking-telemetry transition-colors hover:text-acid-volt ${
                idx > 0 ? 'border-l border-monolith-border' : ''
              } ${isActive ? 'text-canvas' : 'text-canvas/75'}`}
            >
              {isActive && (
                <span aria-hidden="true" className="h-1 w-1 shrink-0 rounded-full bg-signal-pulse" />
              )}
              <span>
                {item.index} {item.label}
              </span>
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left bg-signal-pulse transition-transform duration-200 ${
                  isActive ? 'scale-x-100' : 'scale-x-0'
                }`}
              />
            </a>
          );
        })}
      </nav>
    </header>
  );
}
