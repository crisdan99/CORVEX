import { call } from './client.js';
export const getCompanies = () => call(d => d.from('companies').select('*, cities(name, countries(name))').order('name').limit(200));
export const getCompany = id => call(d => d.from('companies').select('*, cities(name, countries(name)), memberships(position_code, profiles(username))').eq('id', id).single());
export const getCities = () => call(d => d.from('cities').select('id, name, countries(name)').order('name'));
export const createCompany = p => call(d => d.rpc('create_company', p));
export const joinCompany = (id, position) => call(d => d.rpc('join_company', { p_company: id, p_position: position }));
