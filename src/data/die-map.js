// Chooses which TPCs to draw as disabled: whole clusters first, then one from each remaining cluster in turn.
export function deadMap([gpcs, tpcs], dead) {
  const off = {};
  let g = gpcs - 1;
  for (; dead > tpcs; g--, dead -= tpcs) off[g] = Array.from({ length: tpcs }, (_, i) => i);
  for (let i = 0; i < dead; i++) (off[i % (g + 1)] ??= []).push(tpcs - 1 - Math.floor(i / (g + 1)));
  return off;
}
