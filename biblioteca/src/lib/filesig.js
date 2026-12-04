/** Identifica o tipo real de uma imagem pelos primeiros bytes (magic bytes), ignorando o Content-Type declarado pelo navegador. */
export function sniffImageType(buf) {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 && buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a) return 'image/png';
  if (buf.length >= 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

/** Extensões de anexo que nunca devem ser aceitas: conteúdo ativo (HTML/script) que poderia rodar no navegador de quem baixa. */
export const BLOCKED_ATTACHMENT_EXT = new Set([
  'html', 'htm', 'svg', 'xhtml', 'js', 'mjs', 'php', 'phtml', 'exe', 'bat', 'cmd', 'sh', 'ps1', 'apk', 'jar', 'msi', 'com', 'scr',
]);
