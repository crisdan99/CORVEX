import { db, call } from './client.js';
export const getProfile = id => call(d => d.from('profiles').select('*').eq('id', id).single());
export const getBalance = id => call(d => d.from('accounts').select('id, balance').eq('user_id', id).single());
export const getTransactions = account => call(d => d.from('ledger_entries').select('amount, ledger_tx(kind, created_at)').eq('account_id', account).order('id', { ascending: false }).limit(50));
export const transferMoney = (username, cents, requestId) => call(d => d.rpc('transfer_money', { p_username: username, p_amount: cents, p_request: requestId }));
export const getWorldSeconds = () => call(d => d.rpc('world_seconds'));
export const watchBalance = (userId, fn) => db.channel('balance')
  .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'accounts', filter: `user_id=eq.${userId}` }, fn).subscribe();
