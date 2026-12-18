'use client';
import { useEffect } from 'react';

/** Registra o service worker e guarda o evento de instalação do Chrome/Android para o convite usar. Falhas passam em silêncio. */
export default function PwaBoot() {
  useEffect(() => {
    try {
      if ('serviceWorker' in navigator) {
        const reg = () => navigator.serviceWorker.register('/service-worker.js').catch(() => {});
        if (document.readyState === 'complete') reg(); else window.addEventListener('load', reg, { once: true });
      }
      const onPrompt = (e) => {
        e.preventDefault(); // sem o banner padrão do navegador: o convite é o da estante
        window.__bfInstallEvent = e;
        window.dispatchEvent(new Event('bf-install-ready'));
      };
      const onInstalled = () => {
        window.__bfInstallEvent = null;
        if (!window.__bfInstallLogged) {
          window.__bfInstallLogged = true;
          fetch('/api/pwa', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tipo: 'instalou' }), keepalive: true }).catch(() => {});
        }
        window.dispatchEvent(new Event('bf-installed'));
      };
      window.addEventListener('beforeinstallprompt', onPrompt);
      window.addEventListener('appinstalled', onInstalled);
      return () => { window.removeEventListener('beforeinstallprompt', onPrompt); window.removeEventListener('appinstalled', onInstalled); };
    } catch { /* o app funciona sem isso */ }
  }, []);
  return null;
}
