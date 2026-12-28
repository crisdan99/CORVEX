import { call } from './client.js';
export const getProposals = id => call(d => d.from('proposals').select('*, target:profiles!proposals_target_id_fkey(username), votes(user_id, approve)').eq('company_id', id).order('created_at', { ascending: false }).limit(50));
export const createProposal = (company, kind, value, username) => call(d => d.rpc('create_proposal', { p_company: company, p_kind: kind, p_value: value, p_username: username }));
export const voteProposal = (id, approve) => call(d => d.rpc('vote_proposal', { p_id: id, p_approve: approve }));
