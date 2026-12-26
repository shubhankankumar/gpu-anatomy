import { toJson } from '../data/export.js';
export const GET = () => new Response(toJson(), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
