# CORVEX · Global Business Simulator (fase 1)

## Estado
**Implementado (requiere Supabase):** registro, login, recuperación y cierre de sesión; inicio; transferencias; libro de doble partida; directorio, ficha y fundación de empresas; primer empleo; reloj del servidor; aviso de saldo en tiempo real; propuestas y votaciones de junta sobre cargos y estatutos.

**Pendiente:** mapa, bolsa, inversiones, adquisiciones y conglomerados, construcción y producción, voto de accionistas, elecciones, destitución del presidente, reuniones, estatutos personalizados y permisos propios para cada cargo, paneles y permisos por cargo (solo presidente/CEO/CFO leen la cuenta empresarial), resto de cargos, perfil editable, avatar, país, ciudad, rango y patrimonio, logotipos de empresa, noticias, notificaciones, mensajes, clasificaciones, experiencia y niveles, deudas, impuestos, nóminas, cambio de moneda, leyes, procesos programados y registro de auditoría aparte del libro contable.

La única moneda operativa es CVX (ficticia). La incorporación a empresas es directa, sin aprobación.

## Instalación
1. En supabase.com crea un proyecto (**New project**) y guarda la contraseña de la base.
2. **SQL Editor**: ejecuta entero `supabase/migrations/001_core.sql` (tablas, funciones, RLS y Realtime) y después `supabase/seed.sql`. Una sola vez cada uno.
3. Copia la URL del proyecto (**Project Settings → Data API**, o botón **Connect**) y la clave **publishable** o **anon** (**Project Settings → API Keys**). Los nombres del panel pueden cambiar.
4. Pégalas en `js/config.js`:

       export const SUPABASE_URL = 'https://TU-REF.supabase.co';
       export const SUPABASE_KEY = 'TU_CLAVE_PUBLICA';

   Nunca pegues la clave `secret` ni `service_role`.
5. **Authentication → Providers**: activa Email. En **URL Configuration** pon como Site URL y Redirect URL `http://localhost:8000/` (y luego tu dominio).
6. Sirve la carpeta (no abras el archivo con doble clic): `python3 -m http.server 8000` y entra en `http://localhost:8000/`.

## Funciones de servidor y tareas programadas
La lógica crítica son funciones PostgreSQL incluidas en la migración: no hay Edge Functions que desplegar. No hay tareas programadas todavía; cuando existan irán con Supabase Cron (pg_cron) y una clave única por periodo para no duplicar.

## Pruebas
1. Registra dos usuarios: cada uno recibe 10.000 CVX.
2. Transfiere de uno a otro y revisa **Mi dinero**.
3. Fundar exige nivel 3 y 50.000 CVX. Como aún no hay sistema de niveles, para probar (solo en desarrollo) sube el nivel en SQL Editor: `update public.profiles set level=3 where username='tu_usuario';`. El dinero se reúne con transferencias de otras cuentas de prueba (hacen falta 5).
4. Comprueba el libro: `select sum(amount) from public.ledger_entries;` y `select sum(balance) from public.accounts;` deben dar 0.

## Antes de abrirlo al público
Activa confirmación de correo, CAPTCHA y límites de registro: cada cuenta nueva recibe capital, así que las cuentas múltiples son un riesgo económico real.

## Actualización: gobierno
Ejecuta `supabase/migrations/002_gobierno.sql` una vez en SQL Editor. Incluye cargos, propuestas y votaciones de junta (un voto por miembro, plazo de 3 días). Pendiente: voto de accionistas (también en empresas públicas), elecciones, destitución del presidente, reuniones, estatutos personalizados y permisos propios de cada cargo nuevo.
