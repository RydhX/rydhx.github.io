import { useEffect, useRef, useState } from 'react';

interface NavbarProps {
  onNavigate: (targetId: string) => void;
}

const NAV_ITEMS = [
  { index: '01', label: 'WORK', href: '#work' },
  { index: '02', label: 'ABOUT', href: '#about' },
  { index: '03', label: 'RECEIPTS', href: '#receipts' },
  { index: '04', label: 'CONTACT', href: '#contact' },
];

const bdgFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Jakarta',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

function formatBandungClock(date: Date): string {
  return `BDG // ${bdgFormatter.format(date)} GMT+7`;
}

export default function Navbar({ onNavigate }: NavbarProps) {
  const clockRef = useRef<HTMLSpanElement>(null);
  const [activeHref, setActiveHref] = useState<string>('');

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (clockRef.current) {
        clockRef.current.textContent = formatBandungClock(new Date());
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let raf = 0;

    const computeNextActive = (): string => {
      const vh = window.innerHeight;
      const curtain = document.getElementById('curtain');
      if (curtain && curtain.getBoundingClientRect().bottom <= vh * 0.65) {
        return '#contact';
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
    <header className="sticky top-0 z-50 w-full border-b border-monolith-border bg-monolith-deep/95">
      <div className="mx-auto flex h-14 max-w-[1600px] items-stretch justify-between px-5 md:px-10">
        {/* Left Telemetry Cluster */}
        <div className="flex items-stretch">
          <a
            href="#top"
            onClick={(e) => handleClick(e, '#top')}
            aria-label="DOCI Home"
            className="flex items-center border-r border-monolith-border py-2 pr-4 md:pr-6"
          >
            <img
              src={`${import.meta.env.BASE_URL}assets/logo/logo-main-white-landscape.svg`}
              alt="DOCI"
              className="h-8 w-auto select-none md:h-9"
            />
          </a>

          <div className="hidden items-center border-r border-monolith-border px-5 lg:flex">
            <span
              ref={clockRef}
              className="tabular-telemetry font-mono text-[11px] font-medium uppercase tracking-telemetry text-canvas/75"
            >
              {formatBandungClock(new Date())}
            </span>
          </div>

          <div className="flex items-center gap-2 border-r border-monolith-border px-3.5 md:px-5">
            <span className="h-[6px] w-[6px] shrink-0 rounded-full bg-signal-pulse" />
            <span className="font-mono text-[11px] font-medium uppercase tracking-telemetry text-canvas">
              OPEN
            </span>
          </div>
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

          <a
            href="#receipts"
            onClick={(e) => handleClick(e, '#receipts')}
            className="flex items-center border-l border-monolith-border bg-acid-volt px-4 font-mono text-[11px] font-bold uppercase tracking-telemetry text-monolith-deep transition-colors duration-200 hover:bg-signal-pulse hover:text-canvas focus-visible:bg-signal-pulse focus-visible:text-canvas md:px-5"
          >
            CV ↗
          </a>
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
