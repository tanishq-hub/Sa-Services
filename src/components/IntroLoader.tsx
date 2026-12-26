import { useEffect, useState } from 'react';
import { BrandMark } from './BrandMark';

interface IntroLoaderProps {
  onComplete: () => void;
}

const SESSION_KEY = 'sa_service_intro_shown';

export function IntroLoader({ onComplete }: IntroLoaderProps) {
  const [shouldRender, setShouldRender] = useState(() => {
    if (typeof window === 'undefined') return false;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return false;
    return sessionStorage.getItem(SESSION_KEY) !== '1';
  });

  const [stage, setStage] = useState<'reveal' | 'line' | 'exit'>('reveal');

  useEffect(() => {
    if (!shouldRender) {
      onComplete();
      return;
    }

    sessionStorage.setItem(SESSION_KEY, '1');

    const lineTimer = window.setTimeout(() => setStage('line'), 160);
    const exitTimer = window.setTimeout(() => {
      setStage('exit');
      onComplete();
    }, 820);
    const unmountTimer = window.setTimeout(() => setShouldRender(false), 1180);

    return () => {
      window.clearTimeout(lineTimer);
      window.clearTimeout(exitTimer);
      window.clearTimeout(unmountTimer);
    };
  }, [shouldRender, onComplete]);

  if (!shouldRender) return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[100] bg-pure-white flex items-center justify-center transition-opacity duration-350 sa-ease ${
        stage === 'exit' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center gap-3.5 px-6">
        <div className="overflow-hidden">
          <div
            className={`flex items-center gap-3 transition-all duration-500 sa-ease ${
              stage === 'reveal' || stage === 'line' || stage === 'exit'
                ? 'opacity-100 translate-y-0'
                : 'opacity-0 translate-y-4'
            }`}
          >
            <BrandMark variant="on-light" size={32} />
            <span className="font-headline font-medium text-[26px] text-charcoal tracking-tight">
              SA Services
            </span>
          </div>
        </div>

        <div className="w-40 h-[2px] bg-border-subtle overflow-hidden rounded-full">
          <div
            className={`h-full bg-mint-primary origin-left transition-transform duration-500 sa-ease ${
              stage === 'line' || stage === 'exit' ? 'scale-x-100' : 'scale-x-0'
            }`}
          />
        </div>
      </div>
    </div>
  );
}
