import rtx4090 from './rtx-4090.js';
import h100 from './h100.js';
import { cards } from './cards.js';
import { systems } from './systems.js';
import { galleries } from './galleries.js';

export const groups = [
  ['GeForce RTX 50', 'geforce-50', 'NVIDIA’s current gaming cards, built on Blackwell.'],
  ['GeForce RTX 50 laptops', 'laptops', 'The names match the desktop cards. The chips often do not.'],
  ['GeForce RTX 40', 'geforce-40', 'The Ada Lovelace generation, still in very wide use.'],
  ['GeForce RTX 30', 'geforce-30', 'The Ampere generation of 2020 and 2021, replaced in the range but still common in PCs.'],
  ['Workstations', 'workstations', 'The same chips with more memory, for design, film and engineering.'],
  ['Data center', 'data-center', 'The products behind most of today’s AI, from single cards to whole racks.'],
  ['Robots and desktop AI', 'robots', 'CPU and GPU in one package, sharing one memory.'],
];
const by = (g) => cards.filter((c) => c.group === g);
const { a100, h200, b200, b300, gb200, rubin, spark, thor, orin } = systems;
export const gpus = [
  ...by('GeForce RTX 50'), ...by('GeForce RTX 50 laptops'), rtx4090, ...by('GeForce RTX 40'), ...by('GeForce RTX 30'), ...by('Workstations'),
  rubin, gb200, b300, b200, h200, h100, a100, ...by('Data center'), spark, thor, orin,
].map((g) => ({ ...g, model: { ...g.model, name: g.name } })).map((g) => { const x = galleries[g.slug]; return x ? { ...g, photoNote: x.note, modelCover: x.modelCover, gallery: x.photos.map(([img, label, cap]) => ({ img, label, cap })) } : g; });
