import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import type { TeamMember } from '../data/consultancy';
import { usePrefersReducedMotion } from '../hooks/useMotion';

interface TeamProfileModalProps {
  member: TeamMember | null;
  originRect: DOMRect | null;
  onClose: () => void;
  returnFocusTo: HTMLButtonElement | null;
}

const EASE_EDITORIAL = 'cubic-bezier(0.22, 1, 0.36, 1)';
const OPEN_DURATION_MS = 540;
const CLOSE_DURATION_MS = 460;

export function TeamProfileModal({
  member,
  originRect,
  onClose,
  returnFocusTo,
}: TeamProfileModalProps) {
  const reducedMotion = usePrefersReducedMotion();
  const [phase, setPhase] = useState<'entering' | 'open' | 'closing'>('entering');
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  // Subtle shared-element directional offset from the clicked portrait toward viewport center
  const originOffset = (() => {
    if (!originRect || typeof window === 'undefined' || reducedMotion) {
      return { x: 0, y: 12 };
    }
    const cardCenterX = originRect.left + originRect.width / 2;
    const cardCenterY = originRect.top + originRect.height / 2;
    const viewCenterX = window.innerWidth / 2;
    const viewCenterY = window.innerHeight / 2;
    const dx = Math.max(-140, Math.min(140, (cardCenterX - viewCenterX) * 0.28));
    const dy = Math.max(-90, Math.min(90, (cardCenterY - viewCenterY) * 0.28));
    return { x: dx, y: dy };
  })();

  const triggerClose = useCallback(() => {
    if (reducedMotion) {
      onClose();
      return;
    }
    setPhase((prev) => {
      if (prev === 'closing') return prev;
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = window.setTimeout(() => {
        onClose();
      }, CLOSE_DURATION_MS);
      return 'closing';
    });
  }, [onClose, reducedMotion]);

  // Enter animation + scroll lock + focus management
  useEffect(() => {
    if (!member) return;

    const prevOverflow = document.body.style.overflow;
    const prevPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    let raf1 = 0;
    let raf2 = 0;

    if (reducedMotion) {
      setPhase('open');
    } else {
      setPhase('entering');
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          setPhase('open');
        });
      });
    }

    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus({ preventScroll: true });
    }, 30);

    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      window.clearTimeout(focusTimer);
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
      document.body.style.overflow = prevOverflow;
      document.body.style.paddingRight = prevPaddingRight;
      if (returnFocusTo && typeof returnFocusTo.focus === 'function') {
        returnFocusTo.focus({ preventScroll: true });
      }
    };
  }, [member, reducedMotion, returnFocusTo]);

  // Escape key & strict keyboard focus trap
  useEffect(() => {
    if (!member) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        triggerClose();
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        );
        if (focusables.length === 0) {
          e.preventDefault();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [member, triggerClose]);

  if (!member || typeof document === 'undefined') return null;

  const isVisible = phase === 'open';
  const isClosing = phase === 'closing';
  const activeDuration = isClosing ? CLOSE_DURATION_MS : OPEN_DURATION_MS;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="presentation"
    >
      {/* Lightly darkened and blurred backdrop only while modal is mounted */}
      <div
        aria-hidden="true"
        onClick={triggerClose}
        style={{
          transitionDuration: reducedMotion ? '0ms' : `${activeDuration}ms`,
          transitionTimingFunction: EASE_EDITORIAL,
        }}
        className={`fixed inset-0 bg-charcoal/40 backdrop-blur-[8px] transition-opacity ${
          isVisible ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Floating Bubble-Style Glassmorphism Modal */}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="team-modal-name"
        aria-describedby="team-modal-bio"
        tabIndex={-1}
        style={{
          transitionDuration: reducedMotion ? '0ms' : `${activeDuration}ms`,
          transitionTimingFunction: EASE_EDITORIAL,
          transform: isVisible
            ? 'translate3d(0, 0, 0) scale(1)'
            : `translate3d(${originOffset.x}px, ${originOffset.y}px, 0) scale(0.94)`,
        }}
        className={`relative z-10 w-[90vw] max-w-[780px] max-h-[85dvh] overflow-y-auto rounded-[28px] md:rounded-[34px] border border-pure-white/80 bg-pure-white/84 backdrop-blur-[24px] shadow-[0_24px_64px_rgba(33,33,33,0.16)] transition-all focus:outline-none ${
          isVisible ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {/* Minimal Close Button */}
        <button
          ref={closeBtnRef}
          type="button"
          onClick={triggerClose}
          aria-label="Close team member profile"
          className="sticky md:absolute top-4 right-4 ml-auto mt-4 mr-4 md:mt-0 md:mr-0 z-20 w-10 h-10 rounded-full border border-border-subtle/80 bg-pure-white/85 hover:bg-charcoal hover:text-pure-white hover:border-charcoal text-charcoal inline-flex items-center justify-center transition-colors duration-200 cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8 items-center p-5 sm:p-7 md:p-8 -mt-10 md:mt-0">
          {/* Left (~40% on Desktop): Full-Colour Original Portrait */}
          <div
            style={{
              transitionDuration: reducedMotion ? '0ms' : '480ms',
              transitionDelay: reducedMotion || isClosing ? '0ms' : '70ms',
              transitionTimingFunction: EASE_EDITORIAL,
            }}
            className={`md:col-span-5 transition-all ${
              isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
            }`}
          >
            <div className="aspect-[4/5] w-full max-w-[260px] md:max-w-none mx-auto overflow-hidden rounded-[22px] border border-pure-white/90 bg-off-white shadow-sm">
              {member.photoUrl ? (
                <img
                  src={member.photoUrl}
                  alt={member.photoAlt}
                  className="w-full h-full object-cover object-top block"
                />
              ) : (
                <div
                  role="img"
                  aria-label={member.photoAlt}
                  className="w-full h-full bg-gradient-to-b from-[#E5F8EE] to-[#D4F3E2] flex flex-col items-center justify-end p-6"
                >
                  <svg
                    viewBox="0 0 160 190"
                    className="w-3/4 h-auto text-mint-deep/50"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <circle cx="80" cy="58" r="30" />
                    <path d="M24 176c0-32 25-56 56-56s56 24 56 56v14H24v-14z" />
                  </svg>
                </div>
              )}
            </div>
          </div>

          {/* Right (~60% on Desktop): Name, Optional Designation, Biography */}
          <div className="md:col-span-7 flex flex-col justify-center space-y-4 md:pr-6">
            <div
              style={{
                transitionDuration: reducedMotion ? '0ms' : '460ms',
                transitionDelay: reducedMotion || isClosing ? '0ms' : '140ms',
                transitionTimingFunction: EASE_EDITORIAL,
              }}
              className={`space-y-1.5 transition-all ${
                isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2.5'
              }`}
            >
              <h3
                id="team-modal-name"
                className="font-headline text-[28px] sm:text-[32px] md:text-[36px] leading-[1.14] text-charcoal tracking-tight"
              >
                {member.name}
              </h3>

              {member.designation && (
                <p className="font-body text-[13px] md:text-[15px] text-mint-deep tracking-wide">
                  {member.designation}
                </p>
              )}

              <div aria-hidden="true" className="pt-1.5">
                <span className="block h-[2px] w-14 bg-mint-primary rounded-full" />
              </div>
            </div>

            <p
              id="team-modal-bio"
              style={{
                transitionDuration: reducedMotion ? '0ms' : isClosing ? '180ms' : '500ms',
                transitionDelay: reducedMotion || isClosing ? '0ms' : '210ms',
                transitionTimingFunction: EASE_EDITORIAL,
              }}
              className={`font-body text-[14px] md:text-[16px] leading-[1.75] text-text-secondary transition-all ${
                isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
              }`}
            >
              {member.biography}
            </p>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
