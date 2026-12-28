import * as eco from '../api/economy.api.js';
import { esc, money, gameDate, toCents, onSubmit, toast } from '../utils/format.js';
export async function home(el, user) {
  const [p, a, t] = await Promise.all([eco.getProfile(user.id), eco.getBalance(user.id), eco.getWorldSeconds()]);
  if (p.error || a.error) throw new Error(p.error || a.error);
  el.innerHTML = `<h1>Hola, ${esc(p.data.username)}</h1><p class="muted">${t.error ? '' : gameDate(t.data)}</p>
  <div class="grid"><div class="panel">Dinero personal<strong>${money(a.data.balance)}</strong></div><div class="panel">Nivel<strong>${p.data.level}</strong>${p.data.xp} XP</div></div>`;
}
export async function wallet(el, user) {
  const a = await eco.getBalance(user.id); if (a.error) throw new Error(a.error);
  const h = await eco.getTransactions(a.data.id); if (h.error) throw new Error(h.error);
  el.innerHTML = `<h1>Mi dinero</h1><div class="panel">Saldo<strong>${money(a.data.balance)}</strong></div>
  <div class="panel"><form><label>Usuario destinatario<input name="to" required></label><label>Importe (CVX)<input name="amount" type="number" min="0.01" step="0.01" required></label><button class="btn">Transferir</button></form></div>
  <div class="panel scroll">${h.data.length ? `<table><tr><th>Operación</th><th>Fecha real</th><th>Importe</th></tr>${h.data.map(x => `<tr><td>${esc(x.ledger_tx?.kind)}</td><td>${x.ledger_tx ? new Date(x.ledger_tx.created_at).toLocaleString('es-AR') : ''}</td><td>${money(x.amount)}</td></tr>`).join('')}</table>` : 'Todavía no hay movimientos.'}</div>`;
  let request = crypto.randomUUID(); // mismo id al reintentar: evita pagos duplicados
  const form = el.querySelector('form'); form.oninput = () => request = crypto.randomUUID();
  onSubmit(form, async v => { const r = await eco.transferMoney(v.to, toCents(v.amount), request);
    if (r.error) return toast(r.error); toast('Transferencia realizada'); await wallet(el, user); });
}
