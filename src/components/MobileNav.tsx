import { Calculator, House, LayoutGrid, MessagesSquare, Search } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { openAssistant } from '../utils/assistant';
import { useCopy } from '../hooks/useCopy';

export function MobileNav({ onChat }: { onChat: () => void }) {
  const t = useCopy();
  const {pathname, hash} = useLocation();
  return (
    <nav aria-label={t('Quick access')} className="sa-mobile">
      <Link to="/" aria-current={pathname === '/' && !hash ? 'page' : undefined}
        onClick={() => window.scrollTo({top:0})}><House/>{t('Home')}</Link>
      <Link to="/#services" aria-current={hash === '#services' || pathname.startsWith('/services/') ? 'location' : undefined}
        onClick={() => document.getElementById('services')?.scrollIntoView()}><LayoutGrid/>{t('Services')}</Link>
      <Link to="/tools" aria-current={['/tools','/plan','/compare','/documents'].includes(pathname) ? 'page' : undefined}><Calculator/>{t('Tools')}</Link>
      <button aria-label={t('Track My Enquiry')} onClick={() => openAssistant('track')}><Search/>{t('Track')}</button>
      <button aria-label={t('Open SA Financial Assistant')} onClick={onChat}><MessagesSquare/>{t('Chat')}</button>
    </nav>
  );
}
