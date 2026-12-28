import { db, call } from './client.js';
const back = () => location.origin + location.pathname;
export const register = (email, password, username) => call(d => d.auth.signUp({ email, password, options: { data: { username }, emailRedirectTo: back() } }));
export const login = (email, password) => call(d => d.auth.signInWithPassword({ email, password }));
export const logout = () => call(d => d.auth.signOut());
export const getSession = () => call(d => d.auth.getSession());
export const resetPassword = email => call(d => d.auth.resetPasswordForEmail(email, { redirectTo: back() }));
export const updatePassword = password => call(d => d.auth.updateUser({ password }));
export const onAuth = fn => db.auth.onAuthStateChange((event, session) => setTimeout(() => fn(event, session)));
