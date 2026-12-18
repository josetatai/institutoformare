'use client';
import { useEffect, useState } from 'react';

const KEY = 'bf_pwa_dispensado'; // só a data em que o aviso foi dispensado; nada sensível
const DAYS = 30;

const isStandalone = () => {
  try { return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true; } catch { return false; }
};
const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isSafari = () => /Safari/.test(navigator.userAgent) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA|Instagram|FBAN|FBAV/.test(navigator.userAgent);
const dismissedRecently = () => {
  try { const t = Number(localStorage.getItem(KEY)); return !!t && Date.now() - t < DAYS * 864e5; } catch { return false; }
};
const remember = () => { try { localStorage.setItem(KEY, String(Date.now())); } catch { /* sem armazenamento: só mostra de novo na próxima visita */ } };
const report = (tipo) => { fetch('/api/pwa', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tipo }), keepalive: true }).catch(() => {}); };

const ShareIcon = () => (
  <svg className="pwa-ico" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 15V3" /><path d="m7.5 7.5 4.5-4.5 4.5 4.5" /><path d="M7 10H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-1" />
  </svg>
);
const PlusIcon = () => (
  <svg className="pwa-ico" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3.5" y="3.5" width="17" height="17" rx="3.5" /><path d="M12 8v8M8 12h8" />
  </svg>
);

/** Convite discreto no topo da estante. Não aparece se o app já está instalado nem por 30 dias depois de dispensado. */
export default function InstallInvite() {
  const [mode, setMode] = useState(null); // null | 'android' | 'ios'
  const [safari, setSafari] = useState(true);

  useEffect(() => {
    try {
      if (isStandalone() || dismissedRecently()) return;
      if (isIOS()) { setSafari(isSafari()); setMode('ios'); return; }
      const ready = () => { if (window.__bfInstallEvent) setMode('android'); };
      const gone = () => setMode(null);
      ready();
      window.addEventListener('bf-install-ready', ready);
      window.addEventListener('bf-installed', gone);
      return () => { window.removeEventListener('bf-install-ready', ready); window.removeEventListener('bf-installed', gone); };
    } catch { /* sem convite, o resto da biblioteca segue igual */ }
  }, []);

  if (!mode) return null;

  const dismiss = () => { remember(); report('dispensou'); setMode(null); };
  const install = async () => {
    const ev = window.__bfInstallEvent;
    if (!ev) return;
    try {
      ev.prompt();
      const { outcome } = await ev.userChoice;
      window.__bfInstallEvent = null;
      if (outcome === 'accepted') { window.__bfInstallLogged = true; report('instalou'); }
      else { remember(); report('recusou'); }
    } catch { /* prompt já usado */ }
    setMode(null);
  };

  return (
    <aside className="pwa-invite" role="region" aria-label="Instalar a Biblioteca no celular">
      <div className="wrap pwa-in">
        <div className="pwa-txt">
          <b>Deixe a Biblioteca na tela do seu celular</b>
          {mode === 'android' && <span>Abra direto do ícone, sem digitar o endereço nem a senha.</span>}
          {mode === 'ios' && (
            <>
              <span>No iPhone ou iPad é rápido, mas precisa ser pelo <b>Safari</b>{!safari ? ': abra este endereço no Safari e siga os passos' : ''}.</span>
              <ol className="pwa-steps">
                <li><ShareIcon /><span>Toque no botão <b>Compartilhar</b> (o quadrado com a seta para cima).</span></li>
                <li><PlusIcon /><span>Role e toque em <b>Adicionar à Tela de Início</b>.</span></li>
                <li><b className="pwa-ok">OK</b><span>Confirme em <b>Adicionar</b>. O ícone aparece com os seus apps.</span></li>
              </ol>
            </>
          )}
        </div>
        <div className="pwa-act">
          {mode === 'android' && <button type="button" className="btn buy" onClick={install}>Instalar</button>}
          <button type="button" className="pwa-x" onClick={dismiss}>{mode === 'ios' ? 'Entendi' : 'Agora não'}</button>
        </div>
      </div>
    </aside>
  );
}
