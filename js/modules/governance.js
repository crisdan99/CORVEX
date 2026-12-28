import * as api from '../api/governance.api.js';
import { esc, onSubmit, toast } from '../utils/format.js';
const opts = l => l.map(v => `<option>${v}</option>`).join('');
export async function governance(el, user, id) {
  const { data, error } = await api.getProposals(id); if (error) throw new Error(error);
  el.innerHTML = `<h1>Gobierno corporativo</h1><p><a href="#empresa/${esc(id)}">Volver a la empresa</a></p>
  <div class="panel"><p class="muted">Propone y vota la junta (presidente, vicepresidente y miembros de junta). Cambiar estatutos exige dos tercios.</p>
  <form data-k="cargo"><label>Integrante<input name="username" required></label><label>Nuevo cargo<select name="value">${opts(['vicepresident', 'ceo', 'cfo', 'coo', 'cto', 'comercial', 'director', 'junta', 'gerente', 'supervisor', 'empleado'])}</select></label><button class="btn">Proponer cargo</button></form><hr>
  <form data-k="estatutos"><label>Modelo de estatutos<select name="value">${opts(['tradicional', 'ejecutiva', 'accionistas', 'privada', 'familiar'])}</select></label><button class="btn">Proponer cambio</button></form></div>
  ${data.map(p => { const open = p.status === 'abierta' && new Date(p.closes_at) > new Date(), mine = p.votes.find(v => v.user_id === user.id);
    return `<div class="panel">${p.kind === 'cargo' ? `${esc(p.target?.username)} como ${esc(p.value)}` : `Estatutos: ${esc(p.value)}`}<br><span class="muted">${open || p.status !== 'abierta' ? p.status : 'vencida'}. A favor ${p.votes.filter(v => v.approve === true).length} de ${p.needed} necesarios.</span>
    ${open && mine && mine.approve === null ? `<br><button class="btn" data-id="${p.id}" data-v="1">Votar a favor</button> <button class="btn" data-id="${p.id}" data-v="0">Votar en contra</button>` : ''}</div>`; }).join('') || '<p>Sin propuestas todavía.</p>'}`;
  const done = async r => { if (r.error) return toast(r.error); await governance(el, user, id); };
  el.querySelectorAll('form').forEach(f => onSubmit(f, async v => done(await api.createProposal(id, f.dataset.k, v.value, v.username ?? null))));
  el.querySelectorAll('[data-id]').forEach(b => b.onclick = async () => { b.disabled = true; await done(await api.voteProposal(b.dataset.id, b.dataset.v === '1')); });
}
