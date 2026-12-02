import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { prefersReducedMotion } from '../lib/lenis';

interface CommissionDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

const SERVICE_OPTIONS = [
  { code: 'S1', label: 'Brand & Graphic Design' },
  { code: 'S2', label: 'Spatial / Map Visualization' },
  { code: 'S3', label: 'Interactive Web / 3D' },
  { code: 'S4', label: 'Custom' },
] as const;

const BUDGET_OPTIONS = [
  '< Rp1,5 jt',
  'Rp1,5 – 4 jt',
  'Rp4 – 10 jt',
  '> Rp10 jt',
] as const;

interface SubmittedReceipt {
  ticketId: string;
  name: string;
  email: string;
  service: string;
  budget: string;
  deadline: string;
  brief: string;
  referenceUrl: string;
}

type SubmitStatus = 'idle' | 'submitting' | 'confirmed' | 'error';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function CommissionDrawer({ isOpen, onClose }: CommissionDrawerProps) {
  const titleId = useId();
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const scrollBodyRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [service, setService] = useState<string>('');
  const [budget, setBudget] = useState<string>('');
  const [deadline, setDeadline] = useState('');
  const [brief, setBrief] = useState('');
  const [referenceUrl, setReferenceUrl] = useState('');
  const [website, setWebsite] = useState(''); // Hidden honeypot

  const [status, setStatus] = useState<SubmitStatus>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [receipt, setReceipt] = useState<SubmittedReceipt | null>(null);
  const [copied, setCopied] = useState(false);

  const rawApiUrl = import.meta.env.VITE_COMMISSION_API_URL;
  const apiUrl = typeof rawApiUrl === 'string' ? rawApiUrl.trim() : '';
  const isMissingApiInDev = import.meta.env.DEV && !apiUrl;
  const isSubmitting = status === 'submitting';

  // Keyboard ESC handler + focus management
  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus({ preventScroll: true });
    }, 40);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
      previousFocusRef.current?.focus?.({ preventScroll: true });
    };
  }, [isOpen, isSubmitting, onClose]);

  const clearErrorIfAny = () => {
    if (status === 'error' || errorMessage) {
      setStatus('idle');
      setErrorMessage('');
    }
  };

  const resetForm = () => {
    setName('');
    setEmail('');
    setService('');
    setBudget('');
    setDeadline('');
    setBrief('');
    setReferenceUrl('');
    setWebsite('');
    setReceipt(null);
    setErrorMessage('');
    setCopied(false);
    setStatus('idle');
    scrollBodyRef.current?.scrollTo({ top: 0 });
  };

  const handleCopyTicket = async () => {
    if (!receipt) return;
    try {
      await navigator.clipboard.writeText(`#${receipt.ticketId}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanDeadline = deadline.trim();
    const cleanBrief = brief.trim();
    const cleanRef = referenceUrl.trim();

    if (cleanName.length < 2) {
      setStatus('error');
      setErrorMessage('Please enter your name (at least 2 characters).');
      return;
    }
    if (!EMAIL_PATTERN.test(cleanEmail)) {
      setStatus('error');
      setErrorMessage('Please enter a valid email address for your receipt.');
      return;
    }
    if (!service) {
      setStatus('error');
      setErrorMessage('Select a service category above.');
      return;
    }
    if (!budget) {
      setStatus('error');
      setErrorMessage('Select an estimated budget range above.');
      return;
    }
    if (!cleanDeadline) {
      setStatus('error');
      setErrorMessage('Specify your target deadline (e.g. "2 minggu / 20 Des").');
      return;
    }
    if (cleanBrief.length < 10) {
      setStatus('error');
      setErrorMessage('Provide a short project brief (minimum 10 characters).');
      return;
    }
    if (cleanRef) {
      const normalized = /^https?:\/\//i.test(cleanRef) ? cleanRef : `https://${cleanRef}`;
      try {
        const parsed = new URL(normalized);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          setStatus('error');
          setErrorMessage('Reference link must use http:// or https://.');
          return;
        }
      } catch {
        setStatus('error');
        setErrorMessage('Reference link is invalid. Check the URL or leave it blank.');
        return;
      }
    }

    if (!apiUrl) {
      setStatus('error');
      setErrorMessage(
        import.meta.env.DEV
          ? 'DEV HINT: VITE_COMMISSION_API_URL is missing. Add your Cloudflare Worker URL to .env.local and restart Vite to dispatch live emails.'
          : 'Commission dispatch endpoint is temporarily offline. Please reach out directly via ridho@doci.studio.'
      );
      return;
    }

    setStatus('submitting');
    setErrorMessage('');

    const normalizedRef =
      cleanRef && !/^https?:\/\//i.test(cleanRef) ? `https://${cleanRef}` : cleanRef;

    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
          service,
          budget,
          deadline: cleanDeadline,
          brief: cleanBrief,
          referenceUrl: normalizedRef,
          website,
        }),
      });

      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        ticketId?: string;
        error?: string;
      } | null;

      if (!response.ok || !data?.ok || !data.ticketId) {
        setStatus('error');
        setErrorMessage(
          data?.error || `Transmission failed (HTTP ${response.status}). Please retry.`
        );
        return;
      }

      setReceipt({
        ticketId: data.ticketId,
        name: cleanName,
        email: cleanEmail,
        service,
        budget,
        deadline: cleanDeadline,
        brief: cleanBrief,
        referenceUrl: normalizedRef,
      });
      setStatus('confirmed');
      scrollBodyRef.current?.scrollTo({ top: 0, behavior: 'auto' });
    } catch {
      setStatus('error');
      setErrorMessage('Network error reaching dispatch worker. Check your connection and retry.');
    }
  };

  const reducedMotion = prefersReducedMotion();

  return (
    <div
      aria-hidden={!isOpen}
      inert={!isOpen || undefined}
      data-lenis-prevent=""
      className={`fixed inset-0 z-[100] flex justify-end ${
        isOpen
          ? 'visible pointer-events-auto [transition:visibility_0s_linear_0s]'
          : reducedMotion
            ? 'invisible pointer-events-none [transition:visibility_0s_linear_120ms]'
            : 'invisible pointer-events-none [transition:visibility_0s_linear_360ms]'
      }`}
    >
      {/* Dimmed Monolith Backdrop */}
      <div
        aria-hidden="true"
        onClick={() => {
          if (!isSubmitting) onClose();
        }}
        className={`absolute inset-0 bg-[#070707]/80 backdrop-blur-[2px] ${
          reducedMotion
            ? 'transition-opacity duration-100'
            : 'transition-opacity duration-300 ease-out'
        } ${isOpen ? 'opacity-100' : 'opacity-0'}`}
      />

      {/* Slide-Over Tactical Monolith Panel (0px corners, GPU translate3d) */}
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        data-lenis-prevent=""
        className={`relative z-10 flex h-[100dvh] w-full max-w-[580px] flex-col border-l border-monolith-border bg-[#0E0E0E] text-canvas shadow-[-24px_0_64px_rgba(0,0,0,0.85)] will-change-transform ${
          reducedMotion
            ? 'transition-opacity duration-100'
            : 'transition-transform duration-[360ms] ease-[cubic-bezier(0.16,1,0.3,1)]'
        } ${
          isOpen
            ? 'translate-x-0 opacity-100'
            : reducedMotion
              ? 'translate-x-0 opacity-0'
              : 'translate-x-full'
        }`}
      >
        {/* Top 2px Acid Volt Lock Bar */}
        <span aria-hidden="true" className="block h-[2px] w-full shrink-0 bg-acid-volt" />

        {/* Sticky Top Telemetry Strip + Header */}
        <header className="shrink-0 border-b border-monolith-border bg-[#0E0E0E]">
          <div className="flex h-10 items-stretch justify-between border-b border-monolith-border pl-5 md:pl-7">
            <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-telemetry text-acid-volt">
              <span>CH.05 // COMMISSION BRIEF</span>
            </div>

            <div className="flex items-stretch">
              <div className="flex items-center gap-2 px-3.5 font-mono text-[10px] font-bold uppercase tracking-telemetry">
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 shrink-0 ${
                    status === 'confirmed'
                      ? 'bg-signal-pulse shadow-[0_0_8px_#FF1675]'
                      : isSubmitting
                        ? 'hud-live-dot bg-signal-pulse'
                        : 'bg-acid-volt'
                  }`}
                />
                <span
                  className={
                    status === 'confirmed' || isSubmitting
                      ? 'text-signal-pulse'
                      : 'text-canvas/75'
                  }
                >
                  {status === 'confirmed'
                    ? 'RECEIVED'
                    : isSubmitting
                      ? 'TX // LIVE'
                      : 'READY'}
                </span>
              </div>

              <button
                ref={closeBtnRef}
                type="button"
                disabled={isSubmitting}
                onClick={onClose}
                aria-label="Close commission drawer"
                className="flex items-center gap-1.5 border-l border-monolith-border px-4 font-mono text-[11px] font-bold uppercase tracking-telemetry text-canvas/85 transition-colors duration-150 hover:bg-signal-pulse hover:text-canvas focus-visible:bg-signal-pulse focus-visible:text-canvas disabled:opacity-40"
              >
                <span className="hidden text-[10px] text-canvas/45 sm:inline">[ESC]</span>
                <span>CLOSE ✕</span>
              </button>
            </div>
          </div>

          <div className="px-5 py-4 md:px-7 md:py-5">
            <div className="font-mono text-[10px] font-bold uppercase tracking-telemetry text-canvas/50">
              {status === 'confirmed'
                ? 'DISPATCH VERIFIED // DUAL RECEIPT SENT'
                : 'DIRECT ORDER QUEUE // BANDUNG STUDIO'}
            </div>
            <h2
              id={titleId}
              className="mt-1 font-sans text-[clamp(1.65rem,3.4vw,2.15rem)] font-extrabold uppercase leading-[0.9] tracking-[-0.05em] text-canvas"
            >
              {status === 'confirmed' ? (
                <>
                  MISSION BRIEF <span className="text-acid-volt">CONFIRMED</span>
                  <span className="text-signal-pulse">.</span>
                </>
              ) : (
                <>
                  INITIATE <span className="text-acid-volt">ORDER BRIEF</span>
                  <span className="text-signal-pulse">.</span>
                </>
              )}
            </h2>
          </div>
        </header>

        {/* Native Scrollable Content Stage */}
        <div
          ref={scrollBodyRef}
          data-lenis-prevent=""
          className="swiss-grid-bg min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 md:px-7 md:py-6"
        >
          {status === 'confirmed' && receipt ? (
            /* ============================================================ */
            /* MISSION BRIEF CONFIRMED — RECEIPT VIEW                       */
            /* ============================================================ */
            <div className="space-y-5">
              {/* Ticket Badge Block */}
              <div className="border border-acid-volt bg-[#141414] p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="block font-mono text-[10px] font-bold uppercase tracking-telemetry text-canvas/55">
                      ASSIGNED ORDER TICKET
                    </span>
                    <div className="mt-1.5 inline-flex items-center bg-acid-volt px-3 py-1.5 font-mono text-sm font-bold uppercase tracking-telemetry text-monolith-deep">
                      #{receipt.ticketId}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyTicket}
                    className="h-9 border border-monolith-border bg-[#0E0E0E] px-3.5 font-mono text-[10px] font-bold uppercase tracking-telemetry text-canvas transition-colors hover:border-acid-volt hover:text-acid-volt"
                  >
                    {copied ? 'COPIED ✓' : 'COPY ID'}
                  </button>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-canvas/85">
                  A styled confirmation receipt has been dispatched to{' '}
                  <span className="font-mono font-bold text-acid-volt">{receipt.email}</span>.
                </p>

                <div className="mt-3 border-l-2 border-signal-pulse bg-[#0E0E0E] px-3.5 py-2.5 font-mono text-[11px] uppercase tracking-[0.06em] text-canvas/90">
                  Ridho will review your brief and respond within 24 hours.
                </div>
              </div>

              {/* Brief Telemetry Recap Table */}
              <div className="border border-monolith-border bg-[#141414]">
                <div className="border-b border-monolith-border bg-[#0E0E0E] px-4 py-2.5 font-mono text-[10px] font-bold uppercase tracking-telemetry text-acid-volt">
                  01 // TRANSMITTED TELEMETRY
                </div>

                <dl className="divide-y divide-monolith-border text-sm">
                  <div className="grid grid-cols-12">
                    <dt className="col-span-4 border-r border-monolith-border bg-[#0E0E0E] px-3.5 py-2.5 font-mono text-[10px] font-bold uppercase tracking-telemetry text-canvas/55">
                      CLIENT
                    </dt>
                    <dd className="col-span-8 px-3.5 py-2.5 font-semibold text-canvas">
                      {receipt.name}
                    </dd>
                  </div>

                  <div className="grid grid-cols-12">
                    <dt className="col-span-4 border-r border-monolith-border bg-[#0E0E0E] px-3.5 py-2.5 font-mono text-[10px] font-bold uppercase tracking-telemetry text-canvas/55">
                      SERVICE
                    </dt>
                    <dd className="col-span-8 px-3.5 py-2.5 font-semibold text-canvas">
                      {receipt.service}
                    </dd>
                  </div>

                  <div className="grid grid-cols-12">
                    <dt className="col-span-4 border-r border-monolith-border bg-[#0E0E0E] px-3.5 py-2.5 font-mono text-[10px] font-bold uppercase tracking-telemetry text-canvas/55">
                      EST. BUDGET
                    </dt>
                    <dd className="tabular-telemetry col-span-8 px-3.5 py-2.5 font-mono text-xs font-bold text-acid-volt">
                      {receipt.budget}
                    </dd>
                  </div>

                  <div className="grid grid-cols-12">
                    <dt className="col-span-4 border-r border-monolith-border bg-[#0E0E0E] px-3.5 py-2.5 font-mono text-[10px] font-bold uppercase tracking-telemetry text-canvas/55">
                      DEADLINE
                    </dt>
                    <dd className="col-span-8 px-3.5 py-2.5 text-canvas">{receipt.deadline}</dd>
                  </div>

                  {receipt.referenceUrl && (
                    <div className="grid grid-cols-12">
                      <dt className="col-span-4 border-r border-monolith-border bg-[#0E0E0E] px-3.5 py-2.5 font-mono text-[10px] font-bold uppercase tracking-telemetry text-canvas/55">
                        REFERENCE
                      </dt>
                      <dd className="col-span-8 truncate px-3.5 py-2.5 font-mono text-xs">
                        <a
                          href={receipt.referenceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-acid-volt underline hover:text-signal-pulse"
                        >
                          {receipt.referenceUrl} ↗
                        </a>
                      </dd>
                    </div>
                  )}
                </dl>

                <div className="border-t border-monolith-border p-4">
                  <div className="mb-2 font-mono text-[10px] font-bold uppercase tracking-telemetry text-canvas/55">
                    PROJECT BRIEF
                  </div>
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-canvas/85">
                    {receipt.brief}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            /* ============================================================ */
            /* TACTICAL COMMISSION BRIEF FORM                               */
            /* ============================================================ */
            <form id="doci-commission-form" onSubmit={handleSubmit} noValidate className="space-y-5">
              {/* Dev Environment Configuration Hint (never crashes when unset) */}
              {isMissingApiInDev && (
                <div
                  role="note"
                  className="border border-acid-volt/45 bg-[#141414] px-4 py-3 font-mono text-[11px] leading-relaxed text-canvas/85"
                >
                  <span className="font-bold uppercase tracking-telemetry text-acid-volt">
                    DEV HINT // API UNCONFIGURED:
                  </span>{' '}
                  Set <code className="text-acid-volt">VITE_COMMISSION_API_URL</code> in{' '}
                  <code className="text-canvas">.env.local</code> pointing to your Cloudflare Worker
                  to enable live Resend email dispatch.
                </div>
              )}

              {/* 1. Name & Email */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="commission-name"
                    className="mb-1.5 flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-telemetry text-canvas/75"
                  >
                    <span>01 // YOUR NAME</span>
                    <span className="text-signal-pulse">REQ *</span>
                  </label>
                  <input
                    id="commission-name"
                    name="name"
                    type="text"
                    required
                    maxLength={120}
                    autoComplete="name"
                    disabled={isSubmitting}
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      clearErrorIfAny();
                    }}
                    placeholder="Ridho / Studio Name"
                    className="h-11 w-full rounded-none border border-monolith-border bg-[#141414] px-3.5 font-sans text-sm text-canvas placeholder:text-canvas/30 focus:border-acid-volt focus:outline-none disabled:opacity-50"
                  />
                </div>

                <div>
                  <label
                    htmlFor="commission-email"
                    className="mb-1.5 flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-telemetry text-canvas/75"
                  >
                    <span>02 // EMAIL ADDRESS</span>
                    <span className="text-signal-pulse">REQ *</span>
                  </label>
                  <input
                    id="commission-email"
                    name="email"
                    type="email"
                    required
                    maxLength={160}
                    autoComplete="email"
                    disabled={isSubmitting}
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      clearErrorIfAny();
                    }}
                    placeholder="you@domain.com"
                    className="h-11 w-full rounded-none border border-monolith-border bg-[#141414] px-3.5 font-sans text-sm text-canvas placeholder:text-canvas/30 focus:border-acid-volt focus:outline-none disabled:opacity-50"
                  />
                </div>
              </div>

              {/* 2. Service Category Tactical Toggles */}
              <fieldset disabled={isSubmitting} className="min-w-0">
                <legend className="mb-2 flex w-full items-center justify-between font-mono text-[10px] font-bold uppercase tracking-telemetry text-canvas/75">
                  <span>03 // SERVICE CATEGORY</span>
                  <span className="text-signal-pulse">SELECT 01 *</span>
                </legend>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {SERVICE_OPTIONS.map((item) => {
                    const active = service === item.label;
                    return (
                      <button
                        key={item.label}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setService(item.label);
                          clearErrorIfAny();
                        }}
                        className={`group relative flex min-h-[46px] items-center justify-between rounded-none border px-3.5 py-2.5 text-left transition-colors duration-150 ${
                          active
                            ? 'border-acid-volt bg-acid-volt/[0.12] text-acid-volt'
                            : 'border-monolith-border bg-[#141414] text-canvas/85 hover:border-canvas/40 hover:text-canvas'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 pr-2">
                          <span
                            className={`font-mono text-[10px] font-bold tracking-telemetry ${
                              active ? 'text-acid-volt' : 'text-canvas/40 group-hover:text-canvas/70'
                            }`}
                          >
                            {item.code}
                          </span>
                          <span className="font-sans text-[13px] font-bold leading-tight">
                            {item.label}
                          </span>
                        </span>
                        <span
                          aria-hidden="true"
                          className={`h-2 w-2 shrink-0 ${
                            active ? 'bg-signal-pulse' : 'border border-canvas/25 bg-transparent'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {/* 3. Estimated Budget (IDR) Tactical Toggles */}
              <fieldset disabled={isSubmitting} className="min-w-0">
                <legend className="mb-2 flex w-full items-center justify-between font-mono text-[10px] font-bold uppercase tracking-telemetry text-canvas/75">
                  <span>04 // ESTIMATED BUDGET (IDR)</span>
                  <span className="text-signal-pulse">SELECT 01 *</span>
                </legend>
                <div className="grid grid-cols-2 gap-2">
                  {BUDGET_OPTIONS.map((tier) => {
                    const active = budget === tier;
                    return (
                      <button
                        key={tier}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setBudget(tier);
                          clearErrorIfAny();
                        }}
                        className={`tabular-telemetry flex h-11 items-center justify-between rounded-none border px-3.5 font-mono text-xs font-bold tracking-[0.04em] transition-colors duration-150 ${
                          active
                            ? 'border-acid-volt bg-acid-volt/[0.12] text-acid-volt'
                            : 'border-monolith-border bg-[#141414] text-canvas/80 hover:border-canvas/40 hover:text-canvas'
                        }`}
                      >
                        <span>{tier}</span>
                        <span
                          aria-hidden="true"
                          className={`h-2 w-2 shrink-0 ${
                            active ? 'bg-signal-pulse' : 'border border-canvas/25 bg-transparent'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {/* 4. Target Deadline */}
              <div>
                <label
                  htmlFor="commission-deadline"
                  className="mb-1.5 flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-telemetry text-canvas/75"
                >
                  <span>05 // TARGET DEADLINE</span>
                  <span className="text-signal-pulse">REQ *</span>
                </label>
                <input
                  id="commission-deadline"
                  name="deadline"
                  type="text"
                  required
                  maxLength={120}
                  disabled={isSubmitting}
                  value={deadline}
                  onChange={(e) => {
                    setDeadline(e.target.value);
                    clearErrorIfAny();
                  }}
                  placeholder="2 minggu / 20 Des"
                  className="h-11 w-full rounded-none border border-monolith-border bg-[#141414] px-3.5 font-sans text-sm text-canvas placeholder:text-canvas/30 focus:border-acid-volt focus:outline-none disabled:opacity-50"
                />
              </div>

              {/* 5. Project Brief + Optional Reference Link */}
              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="commission-brief"
                    className="mb-1.5 flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-telemetry text-canvas/75"
                  >
                    <span>06 // PROJECT BRIEF</span>
                    <span className="tabular-telemetry text-canvas/45">
                      {brief.length}/4000 <span className="text-signal-pulse">*</span>
                    </span>
                  </label>
                  <textarea
                    id="commission-brief"
                    name="brief"
                    rows={4}
                    required
                    maxLength={4000}
                    disabled={isSubmitting}
                    value={brief}
                    onChange={(e) => {
                      setBrief(e.target.value);
                      clearErrorIfAny();
                    }}
                    placeholder="Outline your deliverables, visual direction, spatial data scope, or key goals..."
                    className="w-full resize-y rounded-none border border-monolith-border bg-[#141414] p-3.5 font-sans text-sm leading-relaxed text-canvas placeholder:text-canvas/30 focus:border-acid-volt focus:outline-none disabled:opacity-50"
                  />
                </div>

                <div>
                  <label
                    htmlFor="commission-reference"
                    className="mb-1.5 flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-telemetry text-canvas/75"
                  >
                    <span>REFERENCE LINK</span>
                    <span className="text-canvas/40">OPTIONAL (FIGMA / DRIVE / PINTEREST)</span>
                  </label>
                  <input
                    id="commission-reference"
                    name="referenceUrl"
                    type="url"
                    maxLength={500}
                    disabled={isSubmitting}
                    value={referenceUrl}
                    onChange={(e) => {
                      setReferenceUrl(e.target.value);
                      clearErrorIfAny();
                    }}
                    placeholder="https://drive.google.com/... or figma.com/..."
                    className="h-11 w-full rounded-none border border-monolith-border bg-[#141414] px-3.5 font-mono text-xs text-canvas placeholder:text-canvas/30 focus:border-acid-volt focus:outline-none disabled:opacity-50"
                  />
                </div>
              </div>

              {/* 6. Hidden Honeypot Input (Anti-Bot) */}
              <div className="sr-only" aria-hidden="true">
                <label htmlFor="commission-website">Website</label>
                <input
                  id="commission-website"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>

              {/* Validation / Network Error Readout */}
              {errorMessage && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 border border-signal-pulse bg-signal-pulse/[0.12] px-4 py-3 font-mono text-xs leading-relaxed text-canvas"
                >
                  <span aria-hidden="true" className="mt-1 h-2 w-2 shrink-0 bg-signal-pulse" />
                  <span>{errorMessage}</span>
                </div>
              )}
            </form>
          )}
        </div>

        {/* Sticky Bottom CTA Bar */}
        <footer className="shrink-0 border-t border-monolith-border bg-[#0E0E0E] px-5 py-4 md:px-7">
          {status === 'confirmed' ? (
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={resetForm}
                className="flex h-12 items-center justify-center rounded-none border border-monolith-border bg-[#141414] px-4 font-mono text-[11px] font-bold uppercase tracking-telemetry text-canvas transition-colors hover:border-acid-volt hover:text-acid-volt"
              >
                NEW BRIEF
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex h-12 items-center justify-center rounded-none bg-acid-volt px-4 font-mono text-[11px] font-bold uppercase tracking-telemetry text-monolith-deep transition-colors hover:bg-signal-pulse hover:text-canvas"
              >
                DONE ↗
              </button>
            </div>
          ) : (
            <>
              <button
                type="submit"
                form="doci-commission-form"
                disabled={isSubmitting}
                className="flex h-12 w-full items-center justify-center gap-2.5 rounded-none bg-acid-volt px-6 font-mono text-xs font-bold uppercase tracking-telemetry text-monolith-deep transition-colors duration-150 hover:bg-signal-pulse hover:text-canvas focus-visible:bg-signal-pulse focus-visible:text-canvas disabled:cursor-not-allowed disabled:opacity-75"
              >
                {isSubmitting ? (
                  <>
                    <span aria-hidden="true" className="hud-live-dot h-2 w-2 bg-signal-pulse" />
                    <span>TRANSMITTING...</span>
                  </>
                ) : (
                  <span>TRANSMIT ORDER BRIEF ↗</span>
                )}
              </button>

              <div className="mt-2.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-telemetry text-canvas/45">
                <span>INSTANT EMAIL RECEIPT</span>
                <span className="tabular-telemetry">SLA // &lt; 24 HOURS</span>
              </div>
            </>
          )}
        </footer>
      </section>
    </div>
  );
}
