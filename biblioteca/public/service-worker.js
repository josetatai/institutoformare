/*
 * Service worker da Biblioteca Formare.
 * Objetivo único: o app abrir rápido e mostrar um aviso decente sem internet.
 * O CONTEÚDO PAGO NUNCA FICA NO APARELHO: só o "casco" do app (CSS, JS, logo, ícones) é guardado.
 * Qualquer coisa que não esteja na lista de permissão abaixo vai direto para a rede, sem passar por cache.
 */
const CACHE = 'formare-shell-v2';
const OFFLINE_URL = '/offline.html';
const MAX_ENTRIES = 80; // teto do cache de arquivos do app (os nomes mudam a cada versão do site)

// Pré-carregados na instalação.
const PRECACHE = [
  OFFLINE_URL,
  '/logo-biblioteca-branca.webp',
  '/logo-formare-branco.webp',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
  '/icons/apple-touch-icon.png',
  '/favicon.ico',
];

// LISTA DE EXCLUSÃO: nunca cacheados, em nenhuma circunstância (vale mesmo que algo mude na lista de permissão).
const NEVER_CACHE_PREFIXES = [
  '/api/',              // PDFs, páginas dos livros, amostras, anexos, capas, progresso, vídeo, webhooks
  '/ler/',              // leitor de flipbook
  '/amostra/',          // amostras de leitura
  '/admin',             // painel administrativo
  '/conta',             // área do usuário
  '/suporte',           // chamados
  '/entrar', '/sair', '/cadastro', '/primeiro-acesso', '/esqueci-senha', '/redefinir', '/guia',
  '/pdf.worker',        // motor de leitura de PDF
];
const NEVER_CACHE_EXT = /\.(pdf|epub|zip|mp4|webm|mov|mp3)$/i;

// LISTA DE PERMISSÃO (cache-first): só o casco do app.
const SHELL_PREFIXES = ['/_next/static/', '/icons/'];
const SHELL_FILES = new Set([
  OFFLINE_URL, '/logo-biblioteca-branca.webp', '/logo-formare-branco.webp', '/logo-formare.webp', '/favicon.ico',
]);

const neverCache = (url) => NEVER_CACHE_PREFIXES.some((p) => url.pathname.startsWith(p)) || NEVER_CACHE_EXT.test(url.pathname);
const isShell = (url) => SHELL_FILES.has(url.pathname) || SHELL_PREFIXES.some((p) => url.pathname.startsWith(p));

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function trim(cache) {
  const keys = await cache.keys();
  const extra = keys.length - MAX_ENTRIES;
  for (let i = 0; i < extra; i++) await cache.delete(keys[i]); // os mais antigos primeiro
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;                 // formulários e APIs: direto na rede
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;  // fontes e serviços de fora: o navegador resolve
  if (req.headers.has('range')) return;             // vídeo/áudio em partes: direto na rede

  // Páginas (HTML, inclusive as autenticadas): só rede. Sem internet, mostra a página de aviso. Nunca guarda.
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).catch(async () => (await caches.match(OFFLINE_URL)) || Response.error()));
    return;
  }

  if (neverCache(url)) return;                      // exclusão explícita: o service worker nem encosta
  if (!isShell(url)) return;                        // o que não é casco do app: direto na rede

  // Casco do app: cache primeiro; só guarda resposta 200 e pública.
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const hit = await cache.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      const cc = res.headers.get('cache-control') || '';
      if (res.status === 200 && res.type === 'basic' && !/no-store|private/i.test(cc) && !res.headers.has('set-cookie')) {
        cache.put(req, res.clone()).then(() => trim(cache)).catch(() => {});
      }
      return res;
    })
  );
});
