import * as api from '../api/companies.api.js';
import { esc, money, toCents, onSubmit, toast } from '../utils/format.js';
const opts = list => list.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join('');
export async function companies(el) {
  const [c, cities] = await Promise.all([api.getCompanies(), api.getCities()]);
  if (c.error || cities.error) throw new Error(c.error || cities.error);
  el.innerHTML = `<h1>Empresas</h1><div class="panel scroll"><table><tr><th>Nombre</th><th>Ciudad</th><th>Sector</th><th>Propiedad</th><th>Capital</th></tr>
  ${c.data.map(x => `<tr><td><a href="#empresa/${x.id}">${esc(x.name)}</a>${x.is_demo ? ' <small>(demo)</small>' : ''}</td><td>${esc(x.cities.name)}</td><td>${esc(x.sector)}</td><td>${esc(x.ownership)}</td><td>${money(x.capital)}</td></tr>`).join('')}</table></div>
  <div class="panel"><h2>Fundar empresa</h2><p class="muted">Requiere nivel 3 y 50.000 CVX como mínimo, pagados desde tu cuenta.</p><form>
  <label>Nombre<input name="name" minlength="3" maxlength="60" required></label>
  <label>Ciudad<select name="city">${opts(cities.data.map(x => [x.id, `${x.name}, ${x.countries.name}`]))}</select></label>
  <label>Sector<input name="sector" required></label><label>Actividad<input name="activity" required></label>
  <label>Propiedad<select name="ownership">${opts([['privada', 'Privada'], ['publica', 'Pública']])}</select></label>
  <label>Estatutos<select name="statute">${opts(['tradicional', 'ejecutiva', 'accionistas', 'privada', 'familiar'].map(x => [x, x]))}</select></label>
  <label>Capital (CVX)<input name="capital" type="number" min="50000" step="0.01" required></label><button class="btn">Fundar empresa</button></form></div>`;
  let request = crypto.randomUUID(); const form = el.querySelector('form'); form.oninput = () => request = crypto.randomUUID();
  onSubmit(form, async v => { const r = await api.createCompany({ p_name: v.name, p_city: Number(v.city), p_sector: v.sector, p_activity: v.activity, p_ownership: v.ownership, p_statute: v.statute, p_capital: toCents(v.capital), p_request: request });
    if (r.error) return toast(r.error); location.hash = 'empresa/' + r.data; });
}
export async function company(el, user, id) {
  const { data: x, error } = await api.getCompany(id); if (error) throw new Error(error);
  el.innerHTML = `<h1>${esc(x.name)}</h1><div class="panel">${esc(x.activity)}<br>${esc(x.cities.name)}, ${esc(x.cities.countries.name)}<br>Capital fundacional: ${money(x.capital)}<br>Estatutos: ${esc(x.statute)}</div>
  <p><a href="#gobierno/${x.id}">Gobierno y votaciones</a></p><div class="panel"><h2>Equipo</h2>${x.memberships.map(m => `${esc(m.profiles.username)}: ${esc(m.position_code)}`).join('<br>') || 'Sin integrantes.'}</div>
  <div class="panel"><form><label>Primer empleo<select name="position">${opts([['empleado', 'Empleado'], ['supervisor', 'Supervisor']])}</select></label><button class="btn">Incorporarme</button></form></div>`;
  onSubmit(el.querySelector('form'), async v => { const r = await api.joinCompany(x.id, v.position); if (r.error) return toast(r.error); toast('Te incorporaste'); await company(el, user, id); });
}
