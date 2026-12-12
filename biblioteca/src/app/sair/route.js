import { destroySession } from '@/lib/auth';
export async function GET(req) {
  await destroySession();
  return Response.redirect(new URL('/entrar', process.env.APP_URL || 'https://biblioteca.institutoformare.com.br'), 303);
}
