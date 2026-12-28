// Uso: node paginas.js <pasta-das-fotos> <url> [url...]
// Abre cada página no computador e no celular, sem enviar nada à Meta, e devolve JSON.
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');
const [pasta, ...urls] = process.argv.slice(2);
if (!pasta || !urls.length) { console.error('uso: node paginas.js <pasta> <url>...'); process.exit(1); }
fs.mkdirSync(pasta, { recursive: true });
const META = /(^|\.)(facebook\.(com|net)|google-analytics\.com|googletagmanager\.com|doubleclick\.net|tiktok\.com|clarity\.ms)$/;

async function abrir(browser, url, modo) {
  const br = { locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' };
  const ctx = await browser.newContext(modo === 'celular' ? { ...devices['iPhone 13'], ...br, deviceScaleFactor: 1 } : { viewport: { width: 1366, height: 850 }, ...br });
  const page = await ctx.newPage();
  const r = { modo, erros_js: [], arquivos_com_erro: [] }, rastreio = new Set(), falhos = new Set();
  await page.route('**/*', (rota) => {
    const h = new URL(rota.request().url()).hostname;
    if (META.test(h)) { rastreio.add(h); return rota.abort(); } // não suja os dados do pixel
    return rota.continue();
  });
  page.on('pageerror', (e) => r.erros_js.push(e.message.slice(0, 160)));
  page.on('response', (x) => { if (x.status() >= 400) r.arquivos_com_erro.push(`${x.status()} ${x.url().slice(0, 160)}`); });
  page.on('requestfailed', (q) => { const h = new URL(q.url()).hostname; if (!META.test(h) && !/ERR_ABORTED/.test(q.failure()?.errorText || '')) falhos.add(h); });
  try {
    const resp = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    r.status = resp?.status(); await page.waitForLoadState('load', { timeout: 12000 }).catch(() => {});
    await page.waitForTimeout(2500);
    r.url_final = page.url(); r.titulo = await page.title();
    // rola a página para carregar as imagens preguiçosas
    await page.evaluate(async () => { for (let y = 0; y < Math.min(document.body.scrollHeight, 30000); y += 700) { scrollTo(0, y); await new Promise((k) => setTimeout(k, 60)); } scrollTo(0, 0); });
    await page.waitForTimeout(600);
    Object.assign(r, await page.evaluate(() => {
      const txt = document.body.innerText, html = document.documentElement.outerHTML;
      const fila = (window.fbq?.queue || []).map((a) => [...a].slice(0, 3).map((x) => (typeof x === 'object' ? JSON.stringify(x) : String(x))).join(' '));
      const links = [...document.querySelectorAll('a[href]')].map((a) => ({ texto: a.innerText.trim().replace(/\s+/g, ' ').slice(0, 60), href: a.href }));
      const conta = {}; for (const l of links.filter((l) => /pay\.kiwify\.com\.br/.test(l.href))) { const k = l.href.split('#')[0]; (conta[k] ||= { vezes: 0, textos: [] }).vezes++; if (l.texto && !conta[k].textos.includes(l.texto)) conta[k].textos.push(l.texto); }
      return {
        checkouts: conta,
        botoes_sem_destino: [...document.querySelectorAll('a')].filter((a) => a.offsetParent && (!a.getAttribute('href') || a.getAttribute('href') === '#')).map((a) => a.innerText.trim().slice(0, 60)).filter(Boolean),
        outros_links: [...new Set(links.map((l) => l.href).filter((h) => !/pay\.kiwify/.test(h) && !h.includes('#')))].slice(0, 40),
        precos: [...new Set((txt.match(/R\$\s?\d[\d.]*(,\d{2})?/g) || []).map((x) => x.replace(/\s+/g, ' ')))],
        pixel_no_codigo: [...new Set([...html.matchAll(/fbq\(\s*['"]init['"]\s*,\s*['"](\d+)['"]/g)].map((m) => m[1]))],
        pixel_disparos: fila,
        noindex: !!document.querySelector('meta[name=robots][content*=noindex]'),
        rola_para_o_lado: document.documentElement.scrollWidth > innerWidth + 1,
        imagens_quebradas: [...document.images].filter((i) => i.getAttribute('src') && i.offsetParent && i.complete && !i.naturalWidth).map((i) => i.src.slice(0, 160)),
        texto_inicio: txt.replace(/\s+/g, ' ').slice(0, 3000),
      };
    }));
    r.foto = path.join(pasta, `${new URL(url).pathname.replace(/\W+/g, '-').replace(/^-|-$/g, '') || 'inicio'}-${modo}.png`);
    await page.screenshot({ path: r.foto, fullPage: /pay\.kiwify/.test(url) }); // checkout inteiro: mostra banner e order bumps
  } catch (e) { r.falha = e.message.split('\n')[0]; }
  r.rastreadores_chamados = [...rastreio];
  r.enderecos_nao_carregados = [...falhos]; // pode ser bloqueio da rede desta sessão, não defeito da página
  await ctx.close();
  return r;
}
(async () => {
  const browser = await chromium.launch(), saida = [];
  for (let i = 0; i < urls.length; i += 4) {
    saida.push(...await Promise.all(urls.slice(i, i + 4).map(async (u) => ({ url: u, visitas: [await abrir(browser, u, 'computador'), await abrir(browser, u, 'celular')] }))));
  }
  await browser.close();
  // links comuns: só confere se abrem
  const todos = [...new Set(saida.flatMap((p) => p.visitas.flatMap((v) => v.outros_links || [])))].filter((u) => /^https?:/.test(u) && !/wa\.me|whatsapp|instagram|facebook/.test(u)).slice(0, 60);
  const links = await Promise.all(todos.map(async (u) => { try { const x = await fetch(u, { signal: AbortSignal.timeout(12000) }); return [u, x.status]; } catch { return [u, 'não verificado']; } }));
  console.log(JSON.stringify({ paginas: saida, links_com_problema: links.filter(([, s]) => s !== 200) }, null, 1));
})();
