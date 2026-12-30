import { useCopy } from '../hooks/useCopy';
import { type ReactNode, useEffect } from 'react';
import { BankingPartnersAndFooter } from './BankingPartnersAndFooter';
import { Navbar } from './Navbar';

interface PageShellProps {
  title: string;
  description: string;
  eyebrow?: string;
  heading: string;
  subtitle?: string;
  children: ReactNode;
}

export function PageShell({
  title,
  description,
  eyebrow,
  heading,
  subtitle,
  children,
}: PageShellProps) {
  const t = useCopy();
  const pageTitle = t(title);
  useEffect(() => {
    document.title = `${pageTitle} | SA Services`;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute('content', description);
    }
  }, [pageTitle, description]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [title, description]);

  return (
    <div className="min-h-screen flex flex-col bg-off-white text-text-primary">
      <section className="bg-pure-white rounded-b-2xl pt-4 md:pt-5 pb-8 md:pb-10 px-5 md:px-8 border-b border-border-subtle">
        <div className="max-w-7xl mx-auto">
          <div className="mb-6 md:mb-8">
            <Navbar />
          </div>
          <div className="max-w-3xl">
            {eyebrow && (
              <span className="inline-flex items-center gap-2 rounded-full bg-mint-light border border-border-subtle px-3.5 py-1 font-body text-label-md text-mint-deep mb-3">
                <span className="w-2 h-2 rounded-full bg-mint-deep" aria-hidden="true" />
                {t(eyebrow)}
              </span>
            )}
            <h1 className="font-display font-medium text-headline-lg text-charcoal">
              {t(heading)}
            </h1>
            {subtitle && (
              <p className="font-body text-body-md text-text-secondary mt-2.5">{t(subtitle)}</p>
            )}
          </div>
        </div>
      </section>

      <main id="main" tabIndex={-1} className="flex-1 max-w-7xl w-full mx-auto px-5 md:px-8 py-8 md:py-12">
        {children}
      </main>

      <BankingPartnersAndFooter />
    </div>
  );
}
