import { type ReactNode, useEffect, useRef, useState } from 'react';
import { useInViewOnce, usePrefersReducedMotion } from '../hooks/useMotion';

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

function easeOutExpoApprox(t: number): number {
  return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

interface RevealProps {
  children: ReactNode;
  active?: boolean;
  delayMs?: number;
  durationMs?: number;
  y?: number;
  className?: string;
}

export function Reveal({
  children,
  active,
  delayMs = 0,
  durationMs = 700,
  y = 14,
  className = '',
}: RevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const inView = useInViewOnce(ref, 0.16);
  const reduced = usePrefersReducedMotion();
  const shown = active !== undefined ? active : inView;

  return (
    <div
      ref={active === undefined ? ref : undefined}
      style={{
        transitionProperty: 'opacity, transform',
        transitionDuration: reduced ? '0ms' : `${durationMs}ms`,
        transitionDelay: reduced || !shown ? '0ms' : `${delayMs}ms`,
        transitionTimingFunction: EASE,
        transform: shown || reduced ? 'translate3d(0, 0, 0)' : `translate3d(0, ${y}px, 0)`,
        opacity: shown || reduced ? 1 : 0,
      }}
      className={className}
    >
      {children}
    </div>
  );
}

interface MaskedLineProps {
  children: ReactNode;
  active?: boolean;
  delayMs?: number;
  durationMs?: number;
  yPx?: number;
  className?: string;
  asBlock?: boolean;
}

export function MaskedLine({
  children,
  active,
  delayMs = 0,
  durationMs = 800,
  yPx = 24,
  className = '',
  asBlock = true,
}: MaskedLineProps) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInViewOnce(ref, 0.18);
  const reduced = usePrefersReducedMotion();
  const shown = active !== undefined ? active : inView;

  return (
    <span
      ref={active === undefined ? ref : undefined}
      className={`${asBlock ? 'block' : 'inline-block'} overflow-hidden ${className}`}
    >
      <span
        style={{
          transitionProperty: 'opacity, transform',
          transitionDuration: reduced ? '0ms' : `${durationMs}ms`,
          transitionDelay: reduced || !shown ? '0ms' : `${delayMs}ms`,
          transitionTimingFunction: EASE,
          transform: shown || reduced ? 'translate3d(0, 0, 0)' : `translate3d(0, ${yPx}px, 0)`,
          opacity: shown || reduced ? 1 : 0,
        }}
        className="block"
      >
        {children}
      </span>
    </span>
  );
}

interface AnimatedHeadingProps {
  lines: ReactNode[];
  active?: boolean;
  baseDelayMs?: number;
  staggerMs?: number;
  durationMs?: number;
  className?: string;
}

export function AnimatedHeading({
  lines,
  active,
  baseDelayMs = 0,
  staggerMs = 135,
  durationMs = 800,
  className = '',
}: AnimatedHeadingProps) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInViewOnce(ref, 0.18);
  const shown = active !== undefined ? active : inView;

  return (
    <span ref={active === undefined ? ref : undefined} className={`block ${className}`}>
      {lines.map((line, index) => (
        <MaskedLine
          key={index}
          active={shown}
          delayMs={baseDelayMs + index * staggerMs}
          durationMs={durationMs}
          yPx={26}
        >
          {line}
        </MaskedLine>
      ))}
    </span>
  );
}

interface AnimatedScriptTextProps {
  children: ReactNode;
  active?: boolean;
  delayMs?: number;
  durationMs?: number;
  className?: string;
}

/**
 * Smooth left-to-right text-mask reveal for Great Vibes script accents.
 * Uses generous padding and overflow margins so decorative ascenders/descenders never clip.
 */
export function AnimatedScriptText({
  children,
  active,
  delayMs = 200,
  durationMs = 1250,
  className = '',
}: AnimatedScriptTextProps) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInViewOnce(ref, 0.18);
  const reduced = usePrefersReducedMotion();
  const shown = active !== undefined ? active : inView;

  return (
    <span
      ref={active === undefined ? ref : undefined}
      style={{
        transitionProperty: 'clip-path, opacity, transform',
        transitionDuration: reduced ? '0ms' : `${durationMs}ms, 850ms, 950ms`,
        transitionDelay: reduced || !shown ? '0ms' : `${delayMs}ms`,
        transitionTimingFunction: EASE,
        clipPath:
          shown || reduced
            ? 'inset(-15% -18% -18% -10%)'
            : 'inset(-15% 105% -18% -10%)',
        transform: shown || reduced ? 'translate3d(0, 0, 0)' : 'translate3d(0, 8px, 0)',
        opacity: shown || reduced ? 1 : 0,
        letterSpacing: '0em',
      }}
      className={`inline-block font-script font-normal px-1.5 py-0.5 align-baseline ${className}`}
    >
      {children}
    </span>
  );
}

interface AnimatedParagraphProps {
  children: ReactNode;
  active?: boolean;
  delayMs?: number;
  durationMs?: number;
  className?: string;
}

export function AnimatedParagraph({
  children,
  active,
  delayMs = 160,
  durationMs = 600,
  className = '',
}: AnimatedParagraphProps) {
  return (
    <Reveal active={active} delayMs={delayMs} durationMs={durationMs} y={10} className={className}>
      {children}
    </Reveal>
  );
}

interface AnimatedSectionLabelProps {
  children: ReactNode;
  active?: boolean;
  delayMs?: number;
  durationMs?: number;
  className?: string;
}

export function AnimatedSectionLabel({
  children,
  active,
  delayMs = 0,
  durationMs = 450,
  className = '',
}: AnimatedSectionLabelProps) {
  return (
    <Reveal active={active} delayMs={delayMs} durationMs={durationMs} y={6} className={className}>
      {children}
    </Reveal>
  );
}

interface AnimatedCounterProps {
  target: number;
  suffix?: string;
  active?: boolean;
  delayMs?: number;
  durationMs?: number;
  className?: string;
}

export function AnimatedCounter({
  target,
  suffix = '+',
  active,
  delayMs = 120,
  durationMs = 1800,
  className = '',
}: AnimatedCounterProps) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInViewOnce(ref, 0.2);
  const reduced = usePrefersReducedMotion();
  const shown = active !== undefined ? active : inView;

  const [value, setValue] = useState(reduced ? target : 0);
  const [showSuffix, setShowSuffix] = useState(reduced);
  const startedRef = useRef(false);

  useEffect(() => {
    if (reduced) {
      setValue(target);
      setShowSuffix(true);
      return;
    }
    if (!shown || startedRef.current) return;
    startedRef.current = true;

    let rafId = 0;
    const startAt = performance.now() + delayMs;

    const tick = (now: number) => {
      if (now < startAt) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      const elapsed = now - startAt;
      const p = Math.min(1, elapsed / durationMs);
      const eased = easeOutExpoApprox(p);
      setValue(Math.min(target, Math.round(eased * target)));

      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setValue(target);
        setShowSuffix(true);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [shown, reduced, target, delayMs, durationMs]);

  return (
    <span ref={active === undefined ? ref : undefined} className={`relative inline-grid place-items-center tabular-nums ${className}`}>
      <span aria-hidden="true" className="invisible select-none">
        {target}
        {suffix}
      </span>
      <span className="col-start-1 row-start-1 inline-flex items-baseline justify-center">
        <span>{value}</span>
        {suffix && (
          <span
            style={{
              transitionDuration: reduced ? '0ms' : '420ms',
              transitionTimingFunction: EASE,
            }}
            className={`inline-block transition-all ${
              showSuffix ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1.5'
            }`}
          >
            {suffix}
          </span>
        )}
      </span>
    </span>
  );
}

interface ImageRevealProps {
  children: ReactNode;
  active?: boolean;
  delayMs?: number;
  durationMs?: number;
  className?: string;
}

export function ImageReveal({
  children,
  active,
  delayMs = 0,
  durationMs = 850,
  className = '',
}: ImageRevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const inView = useInViewOnce(ref, 0.16);
  const reduced = usePrefersReducedMotion();
  const shown = active !== undefined ? active : inView;

  return (
    <div
      ref={active === undefined ? ref : undefined}
      style={{
        transitionProperty: 'opacity, transform, clip-path',
        transitionDuration: reduced ? '0ms' : `${durationMs}ms`,
        transitionDelay: reduced || !shown ? '0ms' : `${delayMs}ms`,
        transitionTimingFunction: EASE,
        clipPath:
          shown || reduced ? 'inset(0% 0% 0% 0% round 8px)' : 'inset(0% 0% 14% 0% round 8px)',
        transform: shown || reduced ? 'scale(1)' : 'scale(1.04)',
        opacity: shown || reduced ? 1 : 0,
      }}
      className={className}
    >
      {children}
    </div>
  );
}

interface LineStretchProps {
  active?: boolean;
  delayMs?: number;
  durationMs?: number;
  className?: string;
}

export function LineStretch({
  active,
  delayMs = 0,
  durationMs = 850,
  className = 'h-[2px] w-full bg-mint-primary',
}: LineStretchProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const inView = useInViewOnce(ref, 0.2);
  const reduced = usePrefersReducedMotion();
  const shown = active !== undefined ? active : inView;

  return (
    <div
      ref={active === undefined ? ref : undefined}
      aria-hidden="true"
      style={{
        transitionProperty: 'transform',
        transitionDuration: reduced ? '0ms' : `${durationMs}ms`,
        transitionDelay: reduced || !shown ? '0ms' : `${delayMs}ms`,
        transitionTimingFunction: EASE,
        transformOrigin: 'left center',
        transform: shown || reduced ? 'scaleX(1)' : 'scaleX(0)',
      }}
      className={className}
    />
  );
}
