export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const money = c => (Number(c) / 100).toLocaleString('es-AR', { minimumFractionDigits: 2 }) + ' CVX';
export const toCents = v => Math.round(Number(v) * 100);
// 1 hora de juego = 1800 s reales; mes de 30 días; año de 360
export function gameDate(s) { const h = Math.floor(s / 1800), d = Math.floor(h / 24);
  return `Año ${Math.floor(d / 360) + 1}, mes ${Math.floor(d % 360 / 30) + 1}, día ${d % 30 + 1}, ${String(h % 24).padStart(2, '0')}:00`; }
export function toast(m) { const t = document.getElementById('toast'); t.textContent = m; clearTimeout(t.timer); t.timer = setTimeout(() => t.textContent = '', 5000); }
export function onSubmit(form, fn) { form.addEventListener('submit', async e => { e.preventDefault(); const b = form.querySelector('.btn'); b.disabled = true;
  try { await fn(Object.fromEntries(new FormData(form))); } finally { b.disabled = false; } }); }
