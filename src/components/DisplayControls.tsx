import { useRef } from 'react';
import { Sun, Moon, Monitor, X, Languages, Check } from 'lucide-react';
import { defaults, setPreferences, usePreferences } from '../hooks/preferences';
import { useCopy } from '../hooks/useCopy';

export function DisplayControls() {
  const p = usePreferences();
  const t = useCopy();
  const dialog = useRef<HTMLDialogElement>(null);
  const themeLabel = t(p.isDark ? 'Use light mode' : 'Use dark mode');
  return (
    <div className="sa-controls">
      <button type="button" className="sa-icon" title={themeLabel} aria-label={themeLabel}
        onClick={() => setPreferences({theme:p.isDark ? 'light' : 'dark'})}>
        {p.isDark ? <Sun/> : <Moon/>}
      </button>
      <button type="button" className="sa-icon" title={t('Language and display')} aria-label={t('Language and display')}
        aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
        <Languages/>
      </button>
      <dialog ref={dialog} className="sa-settings" aria-labelledby="sa-settings-title"
        onClick={e => { if (e.target === dialog.current) dialog.current.close(); }}>
        <div>
          <div className="flex items-center justify-between gap-2">
            <h2 id="sa-settings-title">{t('Language and display')}</h2>
            <button className="sa-icon" aria-label={t('Close')} onClick={() => dialog.current?.close()}><X/></button>
          </div>
          <fieldset>
            <legend>{t('Language')}</legend>
            <div className="sa-choice">
              {([['en','English'],['hi','हिन्दी'],['mr','मराठी']] as const).map(([language, name]) =>
                <button key={language} lang={language} aria-pressed={p.language === language} onClick={() => setPreferences({language})}>{name}</button>)}
            </div>
          </fieldset>
          <fieldset>
            <legend>{t('Appearance')}</legend>
            <div className="sa-choice">
              {([['light','Light',Sun],['dark','Dark',Moon],['system','System',Monitor]] as const).map(([theme, name, Icon]) =>
                <button key={theme} aria-pressed={p.theme === theme} onClick={() => setPreferences({theme})}><Icon size={16}/>{t(name)}</button>)}
            </div>
          </fieldset>
          {([['larger','Larger text'],['contrast','High contrast'],['reduce','Reduce motion']] as const).map(([id,name]) =>
            <button key={id} type="button" role="switch" className="sa-switch" aria-checked={id === 'reduce' ? p.reduceMotion : p[id]}
              disabled={id === 'reduce' && matchMedia('(prefers-reduced-motion: reduce)').matches}
              onClick={() => setPreferences({[id]:!p[id]})}>
              {t(name)}<span/>
            </button>)}
          <div className="mt-5 flex items-center justify-between gap-2">
            <button className="underline" onClick={() => setPreferences(defaults)}>{t('Reset')}</button>
            <button className="sa-done" onClick={() => dialog.current?.close()}><Check size={16}/>{t('Done')}</button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
