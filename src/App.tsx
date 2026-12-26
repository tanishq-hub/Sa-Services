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
const TrackApplicationPage = lazy(() =>
  import('./pages/TrackApplicationPage').then((m) => ({ default: m.TrackApplicationPage })),
);
const AdminDashboardPage = lazy(() =>
  import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })),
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
        setTimeout(() => el.scrollIntoView({ behavior: 'smooth' }), 60);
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

      <main>
        <div className="max-w-7xl mx-auto px-5 md:px-8">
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
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [introReady, setIntroReady] = useState(false);
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');

  const handleIntroComplete = useCallback(() => {
    setIntroReady(true);
  }, []);

  return (
    <>
      <IntroLoader onComplete={handleIntroComplete} />

      <Suspense
        fallback={
          <div className="min-h-screen bg-off-white flex items-center justify-center font-body text-text-secondary">
            Loading SA Services...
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
            <Route path="/tools" element={<ToolsHubPage />} />
            <Route path="/eligibility" element={<EligibilityCheckerPage />} />
            <Route path="/compare" element={<CompareLendersPage />} />
            <Route path="/finder" element={<ProductFinderPage />} />
            <Route path="/documents" element={<DocumentChecklistPage />} />
            <Route path="/apply" element={<ApplyPage />} />
            <Route path="/track" element={<TrackApplicationPage />} />
            <Route path="/knowledge" element={<KnowledgeCentrePage />} />
            <Route path="/knowledge/:slug" element={<KnowledgeCentrePage />} />
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route
              path="*"
              element={
                <HomePage onOpenAssistant={() => setAssistantOpen(true)} introReady={introReady} />
              }
            />
          </Routes>
        </div>
      </Suspense>

      {!isAdminRoute && (
        <FinancialAssistant open={assistantOpen} onOpenChange={setAssistantOpen} />
      )}
    </>
  );
}

export default App;
