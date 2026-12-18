'use client';
import { useActionState, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

export function ActionForm({ action, children, className, submit = 'Salvar', confirmText }) {
  const [state, act, pending] = useActionState(action, null);
  return (
    <form action={act} className={className} onSubmit={(e) => { if (confirmText && !window.confirm(confirmText)) e.preventDefault(); }}>
      {state?.error && <div className="err" role="alert">{state.error}</div>}
      {state?.ok && <div className="okmsg" role="status" style={{ whiteSpace: 'pre-line' }}>{state.ok}</div>}
      {children}
      <button className="btn buy" type="submit" disabled={pending}>{pending ? 'Salvando…' : submit}</button>
    </form>
  );
}

async function postForm(url, data) {
  const fd = new FormData();
  Object.entries(data).forEach(([k, v]) => fd.append(k, v));
  const r = await fetch(url, { method: 'POST', body: fd });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `erro ${r.status}`);
  return j;
}

export function CoverUpload({ titleId, cover }) {
  const [src, setSrc] = useState(cover);
  const [msg, setMsg] = useState('');
  const router = useRouter();
  const onChange = async (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    setMsg('Enviando…');
    try { const j = await postForm('/api/admin/capa', { titleId, file }); setSrc(j.cover); setMsg('Capa trocada.'); router.refresh(); }
    catch (err) { setMsg(err.message); }
    e.target.value = '';
  };
  return (
    <div className="adm-cover">
      <div className="adm-cover-img">{src ? <img src={src} alt="Capa atual" /> : <span>Sem capa</span>}</div>
      <label className="btn sec" style={{ cursor: 'pointer' }}>
        Trocar capa
        <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={onChange} />
      </label>
      <p className="adm-help">JPG, PNG ou WebP, até 5 MB. Proporção de livro em pé (ex.: 600 × 850).</p>
      {msg && <p className="adm-help" role="status">{msg}</p>}
    </div>
  );
}

/**
 * Texto de uma página do PDF, já em linhas, mais um palpite do título da seção
 * (a linha de letra bem maior que as outras). Usado pelo assistente "Pergunte à Biblioteca".
 */
async function textoDaPagina(page) {
  const tc = await page.getTextContent();
  const linhas = new Map();
  for (const it of tc.items || []) {
    if (typeof it.str !== 'string' || !it.str.trim()) continue;
    const y = Math.round(it.transform?.[5] ?? 0);
    const altura = Math.abs(it.transform?.[3] ?? 0) || it.height || 0;
    const chave = Math.round(y / 3); // itens da mesma linha variam alguns pontos
    const l = linhas.get(chave) || { y, altura: 0, partes: [] };
    l.partes.push(it.str);
    l.altura = Math.max(l.altura, altura);
    linhas.set(chave, l);
  }
  const ordenadas = [...linhas.values()]
    .sort((a, b) => b.y - a.y)
    .map((l) => ({ t: l.partes.join(' ').replace(/\s+/g, ' ').trim(), altura: l.altura }))
    .filter((l) => l.t);
  const alturas = ordenadas.map((l) => l.altura).filter(Boolean).sort((a, b) => a - b);
  const mediana = alturas.length ? alturas[Math.floor(alturas.length / 2)] : 0;
  const titulo = ordenadas.find((l) => mediana && l.altura > mediana * 1.35 && l.t.length >= 3 && l.t.length <= 90);
  return { texto: ordenadas.map((l) => l.t).join('\n'), secao: titulo?.t || '' };
}

/** Manda o texto em lotes para o índice do assistente. Devolve quantas páginas tinham texto. */
async function enviarTexto(titleId, paginas, total, aviso) {
  let comTexto = 0;
  for (let i = 0; i < paginas.length; i += 20) {
    const lote = paginas.slice(i, i + 20).filter((p) => p.texto.trim());
    comTexto += lote.length;
    const ultimo = i + 20 >= paginas.length;
    if (!lote.length && !ultimo) continue;
    aviso?.(`Guardando o texto para o assistente… ${Math.min(i + 20, paginas.length)} de ${paginas.length}`);
    const r = await fetch('/api/admin/indexar', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ titleId, paginas: lote, total: ultimo ? total : undefined }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'falha ao guardar o texto');
  }
  return comTexto;
}

/** Lê só o texto de um PDF e indexa, sem mexer no flipbook (para livros já publicados). */
export function TextoUpload({ titleId, indexadas }) {
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const onChange = async (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    setBusy(true);
    try {
      setMsg('Lendo o PDF…');
      const pdfjs = await import('pdfjs-dist');
      pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
      const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
      const total = doc.numPages;
      const paginas = [];
      for (let i = 1; i <= total; i++) {
        setMsg(`Lendo o texto da página ${i} de ${total}…`);
        const page = await doc.getPage(i);
        const { texto, secao } = await textoDaPagina(page);
        paginas.push({ pagina: i, texto, secao });
        page.cleanup();
      }
      const comTexto = await enviarTexto(titleId, paginas, total, setMsg);
      setMsg(comTexto
        ? `Pronto: ${comTexto} de ${total} páginas com texto no índice do assistente.${comTexto < total ? ' As demais são imagem e ficaram de fora.' : ''}`
        : 'Nenhuma página tinha texto: este PDF parece ser só imagem. O assistente não consegue indexar livro digitalizado.');
      router.refresh();
    } catch (err) {
      setMsg(`Não foi possível indexar: ${err.message}`);
    } finally { setBusy(false); e.target.value = ''; }
  };
  return (
    <div>
      <p className="adm-help" style={{ margin: '0 0 8px' }}>
        {indexadas ? `${indexadas} página(s) no índice do assistente.` : 'Nenhuma página indexada: o assistente ainda não enxerga este livro.'}
      </p>
      <label className={`btn sec ${busy ? 'disabled' : ''}`} style={{ cursor: busy ? 'default' : 'pointer' }}>
        {indexadas ? 'Reindexar o texto (enviar PDF)' : 'Indexar o texto (enviar PDF)'}
        <input type="file" accept="application/pdf" hidden disabled={busy} onChange={onChange} />
      </label>
      <p className="adm-help">Lê só o texto do PDF, sem refazer o flipbook. Use nos livros que já estão publicados. Quando você envia um PDF novo acima, a indexação já acontece junto.</p>
      {msg && <p className="adm-help" role="status">{msg}</p>}
    </div>
  );
}

/** Converte o PDF em páginas WebP no navegador e envia uma a uma. */
export function PdfUpload({ titleId, pageCount, hasCover }) {
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [pct, setPct] = useState(0);
  const router = useRouter();
  const onChange = async (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    if (pageCount && !window.confirm(`Este título já tem ${pageCount} páginas. Substituir pelo novo PDF?`)) { e.target.value = ''; return; }
    setBusy(true); setPct(0);
    try {
      setMsg('Lendo o PDF…');
      const pdfjs = await import('pdfjs-dist');
      pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
      const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
      const total = doc.numPages;
      const textos = [];
      for (let i = 1; i <= total; i++) {
        setMsg(`Convertendo e enviando página ${i} de ${total}…`);
        const page = await doc.getPage(i);
        // o texto da página vai para o índice do assistente, com o mesmo número de página
        try { const { texto, secao } = await textoDaPagina(page); textos.push({ pagina: i, texto, secao }); } catch { /* página sem texto */ }
        const vp1 = page.getViewport({ scale: 1 });
        const vp = page.getViewport({ scale: 1240 / vp1.width });
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(vp.width); canvas.height = Math.round(vp.height);
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
        const blob = await new Promise((res) => canvas.toBlob(res, 'image/webp', 0.82));
        let tries = 0;
        for (;;) {
          try { await postForm('/api/admin/pagina', { titleId, n: i, file: new File([blob], `${i}.webp`, { type: 'image/webp' }) }); break; }
          catch (err) { if (++tries >= 3) throw err; await new Promise((r) => setTimeout(r, 1500)); }
        }
        page.cleanup();
        setPct(Math.round((i / total) * 100));
      }
      setMsg('Finalizando…');
      const r = await fetch('/api/admin/finalizar-pdf', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ titleId, pages: total, coverFromFirst: !hasCover }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      const CH = 3 * 1024 * 1024, parts = Math.ceil(file.size / CH);
      try {
        for (let k = 0; k < parts; k++) {
          setMsg(`Guardando o PDF original para download… ${k + 1} de ${parts}`);
          let tries = 0;
          for (;;) {
            try { await postForm('/api/admin/pdf-original', { titleId, i: k, n: parts, file: new File([file.slice(k * CH, (k + 1) * CH)], 'parte.bin') }); break; }
            catch (err) { if (++tries >= 3) throw err; await new Promise((r) => setTimeout(r, 1500)); }
          }
        }
        setMsg(`Pronto: ${j.pages} páginas no flipbook e PDF para download guardado.`);
      } catch (err) {
        setMsg(`Flipbook publicado (${j.pages} páginas), mas o PDF para download não foi guardado: ${err.message}. Envie o PDF de novo.`);
      }
      try {
        const comTexto = await enviarTexto(titleId, textos, total, setMsg);
        setMsg((m) => `${m} Texto para o assistente: ${comTexto} de ${total} páginas${comTexto < total ? ' (as demais são imagem)' : ''}.`);
      } catch (err) {
        setMsg((m) => `${m} O texto para o assistente não foi guardado: ${err.message}.`);
      }
      router.refresh();
    } catch (err) {
      setMsg(`Não foi possível concluir: ${err.message}`);
    } finally { setBusy(false); e.target.value = ''; }
  };
  return (
    <div>
      <label className={`btn sec ${busy ? 'disabled' : ''}`} style={{ cursor: busy ? 'default' : 'pointer' }}>
        {pageCount ? 'Substituir PDF do livro' : 'Enviar PDF do livro'}
        <input type="file" accept="application/pdf" hidden disabled={busy} onChange={onChange} />
      </label>
      <p className="adm-help">O PDF vira o flipbook aqui no seu navegador e o original fica guardado em pasta privada, para o leitor baixar com marca d'água. Mantenha a aba aberta até terminar.</p>
      {busy && <div className="prog" style={{ maxWidth: 360, marginTop: 8 }}><i style={{ width: pct + '%' }} /></div>}
      {msg && <p className="adm-help" role="status">{msg}</p>}
    </div>
  );
}

export function AttachmentUpload({ titleId }) {
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const formRef = useRef(null);
  const router = useRouter();
  const onSubmit = async (e) => {
    e.preventDefault();
    const f = new FormData(formRef.current);
    if (!f.get('file')?.size) { setMsg('Escolha um arquivo.'); return; }
    setBusy(true); setMsg('Enviando…');
    try {
      await postForm('/api/admin/anexo', { titleId, name: f.get('name'), releaseDays: f.get('releaseDays'), file: f.get('file') });
      setMsg('Anexo adicionado.'); formRef.current.reset(); router.refresh();
    } catch (err) { setMsg(err.message); } finally { setBusy(false); }
  };
  return (
    <form ref={formRef} onSubmit={onSubmit} className="adm-grid3">
      <div className="fld"><label htmlFor="an-name">Nome que o leitor vê</label><input id="an-name" name="name" placeholder="Ex.: Modelo de DFD editável" /></div>
      <div className="fld"><label htmlFor="an-days">Libera em (dias após a compra)</label><input id="an-days" name="releaseDays" type="number" min="0" defaultValue="0" /></div>
      <div className="fld"><label htmlFor="an-file">Arquivo (Word, Excel, PDF…)</label><input id="an-file" name="file" type="file" /></div>
      <div><button className="btn buy" type="submit" disabled={busy}>{busy ? 'Enviando…' : 'Adicionar anexo'}</button>{msg && <span className="adm-help" style={{ marginLeft: 12 }}>{msg}</span>}</div>
    </form>
  );
}

/** Busca clientes por nome/e-mail e deixa escolher um, pra recado dirigido a um cliente específico. */
export function ClienteBusca({ onSelect, selected }) {
  const [term, setTerm] = useState('');
  const [items, setItems] = useState([]);
  const [busy, setBusy] = useState(false);

  const onChange = (e) => {
    const v = e.target.value;
    setTerm(v);
    clearTimeout(onChange._t);
    if (v.trim().length < 2) { setItems([]); return; }
    onChange._t = setTimeout(async () => {
      setBusy(true);
      try {
        const r = await fetch(`/api/admin/clientes-busca?q=${encodeURIComponent(v.trim())}`);
        const j = await r.json();
        setItems(j.items || []);
      } catch { setItems([]); } finally { setBusy(false); }
    }, 300);
  };

  if (selected) {
    return (
      <div className="fld">
        <label>Cliente destinatário</label>
        <div className="adm-inline">
          <span><b>{selected.name || selected.email}</b>{selected.name ? ` · ${selected.email}` : ''}</span>
          <button type="button" className="btn sec" onClick={() => onSelect(null)}>Trocar</button>
        </div>
      </div>
    );
  }
  return (
    <div className="fld">
      <label htmlFor="cliente-busca">Buscar cliente (nome ou e-mail)</label>
      <input id="cliente-busca" value={term} onChange={onChange} placeholder="Digite pelo menos 2 letras…" autoComplete="off" />
      {busy && <p className="adm-help">Buscando…</p>}
      {!busy && items.length > 0 && (
        <div className="adm-box" style={{ padding: 8, marginTop: 6 }}>
          {items.map((it) => (
            <div key={it.id} className="adm-inline" style={{ padding: '6px 4px', cursor: 'pointer' }}
              onClick={() => { onSelect(it); setItems([]); setTerm(''); }}>
              <b>{it.name || it.email}</b>{it.name ? <span className="adm-help"> · {it.email}</span> : null}
            </div>
          ))}
        </div>
      )}
      {!busy && term.trim().length >= 2 && items.length === 0 && <p className="adm-help">Nenhum cliente encontrado.</p>}
    </div>
  );
}

/** Formulário de novo recado: alvo (todos/cliente), texto e/ou imagem. */
export function RecadoForm({ action }) {
  const [state, act, pending] = useActionState(action, null);
  const [targetType, setTargetType] = useState('todos');
  const [cliente, setCliente] = useState(null);
  const [imageFile, setImageFile] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [msg, setMsg] = useState('');

  const onImage = async (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    setMsg('Enviando imagem…');
    try { const j = await postForm('/api/admin/recado-imagem', { file }); setImageFile(j.file); setImageUrl(j.url); setMsg('Imagem enviada.'); }
    catch (err) { setMsg(err.message); }
  };

  return (
    <form action={act}>
      {state?.error && <div className="err" role="alert">{state.error}</div>}
      <div className="fld">
        <label>Para quem</label>
        <div className="adm-inline">
          <label><input type="radio" name="target_type" value="todos" checked={targetType === 'todos'} onChange={() => setTargetType('todos')} /> Todos os clientes</label>
          <label><input type="radio" name="target_type" value="cliente" checked={targetType === 'cliente'} onChange={() => setTargetType('cliente')} /> Cliente específico</label>
        </div>
      </div>
      {targetType === 'cliente' && (
        <>
          <ClienteBusca selected={cliente} onSelect={setCliente} />
          <input type="hidden" name="target_user_id" value={cliente?.id || ''} />
        </>
      )}
      <div className="fld"><label htmlFor="rc-body">Texto (opcional se enviar imagem)</label><textarea id="rc-body" name="body" rows={4} placeholder="Ex.: Sua assinatura vence em 5 dias…" /></div>
      <div className="fld">
        <label>Imagem (opcional se escrever texto) — horizontal ou vertical, JPG/PNG/WebP até 5 MB</label>
        {imageUrl && <div style={{ margin: '8px 0' }}><img src={imageUrl} alt="Prévia" style={{ maxWidth: 240, maxHeight: 240, borderRadius: 8 }} /></div>}
        <label className="btn sec" style={{ cursor: 'pointer', display: 'inline-block' }}>
          {imageUrl ? 'Trocar imagem' : 'Escolher imagem'}
          <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={onImage} />
        </label>
        <input type="hidden" name="image_file" value={imageFile} />
        {msg && <p className="adm-help" role="status">{msg}</p>}
      </div>
      <button className="btn buy" type="submit" disabled={pending}>{pending ? 'Salvando…' : 'Publicar recado'}</button>
    </form>
  );
}

export function CopyButton({ text, label = 'Copiar dados' }) {
  const [done, setDone] = useState(false);
  const mark = () => { setDone(true); setTimeout(() => setDone(false), 2500); };
  const onClick = async () => {
    try { await navigator.clipboard.writeText(text); mark(); }
    catch {
      const t = document.createElement('textarea');
      t.value = text; document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); mark(); } catch { /* sem permissão */ }
      t.remove();
    }
  };
  return <button type="button" className="btn sec" onClick={onClick} style={{ margin: '8px 0' }}>{done ? 'Copiado! Agora cole aqui no chat' : label}</button>;
}
