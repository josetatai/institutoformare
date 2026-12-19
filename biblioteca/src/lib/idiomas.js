// Idiomas da biblioteca. Cada cliente tem UM idioma fixo (o do primeiro produto que comprou)
// e só vê os títulos desse idioma. Para abrir um idioma novo, acrescente aqui.
export const IDIOMAS = { 'pt-BR': 'Português (Brasil)', es: 'Español', en: 'English' };
export const IDIOMA_PADRAO = 'pt-BR';
export const idiomaValido = (v) => (Object.prototype.hasOwnProperty.call(IDIOMAS, v) ? v : null);
