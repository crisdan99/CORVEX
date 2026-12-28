import { configured } from './api/client.js';
import * as auth from './api/auth.api.js';
import { watchBalance } from './api/economy.api.js';
import { renderAuth } from './modules/auth.js';
import { home, wallet } from './modules/dashboard.js';
import { companies, company } from './modules/companies.js';
import { esc, toast } from './utils/format.js';
import { governance } from './modules/governance.js';
const root = document.getElementById('app');
const routes = { inicio: home, dinero: wallet, empresas: companies, empresa: company, gobierno: governance };
const menu = [['inicio', 'Inicio'], ['empresas', 'Empresas'], ['dinero', 'Mi dinero']];
const pending = ['Mapa mundial', 'Bolsa de valores', 'Inversiones', 'Mi perfil', 'Noticias', 'Clasificaciones', 'Mensajes', 'Notificaciones'];
let user = null, recovering = false, watching = false;
async function render() {
  if (recovering) return renderAuth(root, 'update');
  if (!user) return renderAuth(root);
  const [name, id] = (location.hash.slice(1) || 'inicio').split('/');
  root.innerHTML = `<div class="shell"><nav><b>CORVE<i>X</i></b>${menu.map(([k, t]) => `<a href="#${k}" class="${k === name ? 'on' : ''}">${t}</a>`).join('')}
  ${pending.map(t => `<a aria-disabled="true"><small>${t} (pendiente)</small></a>`).join('')}<button id="out">Cerrar sesión</button></nav><main><p>Cargando…</p></main></div>`;
  document.getElementById('out').onclick = async () => { const r = await auth.logout(); if (r.error) toast(r.error); };
  const main = root.querySelector('main');
  try { await (routes[name] || home)(main, user, id); } catch (e) { main.innerHTML = `<div class="panel">No se pudo cargar: ${esc(e.message)}</div>`; }
}
if (!configured) root.innerHTML = '<div class="auth"><img src="assets/logo/corvex.png" alt="CORVEX"><div class="panel">Falta conectar Supabase. Completa <code>js/config.js</code> siguiendo el README.</div></div>';
else {
  auth.onAuth((event, session) => {
    if (event === 'PASSWORD_RECOVERY') recovering = true;
    const next = session?.user ?? null, changed = next?.id !== user?.id; user = next;
    if (user && !watching) { watching = true; watchBalance(user.id, () => { toast('Tu saldo cambió'); if (!location.hash.includes('dinero')) render(); }); }
    if (!user && watching) return location.reload();
    if (changed || event === 'INITIAL_SESSION' || event === 'PASSWORD_RECOVERY') render();
  });
  addEventListener('hashchange', render);
}
