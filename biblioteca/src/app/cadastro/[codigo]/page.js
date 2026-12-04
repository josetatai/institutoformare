import { redirect } from 'next/navigation';
import { one } from '@/lib/db';
import { currentUser } from '@/lib/auth';
import AuthBox from '@/components/AuthBox';
import { GuestSignupForm } from '@/components/Forms';

export const metadata = { title: 'Cadastro · Biblioteca Formare' };
export const dynamic = 'force-dynamic';

export default async function Page({ params }) {
  if (await currentUser()) redirect('/');
  const { codigo } = await params;
  const valido = await one('SELECT id FROM invite_codes WHERE code = ? AND revoked_at IS NULL AND used_at IS NULL', [String(codigo)]);
  if (!valido) {
    return (
      <AuthBox title="Código inválido" text="Este código não existe, já foi usado ou foi cancelado. Peça um novo código a quem te convidou.">
        <p style={{ textAlign: 'center' }}><a className="lk" href="/entrar">Voltar para o login</a></p>
      </AuthBox>
    );
  }
  return (
    <AuthBox title="Complete seu cadastro" text="Você foi convidada(o) para a Biblioteca Formare. Preencha seus dados e escolha seu e-mail e senha de acesso.">
      <GuestSignupForm code={String(codigo)} />
    </AuthBox>
  );
}
