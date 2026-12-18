'use client';
import { useState } from 'react';

const MAX = 500;
const RE_CIT = /\(([^()]{2,140}?),\s*p[aá]g\.?\s*(\d{1,4})\)/gi;

/** Destaca as citações no meio do texto. São só informação: não abrem o leitor. */
function Linha({ texto }) {
  const partes = [];
  let fim = 0;
  for (const m of texto.matchAll(RE_CIT)) {
    if (m.index > fim) partes.push(texto.slice(fim, m.index));
    partes.push(<span className="cit" key={m.index}>{m[0]}</span>);
    fim = m.index + m[0].length;
  }
  if (fim < texto.length) partes.push(texto.slice(fim));
  return <p>{partes.length ? partes : texto}</p>;
}

export default function Pergunte({ restantes: inicial, limite }) {
  const [texto, setTexto] = useState('');
  const [restantes, setRestantes] = useState(inicial);
  const [carregando, setCarregando] = useState(false);
  const [r, setR] = useState(null);
  const [voto, setVoto] = useState(null);

  const enviar = async (e) => {
    e.preventDefault();
    const p = texto.trim();
    if (p.length < 5 || carregando) return;
    setCarregando(true); setR(null); setVoto(null);
    try {
      const res = await fetch('/api/pergunte', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pergunta: p }),
      });
      const j = await res.json().catch(() => ({ tipo: 'erro', mensagem: 'O assistente está indisponível agora, tente em alguns minutos.' }));
      setR(j);
      if (typeof j.restantes === 'number') setRestantes(j.restantes);
    } catch {
      setR({ tipo: 'erro', mensagem: 'O assistente está indisponível agora, tente em alguns minutos.' });
    } finally { setCarregando(false); }
  };

  const avaliar = async (valor) => {
    if (!r?.id || voto) return;
    setVoto(valor);
    fetch('/api/pergunte', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: r.id, feedback: valor }) }).catch(() => {});
  };

  const semPerguntas = restantes <= 0;

  return (
    <>
      <form className="box" onSubmit={enviar}>
        <div className="fld">
          <label htmlFor="pergunta">Sua pergunta</label>
          <textarea id="pergunta" value={texto} maxLength={MAX} rows={3} disabled={carregando || semPerguntas}
            placeholder="Ex.: o que fazer quando a verba do desligamento é controversa?"
            onChange={(e) => setTexto(e.target.value)} />
        </div>
        <div className="pq-linha">
          <button className="btn buy" type="submit" disabled={carregando || semPerguntas || texto.trim().length < 5}>
            {carregando ? 'Procurando nos seus livros…' : 'Perguntar'}
          </button>
          <span className="adm-help" style={{ margin: 0 }}>
            {semPerguntas
              ? `Você já usou as ${limite} perguntas de hoje. Amanhã elas voltam.`
              : `Você tem ${restantes} ${restantes === 1 ? 'pergunta' : 'perguntas'} hoje.`}
          </span>
        </div>
      </form>

      {carregando && <p className="adm-help">Lendo os seus livros. Isso leva alguns segundos.</p>}

      {r?.tipo === 'resposta' && (
        <div className="box pq-resp">
          {String(r.resposta).split('\n').filter((l) => l.trim()).map((l, i) => <Linha key={i} texto={l} />)}
          {!!r.fontes?.length && (
            <details className="pq-fontes">
              <summary>Onde isso está nos seus livros ({r.fontes.length})</summary>
              <ul className="adm-list">
                {r.fontes.map((f, i) => (
                  <li key={i}>{f.livro} — pág. {f.pagina}{f.secao ? ` · ${f.secao}` : ''}</li>
                ))}
              </ul>
            </details>
          )}
          <div className="pq-linha" style={{ marginTop: 14 }}>
            <span className="adm-help" style={{ margin: 0 }}>Esta resposta ajudou?</span>
            <button type="button" className={`btn sec ${voto === 'util' ? 'on' : ''}`} onClick={() => avaliar('util')} disabled={!!voto}>Sim</button>
            <button type="button" className={`btn sec ${voto === 'naoutil' ? 'on' : ''}`} onClick={() => avaliar('naoutil')} disabled={!!voto}>Não</button>
            {voto && <span className="adm-help" style={{ margin: 0 }}>Obrigado.</span>}
          </div>
          <p className="adm-help">A resposta vem dos seus livros e não substitui a orientação da assessoria jurídica do seu órgão.</p>
        </div>
      )}

      {r?.tipo === 'sem_resultado' && (
        <div className="box">
          <p style={{ marginTop: 0 }}>{r.mensagem}</p>
          {!!r.sugestoes?.length && (
            <>
              <p className="adm-help">Esse assunto aparece em livro que você ainda não tem na sua biblioteca:</p>
              <ul className="adm-list">
                {r.sugestoes.map((s, i) => (
                  <li key={i}>
                    <b>{s.titulo}</b>{s.secao ? ` — ${s.secao}` : ''} (pág. {s.pagina}){' '}
                    {s.checkoutUrl
                      ? <a className="lk" href={s.checkoutUrl} target="_blank" rel="noopener noreferrer">Adquirir</a>
                      : <a className="lk" href="/">ver na biblioteca</a>}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}

      {['erro', 'invalida', 'limite', 'preparacao', 'invalida_pergunta'].includes(r?.tipo) && (
        <div className="box"><p style={{ margin: 0 }}>{r.mensagem}</p></div>
      )}
    </>
  );
}
