import { RecadoForm } from '@/components/admin/AdminClient';
import { createRecadoAction } from '../../actions';

export const dynamic = 'force-dynamic';

export default function NovoRecado() {
  return (
    <>
      <p><a href="/admin/recados">&larr; Recados</a></p>
      <h1>Novo recado</h1>
      <p className="adm-help">Aparece pro cliente assim que ele entra na Biblioteca: se tiver imagem, abre um pop-up; se for só texto, vira uma tarja no topo da tela. Some pra sempre depois que ele fecha.</p>
      <div className="adm-box">
        <RecadoForm action={createRecadoAction} />
      </div>
    </>
  );
}
