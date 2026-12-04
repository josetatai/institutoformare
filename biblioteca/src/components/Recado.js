'use client';
import { useEffect, useState } from 'react';

/** Busca o próximo recado não visto do cliente e mostra como pop-up (se tiver imagem) ou tarja no topo (só texto). */
export default function Recado() {
  const [recado, setRecado] = useState(null);

  useEffect(() => {
    let alive = true;
    fetch('/api/recado-ativo')
      .then((r) => (r.ok ? r.json() : { recado: null }))
      .then((j) => { if (alive) setRecado(j.recado); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  if (!recado) return null;

  const fechar = () => {
    setRecado(null);
    fetch('/api/recado-ativo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: recado.id }),
    }).catch(() => {});
  };

  if (recado.image_url) {
    return (
      <div className="recado-overlay" role="dialog" aria-modal="true" onClick={fechar}>
        <div className="recado-modal" onClick={(e) => e.stopPropagation()}>
          <button className="recado-close" onClick={fechar} aria-label="Fechar">×</button>
          <img className="recado-img" src={recado.image_url} alt="" />
          {recado.body && <p className="recado-text">{recado.body}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="recado-banner" role="alert">
      <span>{recado.body}</span>
      <button onClick={fechar} aria-label="Fechar">×</button>
    </div>
  );
}
