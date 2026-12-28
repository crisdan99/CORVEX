import { SUPABASE_URL, SUPABASE_KEY } from '../config.js';
export const configured = Boolean(SUPABASE_URL && SUPABASE_KEY);
export const db = configured
  ? (await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm')).createClient(SUPABASE_URL, SUPABASE_KEY)
  : null;
// Toda respuesta: { data, error } con error = texto o null
export async function call(query) {
  try { const { data, error } = await query(db); return { data, error: error?.message ?? null }; }
  catch (e) { return { data: null, error: e.message }; }
}
