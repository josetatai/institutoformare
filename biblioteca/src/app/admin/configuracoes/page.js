import { getSettings } from '@/lib/settings';
import { currentUser } from '@/lib/auth';
import { ActionForm } from '@/components/admin/AdminClient';
import { saveSettings, sendTestEmail, gerarTokenPublicacao } from '../actions';
import { platformList } from '@/lib/platforms';

export default async function Config() {
  const s = await getSettings();
  const u = await currentUser();
  const app = process.env.APP_URL || 'https://biblioteca.institutoformare.com.br';
  return (
    <>
      <h1>Configurações</h1>
      <p className="adm-help">Senhas e tokens ficam guardados no banco e não aparecem de volta aqui. Deixe um campo secreto em branco para manter o que já está salvo.</p>

      <ActionForm action={saveSettings} className="adm-box">
        <h2>E-mail de envio</h2>
        <p className="adm-help">Os e-mails saem pela caixa abaixo (na Hostinger, acesso@ e suporte@ são apelidos da caixa controle@).</p>
        <div className="adm-grid3">
          <div className="fld"><label htmlFor="smtp_user">Caixa que envia (login SMTP)</label><input id="smtp_user" name="smtp_user" defaultValue={s.smtp_user} /></div>
          <div className="fld"><label htmlFor="smtp_password">Senha dessa caixa {s.smtp_password ? '(já salva)' : '(não salva)'}</label><input id="smtp_password" name="smtp_password" type="password" autoComplete="new-password" placeholder={s.smtp_password ? '••••••••' : 'Digite a senha'} /></div>
          <div className="fld"><label htmlFor="mail_from">Remetente que o cliente vê</label><input id="mail_from" name="mail_from" defaultValue={s.mail_from} /></div>
          <div className="fld"><label htmlFor="support_email">E-mail de suporte (respostas e rodapé)</label><input id="support_email" name="support_email" defaultValue={s.support_email} /></div>
          <div className="fld"><label htmlFor="smtp_host">Servidor SMTP</label><input id="smtp_host" name="smtp_host" defaultValue={s.smtp_host} /></div>
          <div className="fld"><label htmlFor="smtp_port">Porta</label><input id="smtp_port" name="smtp_port" defaultValue={s.smtp_port} /></div>
        </div>
        {platformList.map((pl) => (
          <div key={pl.key}>
            <h2>{pl.label}</h2>
            <p className="adm-help">Endereço do webhook para colar na {pl.label}: <b>{app}/api/webhooks/{pl.key}</b></p>
            <div className="adm-grid3">
              <div className="fld"><label htmlFor={pl.tokenKey}>{pl.tokenLabel} {s[pl.tokenKey] ? '(já salvo)' : '(não salvo)'}</label><input id={pl.tokenKey} name={pl.tokenKey} type="password" autoComplete="off" placeholder={s[pl.tokenKey] ? '••••••••' : pl.tokenPlaceholder} /></div>
            </div>
          </div>
        ))}
      </ActionForm>

      <ActionForm action={gerarTokenPublicacao} className="adm-box" submit="Gerar novo token de publicação">
        <h2>Token da skill de publicação</h2>
        <p className="adm-help">Gera o endereço do conector do Claude (e o token da API <b>{app}/api/publicar</b>) para a skill cadastrar títulos como rascunho. Não publica nada nem mexe em acessos. Gerar um novo invalida o anterior.</p>
      </ActionForm>

      <ActionForm action={sendTestEmail} className="adm-box adm-grid3" submit="Enviar e-mail de teste">
        <div className="fld"><label htmlFor="to">Enviar teste para</label><input id="to" name="to" type="email" defaultValue={u?.email} /></div>
      </ActionForm>
    </>
  );
}
