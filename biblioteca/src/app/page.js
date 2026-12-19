import { requireUser, currentUser, firstName } from '@/lib/auth';
import { catalogFor, toClient, idiomasDoCliente } from '@/lib/access';
import { IDIOMAS } from '@/lib/idiomas';
import Library from '@/components/Library';
import Recado from '@/components/Recado';
import { logEvent } from '@/lib/events';
import { logPwa, platformOf } from '@/lib/pwa';
import { headers } from 'next/headers';
import InstallInvite from '@/components/InstallInvite';

export const dynamic = 'force-dynamic';

export default async function Home({ searchParams }) {
  const sp = await searchParams;
  const pwa = sp?.src === 'pwa'; // aberto pelo ícone instalado (start_url do manifesto)
  const platform = pwa ? platformOf((await headers()).get('user-agent')) : null;
  if (pwa && !(await currentUser())) await logPwa(null, 'abriu_sem_login', platform); // tocou no ícone e caiu no login
  const user = await requireUser();
  if (pwa) await logPwa(user.id, 'abriu', platform);
  await logEvent(user.id, 'visita', null, null, 360); // uma visita por 6 horas
  const asCustomer = !!user.is_admin && sp?.cliente === '1'; // o administrador confere como o cliente enxerga
  const items = toClient(await catalogFor(user.id, { asCustomer }));
  const idi = await idiomasDoCliente(user.id);
  const idiomas = idi.lista.length > 1 ? idi.lista.map((k) => ({ code: k, label: IDIOMAS[k] || k })) : [];
  return (
    <>
      {(!user.is_admin || asCustomer) && <Recado />}
      <Library items={items} firstName={firstName(user)} isAdmin={!!user.is_admin} asCustomer={asCustomer} invite={<InstallInvite />} idiomas={idiomas} idiomaAtivo={idi.ativo} />
    </>
  );
}
