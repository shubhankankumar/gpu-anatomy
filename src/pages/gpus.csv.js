import { toCsv } from '../data/export.js';
export const GET = () => new Response(toCsv(), { headers: { 'Content-Type': 'text/csv; charset=utf-8' } });
