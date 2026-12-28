import * as auth from '../api/auth.api.js';
import { onSubmit, toast } from '../utils/format.js';
const field = (label, name, type, extra = '') => `<label>${label}<input name="${name}" type="${type}" required ${extra}></label>`;
export function renderAuth(el, mode = 'login') {
  const reg = mode === 'register', rec = mode === 'recover', upd = mode === 'update';
  el.innerHTML = `<div class="auth"><img src="assets/logo/corvex.png" alt="CORVEX"><div class="panel"><form>
  ${reg ? field('Nombre de usuario', 'username', 'text', 'pattern="[A-Za-z0-9_]{3,20}" title="3 a 20 letras, números o _"') : ''}
  ${upd ? '' : field('Correo', 'email', 'email')}${rec ? '' : field(upd ? 'Nueva contraseña' : 'Contraseña', 'password', 'password', 'minlength="8"')}
  <button class="btn">${reg ? 'Crear cuenta' : rec ? 'Enviar enlace' : upd ? 'Guardar contraseña' : 'Iniciar sesión'}</button></form>
  <p>${mode === 'login' ? '<button class="link" data-m="register">Crear cuenta</button><br><button class="link" data-m="recover">Olvidé mi contraseña</button>' : '<button class="link" data-m="login">Volver al inicio de sesión</button>'}</p></div></div>`;
  el.querySelectorAll('[data-m]').forEach(b => b.onclick = () => renderAuth(el, b.dataset.m));
  onSubmit(el.querySelector('form'), async v => {
    const r = reg ? await auth.register(v.email, v.password, v.username) : rec ? await auth.resetPassword(v.email) : upd ? await auth.updatePassword(v.password) : await auth.login(v.email, v.password);
    if (r.error) return toast(/rate limit/i.test(r.error) ? 'Límite de correos alcanzado. Inténtalo más tarde.' : r.error);
    if (reg && !r.data.session) toast('Revisa tu correo para confirmar la cuenta.');
    if (rec) toast('Si la cuenta existe, recibirás un enlace.');
    if (upd) location.reload();
  });
}
