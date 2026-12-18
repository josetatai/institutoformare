'use client';
import { useActionState, useState } from 'react';
import { loginAction, setPasswordAction, forgotAction, resetAction, changePasswordAction, openTicketAction, checkInviteCodeAction, signupGuestAction } from '@/app/actions';
import { REASONS } from '@/lib/tickets';

function Msg({ state }) {
  if (state?.error) return <div className="err" role="alert">{state.error}</div>;
  if (state?.ok) return <div className="okmsg" role="status">{state.ok}</div>;
  return null;
}
const Submit = ({ pending, children }) => (
  <button className="btn buy" type="submit" disabled={pending}>{pending ? 'Aguarde…' : children}</button>
);

export function LoginForm() {
  const [state, act, pending] = useActionState(loginAction, null);
  return (
    <form action={act}>
      <Msg state={state} />
      <div className="hint">Primeiro acesso? A senha provisória de 8 caracteres está no e-mail de boas-vindas.</div>
      <div className="fld"><label htmlFor="email">E-mail da compra</label><input id="email" name="email" type="email" autoComplete="email" required defaultValue={state?.email || ''} key={state?.email || 'e'} /></div>
      <div className="fld"><label htmlFor="password">Senha</label><input id="password" name="password" type="password" autoComplete="current-password" required /></div>
      <label className="keep"><input type="checkbox" name="manter" key={state ? 'm' + Number(!!state.manter) : 'm'} defaultChecked={state ? !!state.manter : true} /> Manter conectado neste aparelho</label>
      <Submit pending={pending}>Entrar</Submit>
      <a className="lk" href="/esqueci-senha">Esqueci minha senha</a>
    </form>
  );
}

export function PrivadoAccess() {
  const [open, setOpen] = useState(false);
  const [state, act, pending] = useActionState(checkInviteCodeAction, null);
  if (!open) {
    return (
      <p style={{ textAlign: 'center', marginTop: 16 }}>
        <button type="button" className="lk" onClick={() => setOpen(true)} style={{ background: 'none', border: 0, cursor: 'pointer' }}>Privado</button>
      </p>
    );
  }
  return (
    <form action={act} style={{ marginTop: 16 }}>
      <Msg state={state} />
      <div className="fld"><label htmlFor="code">Código de convite</label><input id="code" name="code" inputMode="numeric" autoComplete="off" required placeholder="Código de 8 dígitos" /></div>
      <Submit pending={pending}>Entrar com código</Submit>
    </form>
  );
}

export function GuestSignupForm({ code }) {
  const [state, act, pending] = useActionState(signupGuestAction, null);
  const v = (k, d = '') => state?.[k] ?? d;
  return (
    <form action={act}>
      <Msg state={state} />
      <input type="hidden" name="code" value={code} />
      <div className="fld"><label htmlFor="g-name">Nome completo</label><input id="g-name" name="name" required defaultValue={v('name')} /></div>
      <div className="fld"><label htmlFor="g-phone">Telefone</label><input id="g-phone" name="phone" autoComplete="tel" defaultValue={v('phone')} /></div>
      <div className="fld"><label htmlFor="g-address">Endereço</label><input id="g-address" name="address" autoComplete="street-address" defaultValue={v('address')} /></div>
      <div className="fld"><label htmlFor="g-cpf">CPF</label><input id="g-cpf" name="cpf" inputMode="numeric" defaultValue={v('cpf')} /></div>
      <div className="fld"><label htmlFor="g-email">E-mail (para fazer login depois)</label><input id="g-email" name="email" type="email" autoComplete="email" required defaultValue={v('email')} /></div>
      <div className="fld"><label htmlFor="g-password">Crie uma senha</label><input id="g-password" name="password" type="password" autoComplete="new-password" minLength={8} required placeholder="Mínimo de 8 caracteres" /></div>
      <div className="fld"><label htmlFor="g-password2">Repita a senha</label><input id="g-password2" name="password2" type="password" autoComplete="new-password" minLength={8} required /></div>
      <Submit pending={pending}>Criar minha conta</Submit>
    </form>
  );
}

export function NewPasswordForm() {
  const [state, act, pending] = useActionState(setPasswordAction, null);
  return (
    <form action={act}>
      <Msg state={state} />
      <div className="fld"><label htmlFor="password">Nova senha</label><input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required placeholder="Mínimo de 8 caracteres" /></div>
      <div className="fld"><label htmlFor="password2">Repita a nova senha</label><input id="password2" name="password2" type="password" autoComplete="new-password" minLength={8} required /></div>
      <Submit pending={pending}>Salvar e entrar na biblioteca</Submit>
    </form>
  );
}

export function ForgotForm() {
  const [state, act, pending] = useActionState(forgotAction, null);
  return (
    <form action={act}>
      <Msg state={state} />
      <div className="fld"><label htmlFor="email">E-mail da compra</label><input id="email" name="email" type="email" autoComplete="email" required /></div>
      <Submit pending={pending}>Enviar link</Submit>
      <a className="lk" href="/entrar">Voltar para o login</a>
    </form>
  );
}

export function ResetForm({ token }) {
  const [state, act, pending] = useActionState(resetAction, null);
  return (
    <form action={act}>
      <Msg state={state} />
      <input type="hidden" name="token" value={token} />
      <div className="fld"><label htmlFor="password">Nova senha</label><input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required /></div>
      <div className="fld"><label htmlFor="password2">Repita a nova senha</label><input id="password2" name="password2" type="password" autoComplete="new-password" minLength={8} required /></div>
      <Submit pending={pending}>Salvar nova senha</Submit>
    </form>
  );
}

export function OpenTicketForm() {
  const [state, act, pending] = useActionState(openTicketAction, null);
  return (
    <form action={act} key={state?.ok ? 'sent' : 'open'}>
      <Msg state={state} />
      <div className="fld"><label htmlFor="reason">Motivo do contato</label>
        <select id="reason" name="reason" required defaultValue="">
          <option value="" disabled>Escolha um motivo</option>
          {Object.entries(REASONS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
      </div>
      <div className="fld"><label htmlFor="body">Sua mensagem</label><textarea id="body" name="body" rows={5} required placeholder="Conte com detalhes o que você precisa." /></div>
      <Submit pending={pending}>Enviar</Submit>
    </form>
  );
}

export function ChangePasswordForm() {
  const [state, act, pending] = useActionState(changePasswordAction, null);
  return (
    <form action={act}>
      <Msg state={state} />
      <div className="fld"><label htmlFor="current">Senha atual</label><input id="current" name="current" type="password" autoComplete="current-password" required /></div>
      <div className="fld"><label htmlFor="password">Nova senha</label><input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required /></div>
      <div className="fld"><label htmlFor="password2">Repita a nova senha</label><input id="password2" name="password2" type="password" autoComplete="new-password" minLength={8} required /></div>
      <Submit pending={pending}>Trocar senha</Submit>
    </form>
  );
}
