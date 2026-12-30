import { openAssistant } from '../utils/assistant';
import { useCopy } from '../hooks/useCopy';
import { DisplayControls } from './DisplayControls';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, Menu, Search, X } from 'lucide-react';
import { SERVICES } from '../data/consultancy';
import { BrandMark } from './BrandMark';

const FINANCIAL_TOOL_LINKS = [
  { to: '/tools', label: 'Calculator Hub (13 Tools)' },
  { to: '/plan', label: 'Money planner' },
  { to: '/eligibility', label: 'Loan Eligibility Checker' },
  { to: '/compare', label: 'Bank Loan Comparison' },
  { to: '/finder', label: 'Smart Product Finder' },
  { to: '/documents', label: 'Document Checklist' },
  { to: '/apply', label: 'Apply / Enquire Online' },
  { to: '/knowledge', label: 'Knowledge Centre' },
];

type DropdownKey = 'services' | 'tools' | null;

export function Navbar() {
  const t = useCopy();
  const [menuOpen, setMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<DropdownKey>(null);
  const [scrolled, setScrolled] = useState(false);
  const [mounted, setMounted] = useState(false);
  const navContainerRef = useRef<HTMLDivElement | null>(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const raf = requestAnimationFrame(() => setMounted(true));
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setOpenDropdown(null);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (navContainerRef.current && !navContainerRef.current.contains(event.target as Node)) {
        setOpenDropdown(null);
        setMenuOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenDropdown(null);
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  function navigateToSection(hashId: string) {
    setMenuOpen(false);
    setOpenDropdown(null);
    if (location.pathname === '/') {
      const target = document.getElementById(hashId);
      if (target) {
        target.scrollIntoView({ behavior: 'auto' });
        return;
      }
    }
    navigate(`/#${hashId}`);
  }

  return (
    <header
      ref={navContainerRef}
      className={`sticky top-3 md:top-4 z-40 transition-all duration-500 sa-ease ${
        mounted ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'
      }`}
    >
      <div className="flex justify-center">
        <nav
          aria-label={t("Primary Navigation")} data-primary
          className={`relative text-pure-white rounded-full px-4 md:px-7 py-1.5 md:py-2 flex items-center justify-between gap-3 lg:gap-4 w-full max-w-6xl border transition-all duration-300 sa-ease ${
            scrolled
              ? 'bg-charcoal/95 border-mint-primary/25 shadow-md'
              : 'bg-charcoal border-pure-white/10 shadow-sm'
          }`}
        >
          {/* Left Desktop Items: About Us | Services | Financial Tools */}
          <div className="hidden lg:flex flex-1 items-center gap-6">
            <button
              type="button"
              onClick={() => navigateToSection('about')}
              className="sa-nav-link font-body text-label-lg text-pure-white hover:text-mint-primary transition-colors duration-state-change cursor-pointer"
            >
              {t("About Us")}
            </button>

            <div className="relative">
              <button
                type="button"
                aria-expanded={openDropdown === 'services'}
                data-active={location.pathname.startsWith('/services') ? 'true' : 'false'}
                onClick={() =>
                  setOpenDropdown((prev) => (prev === 'services' ? null : 'services'))
                }
                className={`sa-nav-link inline-flex items-center gap-1 font-body text-label-lg transition-colors duration-state-change cursor-pointer ${
                  openDropdown === 'services' || location.pathname.startsWith('/services')
                    ? 'text-mint-primary'
                    : 'text-pure-white hover:text-mint-primary'
                }`}
              >
                <span>{t("Services")}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 sa-ease ${
                    openDropdown === 'services' ? 'rotate-180' : 'rotate-0'
                  }`}
                  aria-hidden="true"
                />
              </button>

              {openDropdown === 'services' && (
                <div className="sa-msg-enter absolute left-0 top-full mt-4 w-72 bg-pure-white text-text-primary rounded-xl border border-border-subtle shadow-lg p-2 z-50">
                  <button
                    type="button"
                    onClick={() => navigateToSection('services')}
                    className="w-full text-left px-3 py-2 rounded-lg font-body font-medium text-label-md text-mint-deep hover:bg-mint-light transition-colors duration-state-change cursor-pointer"
                  >
                    {t("All 8 Financial Services →")}
                  </button>
                  <div className="my-1 border-t border-border-subtle" />
                  <div className="max-h-72 overflow-y-auto space-y-0.5">
                    {SERVICES.map((service) => (
                      <Link
                        key={service.id}
                        to={`/services/${service.slug}`}
                        className="flex items-center justify-between px-3 py-2 rounded-lg font-body text-body-sm text-text-primary hover:bg-off-white hover:text-mint-deep transition-colors duration-state-change"
                      >
                        <span>{t(service.label)}</span>
                        <span className="font-body text-label-md text-text-secondary tabular-nums">
                          {service.number}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                aria-expanded={openDropdown === 'tools'}
                data-active={
                  ['/tools', '/plan', '/eligibility', '/compare', '/finder', '/documents'].includes(
                    location.pathname,
                  )
                    ? 'true'
                    : 'false'
                }
                onClick={() => setOpenDropdown((prev) => (prev === 'tools' ? null : 'tools'))}
                className={`sa-nav-link inline-flex items-center gap-1 font-body text-label-lg transition-colors duration-state-change cursor-pointer ${
                  openDropdown === 'tools' ||
                  ['/tools', '/plan', '/eligibility', '/compare', '/finder', '/documents'].includes(
                    location.pathname,
                  )
                    ? 'text-mint-primary'
                    : 'text-pure-white hover:text-mint-primary'
                }`}
              >
                <span>{t("Financial Tools")}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 sa-ease ${
                    openDropdown === 'tools' ? 'rotate-180' : 'rotate-0'
                  }`}
                  aria-hidden="true"
                />
              </button>

              {openDropdown === 'tools' && (
                <div className="sa-msg-enter absolute right-0 top-full mt-4 w-64 bg-pure-white text-text-primary rounded-xl border border-border-subtle shadow-lg p-2 z-50 space-y-0.5">
                  {FINANCIAL_TOOL_LINKS.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      className={`block px-3 py-2 rounded-lg font-body text-body-sm transition-colors duration-state-change ${
                        location.pathname === item.to
                          ? 'bg-mint-light text-mint-deep font-medium'
                          : 'text-text-primary hover:bg-off-white hover:text-mint-deep'
                      }`}
                    >
                      {t(item.label)}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Exact Horizontal Center Logo */}
          <Link to="/" aria-label="SA Services home" className="flex items-center px-1 md:px-3 shrink-0 hover:text-mint-primary transition-colors duration-state-change">
            <BrandMark layout="horizontal" size={36} />
          </Link>

          {/* Right Desktop Items: Contact, tracking and preferences */}
          <div className="flex lg:flex-1 justify-end items-center gap-4 ml-auto">
            <button
              type="button"
              onClick={() => navigateToSection('contact')}
              className="hidden lg:block sa-nav-link font-body text-label-lg text-pure-white hover:text-mint-primary transition-colors duration-state-change cursor-pointer"
            >
              {t("Contact Us")}
            </button>
            <button type="button" className="sa-track" onClick={() => {
              setOpenDropdown(null);
              openAssistant('track');
            }}>
              <Search size={16} aria-hidden />{t('Track My Enquiry')}
            </button>
            <DisplayControls />
          </div>

          {/* Mobile Menu Controls */}
          <div className="flex lg:hidden items-center gap-2.5">
            <button
              type="button"
              aria-expanded={menuOpen}
              aria-label={t("Toggle navigation menu")}
              onClick={() => setMenuOpen((prev) => !prev)}
              className="w-10 h-10 rounded-full bg-pure-white/10 text-pure-white inline-flex items-center justify-center transition-colors duration-state-change"
            >
              {menuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </nav>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {menuOpen && (
        <div className="sa-msg-enter lg:hidden mt-2 bg-charcoal text-pure-white rounded-2xl p-4 border border-pure-white/10 shadow-lg flex flex-col gap-2 max-w-5xl mx-auto max-h-[65dvh] overflow-y-auto">
          <Link to="/" className="font-body text-label-lg text-mint-primary py-1">
            {t("Home")}
          </Link>
          <button
            type="button"
            onClick={() => navigateToSection('about')}
            className="text-left font-body text-label-lg text-pure-white hover:text-mint-primary py-1"
          >
            {t("About Us")}
          </button>
          <button
            type="button"
            onClick={() => navigateToSection('services')}
            className="text-left font-body text-label-lg text-pure-white hover:text-mint-primary py-1"
          >
            {t("Services")}
          </button>
          <div className="border-t border-pure-white/10 my-1 pt-2 grid grid-cols-1 gap-1.5">
            {FINANCIAL_TOOL_LINKS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="font-body text-body-sm text-pure-white/90 hover:text-mint-primary py-1"
              >
                {t(item.label)}
              </Link>
            ))}
          </div>
          <button
            type="button"
            onClick={() => navigateToSection('contact')}
            className="text-left font-body text-label-lg text-mint-primary pt-1 border-t border-pure-white/10"
          >
            {t("Contact Us")}
          </button>
        </div>
      )}
    </header>
  );
}
