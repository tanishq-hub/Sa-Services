import { GoalPicker } from './components/GoalPicker';
import { MobileNav } from './components/MobileNav';
import { Reviews } from './components/Reviews';
import { useCopy } from './hooks/useCopy';
import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { BankingPartnersAndFooter } from './components/BankingPartnersAndFooter';
import { ContactSection } from './components/ContactSection';
import { CredibilityAndAbout } from './components/CredibilityAndAbout';
import { FinancialAssistant } from './components/FinancialAssistant';
import { FinancialJourneySection } from './components/FinancialJourneySection';
import { FinancialTools } from './components/FinancialTools';
import { HeroSection } from './components/HeroSection';
import { IntroLoader } from './components/IntroLoader';
import { ServicesSection } from './components/ServicesSection';
import { TeamSection } from './components/TeamSection';
import { StatementBanner, TrustAndFaqSection } from './components/TrustAndFaqSection';
import { SERVICES, TEAM_MEMBERS, type ServiceItem } from './data/consultancy';

const PlanningPage = lazy(() => import('./pages/PlanningPage').then(m => ({ default: m.PlanningPage })));
const ToolsHubPage = lazy(() =>
  import('./pages/ToolsHubPage').then((m) => ({ default: m.ToolsHubPage })),
);
const EligibilityCheckerPage = lazy(() =>
  import('./pages/EligibilityCheckerPage').then((m) => ({ default: m.EligibilityCheckerPage })),
);
const ProductFinderPage = lazy(() =>
  import('./pages/ProductFinderPage').then((m) => ({ default: m.ProductFinderPage })),
);
const DocumentChecklistPage = lazy(() =>
  import('./pages/DocumentChecklistPage').then((m) => ({ default: m.DocumentChecklistPage })),
);
const ServiceDetailPage = lazy(() =>
  import('./pages/ServiceDetailPage').then((m) => ({ default: m.ServiceDetailPage })),
);
const CompareLendersPage = lazy(() =>
  import('./pages/CompareLendersPage').then((m) => ({ default: m.CompareLendersPage })),
);
const KnowledgeCentrePage = lazy(() =>
  import('./pages/KnowledgeCentrePage').then((m) => ({ default: m.KnowledgeCentrePage })),
);
const ApplyPage = lazy(() =>
  import('./pages/ApplyPage').then((m) => ({ default: m.ApplyPage })),
);

function HomePage({
  onOpenAssistant,
  introReady,
}: {
  onOpenAssistant: () => void;
  introReady: boolean;
}) {
  const [selectedService, setSelectedService] = useState<ServiceItem | null>(null);
  const [formServiceValue, setFormServiceValue] = useState<string>(SERVICES[0].value);
  const location = useLocation();

  useEffect(() => {
    document.title = 'SA Services — Financial Consultancy | Established in 2018';
    if (location.hash) {
      const id = location.hash.replace('#', '');
      const el = document.getElementById(id);
      if (el) {
        setTimeout(() => el.scrollIntoView({ behavior: 'auto' }), 60);
      }
    }
  }, [location.hash]);

  function handleSelectService(service: ServiceItem) {
    setSelectedService(service);
    setFormServiceValue(service.value);
  }

  return (
    <>
      <HeroSection onOpenAssistant={onOpenAssistant} introReady={introReady} />

      <main id="main" tabIndex={-1}>
        <div className="max-w-7xl mx-auto px-5 md:px-8">
          <GoalPicker onSelect={handleSelectService} />
          <CredibilityAndAbout />
        </div>

        {/* Full-width #F5F5F5 Experience & Our Team Section */}
        <TeamSection members={TEAM_MEMBERS} />

        <div className="max-w-7xl mx-auto px-5 md:px-8">
          <ServicesSection
            selectedService={selectedService}
            onSelectService={handleSelectService}
          />
          <StatementBanner />
        </div>

        {/* Full-width Off-White Serpentine S-Shaped 4-Step Financial Journey */}
        <FinancialJourneySection />

        {/* Full-width Dark Contrasting Financial Calculators Hub Preview */}
        <FinancialTools />

        <div className="max-w-7xl mx-auto px-5 md:px-8">
          <Reviews />
          <TrustAndFaqSection />
          <ContactSection
            selectedServiceValue={formServiceValue}
            onServiceValueChange={setFormServiceValue}
          />
        </div>
      </main>

      <BankingPartnersAndFooter />
    </>
  );
}

export function App() {
  const t = useCopy();
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [introReady, setIntroReady] = useState(false);
  const location = useLocation();

  const handleIntroComplete = useCallback(() => {
    setIntroReady(true);
  }, []);

  return (
    <>
      <a className="sa-skip" href="#main">{t("Skip to content")}</a>
      <IntroLoader onComplete={handleIntroComplete} />

      <Suspense
        fallback={
          <div role="status" className="min-h-screen bg-off-white flex items-center justify-center gap-3 font-body text-text-secondary">
            <span className="size-5 rounded-full border-2 border-mint-deep border-t-transparent motion-safe:animate-spin" aria-hidden />
            {t("Loading SA Services...")}
          </div>
        }
      >
        <div key={location.pathname} className="sa-page-enter">
          <Routes>
            <Route
              path="/"
              element={
                <HomePage onOpenAssistant={() => setAssistantOpen(true)} introReady={introReady} />
              }
            />
            <Route path="/services/:slug" element={<ServiceDetailPage />} />
            <Route path="/tools" element={<ToolsHubPage key={location.search} />} />
            <Route path="/eligibility" element={<EligibilityCheckerPage />} />
            <Route path="/plan" element={<PlanningPage />} />
            <Route path="/compare" element={<CompareLendersPage />} />
            <Route path="/finder" element={<ProductFinderPage />} />
            <Route path="/documents" element={<DocumentChecklistPage />} />
            <Route path="/apply" element={<ApplyPage />} />
            <Route path="/knowledge" element={<KnowledgeCentrePage />} />
            <Route path="/knowledge/:slug" element={<KnowledgeCentrePage />} />
            <Route
              path="*"
              element={
                <HomePage onOpenAssistant={() => setAssistantOpen(true)} introReady={introReady} />
              }
            />
          </Routes>
        </div>
      </Suspense>

      <MobileNav onChat={() => setAssistantOpen(true)} />
      <FinancialAssistant open={assistantOpen} onOpenChange={setAssistantOpen} />
    </>
  );
}

export default App;
