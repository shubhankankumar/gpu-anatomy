// Every 3D scene as plain data: scenes(model) -> [{ id, title, note, parts }]. No three.js here, so Node can test it.
// Axes: x runs along the card from the bracket, y points out of the board towards the cooler, z runs towards the PCIe edge.
// Part:  { id, name, text, basis, to?, move: [x, y, z] when fully pulled apart, s: shapes }
// Shape: { k: 'box', m, i: [[x, y, z, w, h, d]] } centred; { k: 'cyl', m, i: [[x, y, z, r, h, axis]] };
//        { k: 'poly', m, p: [[x, z]], y, h, holes?: [[x, z, r] or [x, z, w, d]], tex?, axis? }; { k: 'pipe', m, r, p: [[x, y, z]], flat? };
//        { k: 'fan', m, x, y, z, r, h, down? }; { k: 'label', m, text, w, d, i: [[x, y, z]] } flat lettering, w x d at most
import photoBoard from './board-4090.json' with { type: 'json' };

const range = (n) => Array.from({ length: n }, (_, i) => i);
const box = (m, i) => ({ k: 'box', m, i });
const cyl = (m, i) => ({ k: 'cyl', m, i });
const pipe = (m, r, p, flat) => ({ k: 'pipe', m, r, p, flat });
const poly = (m, y, h, p, holes = []) => ({ k: 'poly', m, y, h, p, holes });
const label = (m, text, w, d, i) => ({ k: 'label', m, text, w, d, i });
const grid = (nx, nz, cx, cz, px, pz, f) => range(nx).flatMap((a) => range(nz).map((b) => f(cx + (a - (nx - 1) / 2) * px, cz + (b - (nz - 1) / 2) * pz)));

export const hint = 'Choose a part in the model or the list to see what it does.';
export const bases = {
  photo: 'Position measured from a photo',
  spec: 'Count or size from the specification',
  typical: 'Typical layout, drawn for illustration',
};

const MEMORY = {
  GDDR6: 'Each wire has two voltage levels, so it carries one bit at a time.',
  GDDR6X: 'Each wire has four voltage levels, so it carries two bits at a time.',
  GDDR7: 'Each wire has three voltage levels. Two symbols together carry three bits, with more room for noise than four levels would leave.',
  LPDDR5: 'Low-power memory of the kind used in phones. Both the CPU and the GPU use it.',
  LPDDR5X: 'Low-power memory of the kind used in phones. Both the CPU and the GPU use it.',
};
const dieSize = (m) => m.dieMM ?? (() => { const w = Math.sqrt(m.area * 0.92); return [w, m.area / w]; })();

// Small parts scattered over the free areas of a board. Seeded, so every visit draws the same ones.
function small(parts, x0, x1, W, keep, count = 420) {
  const taken = [...keep], rects = [[], [], []];
  for (const p of parts) if (p.id !== 'pcb' && p.move[1] >= 0) for (const s of p.s) for (const [x, y, z, a, , d] of s.k === 'box' ? s.i : s.k === 'cyl' ? s.i.map(([x, y, z, r]) => [x, y, z, 2 * r, 0, 2 * r]) : []) if (y < 5) taken.push([x, z, a, d]);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const n of range(count)) {
    const kind = n < 14 ? 2 : n % 3 ? 0 : 1, turn = rnd() < 0.5, [a, d] = [[1.9, 1.1], [2.6, 1.6], [5, 5]][kind], w = turn ? d : a, k = turn ? a : d;
    const x = x0 + 4 + rnd() * (x1 - x0 - 8), z = 6 + rnd() * (W - 12);
    if (taken.some(([tx, tz, tw, td]) => Math.abs(tx - x) < (tw + w) / 2 + 0.7 && Math.abs(tz - z) < (td + k) / 2 + 0.7)) continue;
    taken.push([x, z, w, k]); rects[kind].push([x, 1.25, z, w, 0.9, k]);
  }
  return { id: 'small', name: 'Small components', basis: 'typical', move: [0, 5, 0], text: 'Resistors, capacitors and helper chips. They set voltages, filter noise, watch temperatures and hold the start-up code. A real board has hundreds; the placement here is illustrative.', s: [box('ceramic', rects[0]), box('chip', [...rects[1], ...rects[2]])].filter((s) => s.i.length) };
}

/* The board and everything on it */
function boardParts(m, B) {
  const { cx, cz, pkg, L, W } = B, parts = [];
  const chip = 11.5, long = 14, sides = { left: [], right: [], top: [], bottom: [] };
  const n = m.mem?.chips ?? 0;
  const q = { 4: [0, 2, 2, 0], 5: [1, 2, 2, 0], 6: [2, 2, 2, 0], 8: [3, 3, 2, 0], 10: [4, 4, 2, 0], 12: [4, 4, 4, 0], 16: [5, 5, 3, 3] }[n] ?? [Math.ceil(n / 2), Math.floor(n / 2), 0, 0];
  const off = pkg / 2 + long / 2 + 2;
  for (const i of range(q[0])) sides.left.push([cx - off, cz + (i - (q[0] - 1) / 2) * (chip + 1)]);
  for (const i of range(q[1])) sides.right.push([cx + off, cz + (i - (q[1] - 1) / 2) * (chip + 1)]);
  for (const i of range(q[2])) sides.top.push([cx + (i - (q[2] - 1) / 2) * (chip + 1), cz - off]);
  for (const i of range(q[3])) sides.bottom.push([cx + (i - (q[3] - 1) / 2) * (chip + 1), cz + off]);
  const mem = [...[...sides.left, ...sides.right].map(([x, z]) => [x, 1.4, z, long, 1.2, chip]), ...[...sides.top, ...sides.bottom].map(([x, z]) => [x, 1.4, z, chip, 1.2, long])];

  const phases = m.phases ?? Math.max(3, Math.min(30, Math.round(m.watts / 22)));
  const rows = Math.min(Math.ceil(phases / 2), Math.floor((W - 14) / 8.4)), columns = Math.ceil(phases / rows);
  const colX = range(columns).map((c) => (c % 2 ? 1 : -1) * (pkg / 2 + (n ? long + 11 : 9) + Math.floor(c / 2) * 21));
  const ind = [], stage = [];
  for (const i of range(phases)) {
    const c = Math.floor(i / rows), z = cz + ((i % rows) - (Math.min(rows, phases - c * rows) - 1) / 2) * 8.4, x = cx + colX[c], out = Math.sign(colX[c]);
    ind.push([x, 2.8, z, 11, 4, 7.4]); stage.push([x + out * 8.5, 1.2, z, 5, 0.8, 5]);
  }
  const count = m.phases ? 'spec' : 'typical', unknown = m.phases ? '' : ' The number drawn is illustrative, because it is not in the published specification.';
  parts.push({ id: 'gpu', name: `${m.chip} package`, basis: 'typical', to: 'package', move: [0, 34, 0], text: `The GPU itself: a piece of silicon on a small circuit board of its own. Everything else on this board exists to feed it power, data or cooling.`,
    s: [box('substrate', [[cx, 1.6, cz, pkg, 1.6, pkg]]), box('metal', [[cx, 2.9, cz - pkg * 0.44, pkg, 1, pkg * 0.12], [cx, 2.9, cz + pkg * 0.44, pkg, 1, pkg * 0.12], [cx - pkg * 0.44, 2.9, cz, pkg * 0.12, 1, pkg * 0.76], [cx + pkg * 0.44, 2.9, cz, pkg * 0.12, 1, pkg * 0.76]]), box('silicon', [[cx, 2.9, cz, ...(([w, h]) => [Math.min(w, pkg * 0.7), 1, Math.min(h, pkg * 0.7)])(dieSize(m))]]), label('mark', m.chip, 15, 5, [[cx, 3.45, cz]])] });
  if (n) {
    parts.push({ id: 'memory', name: `${m.mem.type} memory, ${n} chips`, basis: 'spec', to: 'memory', move: [0, 22, 0],
      text: `${m.mem.chipNote ?? `One chip for each 32 bits of the ${n * 32}-bit bus.`} ${MEMORY[m.mem.type]} They sit within centimetres of the GPU because timing is tight.`, s: [box('chip', mem), label('mark', m.mem.type, 8.5, 3, mem.map(([x, , z]) => [x, 2.05, z]))] });
    if (m.mem.clam) parts.push({ id: 'memory-back', name: `${m.mem.type} memory, back of the board`, basis: 'spec', to: 'memory', move: [0, -30, 0],
      text: `${m.mem.gb} GB over a ${n * 32}-bit bus is ${m.mem.gb / n} GB for each 32-bit channel. It comes from two chips per channel, so a second set sits directly behind the first.`, s: [box('chip', mem.map(([x, , z, w, h, d]) => [x, -1.4, z, w, h, d]))] });
  }
  parts.push({ id: 'inductors', name: 'Inductors', basis: count, to: 'power', move: [0, 17, 0], text: `Each one is a coil inside a block of magnetic material. It resists sudden changes in current, which turns harsh pulses into a steady flow.${unknown}`, s: [box('ferrite', ind)] });
  parts.push({ id: 'stages', name: 'Power stages', basis: count, to: 'power', move: [0, 11, 0], text: `Pairs of transistors that switch the supply on and off hundreds of thousands of times a second. The fraction of time they are on sets the voltage the GPU receives.${unknown}`, s: [box('chip', stage)] });
  const capX = Math.min(L - 8, cx + Math.max(...colX.map(Math.abs)) + 22);
  parts.push({ id: 'caps', name: 'Input capacitors', basis: 'typical', to: 'power', move: [0, 14, 0], text: 'Small reservoirs of charge. They supply the sudden gulps of current that the cable is too slow to deliver.', s: [cyl('metal', grid(2, 4, capX, cz, 8.5, 8.5, (x, z) => [x, 4, z, 3.6, 6.5])), cyl('plastic', grid(2, 4, capX, cz, 8.5, 8.5, (x, z) => [x, 1.3, z, 3.9, 1.2]))] });
  parts.push(small(parts, B.x0 ?? 0, L, W, B.keep ?? []));
  parts.push({ id: 'backcaps', name: 'Capacitors behind the GPU', basis: 'typical', move: [0, -16, 0], text: 'Dozens of tiny ceramic capacitors sit directly behind the chip, the closest place to its power pins. They answer changes in demand within nanoseconds.', s: [box('ceramic', grid(9, 9, cx, cz, 3.4, 3.4, (x, z) => [x, -1, z, 1.8, 0.8, 1]))] });
  return parts;
}

const pcb = (L, W, extra = {}) => ({ id: 'pcb', name: 'Circuit board', basis: 'typical', move: [0, 0, 0], text: 'Layers of copper and glass fibre pressed together. Outer layers carry signals. Whole inner layers are given to power and ground, because hundreds of amps need a lot of copper.', s: [box('board', [[L / 2, 0, W / 2, L, 1.6, W]])], ...extra });
const bracket = (W, slots, ports = []) => { const H = slots * 20, y0 = -8, vents = slots > 1 || !ports.length ? range(Math.floor((W - 16) / 6)).map((i) => [11 + i * 6, ports.length ? y0 + H - 11 : y0 + H / 2, 3, ports.length ? 13 : H - 8]) : [];
  return { id: 'bracket', name: 'Bracket', basis: 'typical', move: [-34, 0, 0], text: `Screws to the case and holds the card's weight. It covers ${slots} slot${slots > 1 ? 's' : ''}, and its openings let air out.`, s: [{ ...poly('metal', -2.4, 1.2, [[0, y0], [W, y0], [W, y0 + H], [0, y0 + H]], [...ports, ...vents]), axis: 'x' }] }; };

const mirror = (L, p) => p.map(([x, z]) => [L - x, z]).reverse();
// A line drawn as a flat strip, k wide.
const strip = (m, y, h, k, [ax, az], [bx, bz]) => { const n = Math.hypot(bx - ax, bz - az), dx = (-(bz - az) / n) * k / 2, dz = ((bx - ax) / n) * k / 2; return poly(m, y, h, [[ax + dx, az + dz], [bx + dx, bz + dz], [bx - dx, bz - dz], [ax - dx, az - dz]]); };
const plate = (L, W, c) => [[c, 0], [L - c, 0], [L, c], [L, W - c], [L - c, W], [c, W], [0, W - c], [0, c]];
const shortName = (m) => (m.name ?? m.chip).replace(/GeForce |NVIDIA | Laptop GPU| Generation| Blackwell/g, '');

function card(m) {
  const [L, W, T] = m.size, lp = W < 80, slots = Math.max(1, Math.round(T / 20)), flow = m.form === 'flow', founders = flow || m.fe;
  const bl = m.boardL ?? L * 0.92, pkg = Math.min(m.pkg, W * 0.58), cx = flow ? L / 2 : Math.min(bl * 0.47, bl - 70), cz = W * 0.45;
  const start = flow ? (L - bl) / 2 : 0, finger = lp || m.lanes === 8 ? 45 : 85, plugX = flow ? cx : bl - 14;
  const parts = boardParts(m, { cx, cz, pkg, x0: start, L: start + bl, W, keep: [...(flow ? [] : [[8, W / 2, 22, W]]), ...(m.watts > 75 ? [[plugX, 5, 24, 14]] : [])] });
  parts.unshift(pcb(bl, W, { s: [box('board', [[start + bl / 2, 0, W / 2, bl, 1.6, W - 4]])], ...(flow && { text: 'A short, dense board in the middle of the card. NVIDIA moved the display outputs and the PCIe connector onto separate small boards so that both ends of the cooler are open to air.' }) }));
  const pins = range(Math.floor(finger / 1.8)).map((i) => 60.9 + i * 1.8).filter((x) => x < 71 || x > 74);
  parts.push({ id: 'pcie', name: 'PCI Express connector', basis: 'typical', move: [0, 0, 26], text: `The gold-plated contacts that plug into the computer. This card uses ${m.lanes ?? 16} lanes of PCI Express ${m.pcie}. The slot itself can supply up to 75 W.`, s: [box('board', [[66, 0, W + 2, 11, 1.5, 9], [60 + (finger + 14) / 2, 0, W + 2, finger - 14, 1.5, 9]]), box('gold', pins.map((x) => [x, 0, W + 2.6, 1.1, 1.8, 7]))] });
  const portZ = range(4).map((i) => W * (0.2 + i * 0.2)), portD = lp ? 9 : 15;
  if (m.outputs !== 0) parts.push({ id: 'ports', name: 'Display outputs', basis: 'typical', move: [-20, 6, 0], text: `${m.outputs ?? 'Three DisplayPort sockets and one HDMI'}. The GPU's display engine sends finished frames here.`, s: [box('metal', portZ.map((z) => [7, 4, z, 16, 5.6, portD])), box('plastic', portZ.map((z) => [-0.8, 4, z, 1, 3.8, portD - 2.4]))] });
  if (m.watts > 75) parts.push({ id: 'power-in', name: 'Power connector', basis: 'typical', to: 'power', move: [20, 10, -16], text: `Brings 12 V from the power supply. At ${m.watts} W that would be ${(m.watts / 12).toFixed(0)} A if it all came through here, before conversion to about one volt.`, s: [box('plastic', [[plugX, 5.6, 5, 20, 9, 10]]), box('gold', range(6).flatMap((i) => [4, 7.4].map((y) => [plugX - 7.5 + i * 3, y, -0.1, 1.6, 1.6, 0.6])))] });

  const low = 4, finH = Math.max(6, T - 28), finTop = low + 6 + finH, top = finTop + 1.5, lid = 4.5;
  parts.push({ id: 'coldplate', name: m.watts > 280 && !lp ? 'Vapor chamber' : 'Cold plate', basis: 'typical', move: [0, 72, 0], text: m.watts > 280 && !lp ? 'A flat sealed box with a little liquid inside. Liquid boils over the hot chip, and the vapor carries heat to every corner, condenses and soaks back through a wick.' : 'A block of copper pressed onto the chip. It spreads heat sideways before passing it to the fins.', s: [box('copper', [[cx, low + 2, cz, pkg * (n16(m) ? 2 : 1.7), 3, Math.min(W - 10, pkg * 1.7)]])] });
  const passive = m.form === 'passive', blower = m.form === 'blower', x0 = 6, x1 = L - 6, finX1 = blower ? L - 78 : x1, nf = Math.min(150, Math.floor((x1 - x0) / 2.1));
  if (!lp) parts.push({ id: 'pipes', name: 'Heat pipes', basis: 'typical', move: [0, 92, 0], text: 'Sealed copper tubes that work the same way as a vapor chamber. They carry heat from above the chip to fins that would otherwise stay cool.', s: range(4).map((i) => pipe('copper', 2.8, [[cx - 20, low + 5, cz + (i - 1.5) * 11], [cx + 10, low + 5, cz + (i - 1.5) * 11], [cx + (finX1 - cx) * 0.45, low + 9, cz + (i - 1.5) * 15], [finX1 - 8, low + 9, cz + (i - 1.5) * 18]])) });
  parts.push({ id: 'fins', name: 'Fins', basis: 'typical', move: [0, 124, 0], text: `Thin metal sheets that exist to have surface area. Air conducts heat badly, so ${m.watts} W needs a great deal of metal touching a great deal of air.`,
    s: [passive || blower || lp ? box('fin', range(Math.floor((W - 12) / 2.2)).map((i) => [(x0 + finX1) / 2, low + 6 + finH / 2, 6.5 + i * 2.2, finX1 - x0, finH, 0.6])) : box(founders ? 'findark' : 'fin', range(nf).map((i) => [x0 + ((x1 - x0) * (i + 0.5)) / nf, low + 6 + finH / 2, W / 2, 0.6, finH, W - 9]))] });

  const name = shortName(m), wall = (z) => [L / 2, (top - 3) / 2, z, L - 3, top + 3, 1.6];
  const nFans = lp || blower ? 1 : m.fans ?? (!founders && L >= 290 ? 3 : 2), R = blower ? 33 : Math.min(W * (lp ? 0.4 : 0.43), L / (2 * nFans) - 4);
  const xs = blower ? [L - 40] : lp ? [L * 0.62] : founders ? [L * 0.235, L * 0.765] : range(nFans).map((i) => (L * (i + 0.5)) / nFans);
  const hole = (x) => [x, W / 2, R + 1.5], fan = (x, y = top + 1.5, down) => ({ k: 'fan', m: 'dark', x, y, z: W / 2, r: R, h: 7, down });
  let shroud;
  if (passive) shroud = [poly('shell', top, 2, plate(L, W, 1.5)), box('shell', [wall(0.8), wall(W - 0.8)]), ...(lp ? [] : range(9).map((i) => strip('dark', top + 2, 0.5, 2, [L * 0.62 + i * 8, W * 0.12], [L * 0.54 + i * 8, W * 0.88]))), label('letter', name, L * 0.32, W * 0.2, [[L * 0.26, top + 2.1, W / 2]])];
  else if (blower) shroud = [poly('shell', top, lid, plate(L, W, 3), [hole(xs[0])]), box('shell', [wall(0.8), wall(W - 0.8)]), strip('metal', top + lid, 0.5, 1.6, [L * 0.56, 3], [L * 0.66, W - 3]), strip('metal', top + lid, 0.5, 1.6, [L * 0.6, 3], [L * 0.7, W - 3]), label('letter', name, L * 0.4, W * 0.2, [[L * 0.29, top + lid + 0.1, W / 2]])];
  else if (founders) {
    // Two panels that meet in an X, with fins showing above and below the crossing.
    const a = L * 0.36, b = L * 0.485, left = [[4, 0], [a, 0], [b, W / 2], [a, W], [4, W], [0, W - 4], [0, 4]], y = top + lid - 1;
    const cross = (f) => [strip('metal', y, 1.8, 4, f([a, 1]), f([L / 2, W / 2])), strip('metal', y, 1.8, 4, f([L / 2, W / 2]), f([a, W - 1]))], flip = ([x, z]) => [L - x, z];
    shroud = [poly('shell', top, lid, left, [hole(xs[0])]), poly('shell', top, lid, mirror(L, left), [hole(xs[1])]), ...cross((p) => p), ...cross(flip), box('metal', [[L / 2, top + lid / 2, 0.6, L - 4, lid + 1, 2.4], [L / 2, top + lid / 2, W - 0.6, L - 4, lid + 1, 2.4], [L - 0.6, (top + lid - 5) / 2, W / 2, 2.4, top + lid + 5, W - 2]]), poly('shell', top - 1, 2, [[L * 0.42, W - 2], [L * 0.58, W - 2], [L * 0.525, W * 0.68], [L * 0.475, W * 0.68]]), label('letter', name, L * 0.11, W * 0.1, [[L / 2, top + 1.1, W * 0.87]])];
  } else {
    const cuts = xs.slice(1).map((x, i) => (x + xs[i]) / 2), bars = lp ? [] : cuts.flatMap((x) => [-3, 3].map((o) => strip('metal', top + lid, 0.5, 1.4, [x - 13 + o, 4], [x - 3 + o, W * 0.2])));
    shroud = [poly('shell', top, lid, plate(L, W, lp ? 3 : 9), xs.map(hole)), box('shell', [[L / 2, top - 5, 1, L - 16, 11, 1.8], [L / 2, top - 5, W - 1, L - 16, 11, 1.8]]), ...bars, ...(lp ? [label('letter', name, L * 0.3, W * 0.2, [[L * 0.2, top + lid + 0.1, W / 2]])] : [label('letter', name, L * 0.13, W * 0.075, [[cuts[0], top + lid + 0.1, W * 0.935]])])];
  }
  parts.push({ id: 'shroud', name: passive ? 'Shroud' : 'Shroud and frame', basis: 'typical', move: [0, passive ? 168 : 156, 0], text: passive ? 'A duct, and nothing more. This card has no fans: the server blows air in at one end and out through the bracket.' : 'Guides the air through the fins and holds the cooler together.', s: shroud });
  if (!passive) parts.push({ id: 'fans', name: blower ? 'Blower fan' : nFans > 1 ? `${nFans} fans` : 'Fan', basis: 'typical', move: [0, 190, 0], text: blower ? 'Draws air in and pushes it along the whole card and out of the bracket, so the heat leaves the case. That matters when several cards sit side by side.' : flow ? 'Both fans push air straight through the card, because the board between them is short enough to leave the ends open.' : m.fe ? 'One faces the fins over the board. The other is on the reverse side at the far end, past the end of the board, and pulls air straight through.' : 'They push air down into the fins. Some leaves through the back of the card where no board blocks it.', s: xs.map((x, i) => (m.fe && i === 1 ? fan(x, top - 2, true) : fan(x))) });
  const open = flow ? xs.map(hole) : m.fe ? [hole(xs[1])] : !lp && !passive && !blower && bl < L * 0.85 ? [[L * 0.92, W / 2, L * 0.1, W * 0.6]] : [];
  parts.push({ id: 'backplate', name: 'Backplate', basis: 'typical', move: [0, -60, 0], text: `Stiffens the card against the weight of its cooler and protects the parts on the rear of the board.${open.length ? ' The openings let air pass straight through.' : ''}`, s: [poly('shell', -5.6, 1.6, plate(L, W, 4), open)] });
  parts.push(bracket(W, slots, m.outputs === 0 ? [] : portZ.map((z) => [z, 4, portD + 1, 6.6])));
  return { id: 'board', title: m.boardTitle ?? 'The card', scale: m.scale, note: 'Built from the published chip, memory and power figures. NVIDIA does not publish board drawings, so placement is typical and the card size is approximate.', parts };
}
const n16 = (m) => (m.mem?.chips ?? 0) >= 12;

/* RTX 4090: the outline, board image and part positions come from the photograph */
function card4090(m) {
  const { mm, w, h, outline, rects: R } = photoBoard, base = card({ ...m, form: 'fan', fe: true, phases: 20, boardL: 200 });
  const B = (list, y, t) => list.map(([a, b, c, d]) => [((a + c) / 2) * mm, y + t / 2, ((b + d) / 2) * mm, (c - a) * mm - 0.3, t, (d - b) * mm - 0.3]);
  const g = R.gpu[0], cx = ((g[0] + g[2]) / 2) * mm, cz = ((g[1] + g[3]) / 2) * mm, k = (g[2] - g[0]) * mm;
  const own = [
    { id: 'pcb', name: 'Circuit board', basis: 'photo', move: [0, 0, 0], text: 'The outline and surface come from the photo, with the parts you can lift painted out. The V-shaped cut on the right lets the second fan blow straight through the card.', s: [{ k: 'poly', m: 'board', p: outline.map(([x, y]) => [x * mm, y * mm]), y: -0.8, h: 1.6, tex: '/models/4090-board-bare.avif', size: [w * mm, h * mm], holes: [] }] },
    { id: 'gpu', name: 'AD102 package', basis: 'photo', to: 'package', move: [0, 36, 0], text: 'The GPU: a 608.5 mm² piece of silicon, face down on its own small circuit board, inside a metal frame that keeps it flat.', s: [box('substrate', [[cx, 1.6, cz, k, 1.6, k]]), box('metal', [[cx, 2.9, cz - k * 0.44, k, 1, k * 0.12], [cx, 2.9, cz + k * 0.44, k, 1, k * 0.12], [cx - k * 0.44, 2.9, cz, k * 0.12, 1, k * 0.76], [cx + k * 0.44, 2.9, cz, k * 0.12, 1, k * 0.76]]), box('silicon', [[cx, 2.9, cz, 23, 1, 26.4]]), label('mark', 'AD102', 15, 5, [[cx, 3.45, cz]])] },
    { id: 'memory', name: '12 GDDR6X memory chips', basis: 'photo', to: 'memory', move: [0, 24, 0], text: 'Twelve chips of 2 GB, each with its own 32-bit connection to the GPU. The two empty footprints beside them suggest the board was designed with room to spare.', s: [box('chip', B(R.mem, 0.8, 1.2))] },
    { id: 'inductors', name: '20 GPU inductors', basis: 'photo', to: 'power', move: [0, 18, 0], text: 'One for each GPU power phase: twelve on the left and eight on the right. The marking R22 reads as 0.22 microhenries.', s: [box('ferrite', B(R.ind, 0.8, 4))] },
    { id: 'indmem', name: '3 memory inductors', basis: 'photo', to: 'power', move: [0, 28, 0], text: 'Memory runs at a different voltage from the GPU, so it has its own three phases.', s: [box('ferrite', B(R.indmem, 0.8, 4))] },
    { id: 'stages', name: '20 power stages', basis: 'photo', to: 'power', move: [0, 11, 0], text: 'Each holds a pair of transistors and their driver. They chop 12 V into pulses that the inductor beside them smooths out.', s: [box('chip', B(R.stage, 0.8, 0.8))] },
    { id: 'indin', name: 'Input inductors', basis: 'photo', to: 'power', move: [0, 24, 0], text: 'Two inductors at the supply. They stop the switching noise of the card from travelling back up the power cable.', s: [box('ferrite', B(R.indin, 0.8, 4))] },
    { id: 'caps', name: '13 bulk capacitors', basis: 'photo', to: 'power', move: [0, 14, 0], text: 'Marked 180 microfarads, 16 V. They supply sudden bursts of current that the cable is too slow to deliver.', s: [cyl('metal', R.cap.map(([a, b, c, d]) => [((a + c) / 2) * mm, 4, ((b + d) / 2) * mm, ((c - a) / 2) * mm, 6.5]))] },
    { id: 'power-in', name: '16-pin power connector', basis: 'photo', to: 'power', move: [22, 10, -14], text: 'Six pins bring 12 V, six return it, and four small ones tell the card how much the cable can supply. At 450 W the total is 37.5 A.', s: [box('plastic', B(R.conn, 0.8, 9))] },
    { id: 'ports', name: 'Display outputs', basis: 'photo', move: [-22, 6, 0], text: 'Three DisplayPort sockets and one HDMI.', s: [box('metal', B([...R.port, ...R.hdmi], 0.8, 5.5))] },
  ];
  const ids = new Set(own.map((p) => p.id));
  // The photo is not square to the card edge, so the drawn cooler is moved to sit over the photographed GPU.
  const c0 = base.parts.find((p) => p.id === 'gpu').s[0].i[0], dx = cx - c0[0], dz = cz - c0[2];
  const move = (s) => s.k === 'box' || s.k === 'cyl' ? { ...s, i: s.i.map(([x, y, z, ...r]) => [x + dx, y, z + dz, ...r]) } : { ...s, p: s.p.map(([x, y, z]) => [x + dx, y, z + dz]) };
  const over = base.parts.filter((p) => !ids.has(p.id) && p.id !== 'pcie' && p.id !== 'small').map((p) => p.id === 'coldplate' || p.id === 'pipes' || p.id === 'backcaps' ? { ...p, s: p.s.map(move) } : p);
  const fans = over.find((p) => p.id === 'fans'); fans.name = '2 fans'; fans.text = 'One blows into the fins over the board and out of the bracket. The other sits past the end of the board, so its air goes straight through the card.';
  return { ...base, title: 'The card', scale: '305 × 136 mm', note: 'Board outline, surface and part positions are measured from the photo. The cooler, bracket and backplate above and below it are drawn from published measurements.', parts: [...own, ...over] };
}

/* Data center module */
function sxm(m) {
  const L = Math.max(140, m.pkg + 88), W = 78 * 1.25, parts = boardParts({ ...m, mem: null, dieMM: [10, 10] }, { cx: L / 2, cz: W / 2, pkg: m.pkg, L, W }).filter((p) => p.id !== 'gpu' && p.id !== 'caps');
  const pk = packageParts(m, 1);
  parts.unshift(pcb(L, W), { id: 'gpu', name: `${m.chip} package`, basis: 'typical', to: 'package', move: [0, 30, 0], text: `The GPU and its ${m.hbm.stacks} memory stacks share one package, so no memory chips are needed on the board.`, s: pk.map((s) => ({ ...s, i: s.i.map(([x, y, z, ...r]) => [x + L / 2, y + 1.6, z + W / 2, ...r]) })) });
  parts.push({ id: 'mezz', name: 'Mezzanine connectors', basis: 'typical', move: [0, -28, 0], text: `The module has no edge connector. It presses down onto these high-density sockets, which carry power, PCI Express and ${m.nvlink ?? 'NVLink'}.`, s: [box('plastic', [[22, -4, W / 2, 14, 6, W * 0.72], [L - 22, -4, W / 2, 14, 6, W * 0.72]])] });
  parts.push(...(m.liquid ? [{ id: 'cold', name: 'Liquid cold plate', basis: 'typical', move: [0, 66, 0], text: `Liquid runs through fine channels in a copper block. It carries far more heat than the same volume of air, which is how ${m.watts} W fits in a thin tray.`, s: [box('copper', [[L / 2, 10, W / 2, L * 0.86, 8, W * 0.9]]), pipe('metal', 4, [[L * 0.3, 14, W / 2], [L * 0.3, 26, W / 2], [L * 0.3, 28, -14]]), pipe('metal', 4, [[L * 0.7, 14, W / 2], [L * 0.7, 26, W / 2], [L * 0.7, 28, -14]])] }]
    : [{ id: 'cold', name: 'Heatsink base', basis: 'typical', move: [0, 80, 0], text: 'Presses on the package and spreads its heat across the whole heatsink.', s: [box('copper', [[L / 2, 9, W / 2, L * 0.94, 5, W * 0.94]])] },
      { id: 'fins', name: 'Heatsink fins', basis: 'typical', move: [0, 130, 0], text: `A tall stack, far bigger than the module, because all ${m.watts} W has to leave through air blown by the server's fans.`, s: [box('fin', range(Math.floor((L - 8) / 2.6)).map((i) => [5.3 + i * 2.6, 50, W / 2, 0.7, 76, W * 0.94]))] }]));
  return { id: 'board', title: 'The module', note: 'The number of memory stacks and dies is published. NVIDIA does not publish the module layout, so placement and proportions are illustrative.', parts };
}

/* Two GPUs and a CPU on one board */
function superchip(m) {
  const L = 300, W = 190, s = m.superchip, pk = packageParts(m, 1), at = (x, z) => pk.map((q) => ({ ...q, i: q.i.map(([a, b, c, ...r]) => [a + x, b + 1.6, c + z, ...r]) }));
  const parts = [
    pcb(L, W),
    { id: 'gpu', name: `2 × ${m.chipShort} GPU`, basis: 'spec', to: 'package', move: [0, 32, 0], text: `Two GPU packages, each with two large dies and ${m.hbm.stacks} memory stacks. Software sees two GPUs.`, s: [...at(75, 58), ...at(225, 58)] },
    { id: 'cpu', name: `${s.cpu} CPU`, basis: 'spec', move: [0, 40, 0], text: s.cpuText, s: [box('substrate', [[150, 1.8, 138, 62, 2, 52]]), box('silicon', [[150, 3.6, 138, 34, 1.6, 28]]), box('metal', rim(150, 3.4, 138, 62, 52, 4, 1.6)), label('mark', s.cpu, 18, 6, [[150, 4.45, 138]])] },
    { id: 'lpddr', name: 'CPU memory', basis: 'typical', move: [0, 24, 0], text: 'Low-power LPDDR5X memory for the CPU. The GPUs can read it directly over the chip-to-chip link. The number of chips drawn is illustrative.', s: [box('chip', [...grid(2, 4, 94, 138, 18, 13, (x, z) => [x, 1.6, z, 15, 1.6, 11]), ...grid(2, 4, 206, 138, 18, 13, (x, z) => [x, 1.6, z, 15, 1.6, 11])])] },
    { id: 'c2c', name: 'NVLink-C2C', basis: 'spec', move: [0, 15, 0], text: s.c2c, s: [pipe('gold', 1.6, [[130, 2.5, 116], [112, 2.5, 104], [96, 2.5, 90]]), pipe('gold', 1.6, [[170, 2.5, 116], [188, 2.5, 104], [204, 2.5, 90]])] },
    { id: 'inductors', name: 'Power phases', basis: 'typical', to: 'power', move: [0, 18, 0], text: 'Rows of converters surround each package, because hundreds of amps should travel as short a distance as possible. The number drawn is illustrative.', s: [box('ferrite', [...grid(12, 1, 75, 10, 9.5, 9, (x, z) => [x, 3, z, 8, 4.4, 11]), ...grid(12, 1, 225, 10, 9.5, 9, (x, z) => [x, 3, z, 8, 4.4, 11]), ...grid(1, 8, 12, 58, 9, 10, (x, z) => [x, 3, z, 11, 4.4, 8]), ...grid(1, 8, 288, 58, 9, 10, (x, z) => [x, 3, z, 11, 4.4, 8])])] },
    { id: 'cold', name: 'Cold plates', basis: 'typical', move: [0, 74, 0], text: 'Liquid-cooled copper blocks cover all three processors. The tray needs no heatsink towers, so it can be very thin.', s: [box('copper', [[75, 12, 58, 104, 7, 84], [225, 12, 58, 104, 7, 84], [150, 12, 138, 70, 7, 58]]), pipe('metal', 4, [[75, 15, 58], [75, 24, 58], [150, 26, 58], [225, 24, 58], [225, 15, 58]]), pipe('metal', 4, [[150, 15, 138], [150, 26, 138], [150, 28, 204]])] },
    { id: 'conn', name: 'Edge connectors', basis: 'typical', move: [0, 0, -34], text: 'Join the board to the NVLink spine at the back of the rack, to the network and to power.', s: [box('plastic', range(6).map((i) => [40 + i * 44, 4, -5, 30, 8, 10]))] },
  ];
  parts.push(small(parts, 0, L, W, [], 700));
  return { id: 'board', title: 'The superchip board', note: 'The two GPUs, the CPU and their links are published. The placement of parts is illustrative.', parts };
}

/* CPU and GPU in one package with shared memory: Jetson and DGX Spark */
function soc(m) {
  const [L, W] = m.size, cx = L / 2, cz = W * 0.46, k = m.pkg, n = m.mem.chips, half = n / 2;
  const parts = [
    pcb(L, W),
    { id: 'gpu', name: `${m.chip} processor`, basis: 'spec', to: 'package', move: [0, 28, 0], text: `One package holds the CPU cores and the GPU. They share the same memory, so nothing has to be copied between them.`, s: [box('substrate', [[cx, 1.8, cz, k, 2, k]]), box('metal', rim(cx, 3.4, cz, k, k, k * 0.08, 1.6)), label('mark', m.dies === 2 ? '' : m.chip, k * 0.34, 4, [[cx, 4.06, cz]]), box('silicon', m.dies === 2 ? [[cx - k * 0.2, 3.4, cz, k * 0.34, 1.2, k * 0.6], [cx + k * 0.18, 3.4, cz, k * 0.38, 1.2, k * 0.6]] : [[cx, 3.4, cz, k * 0.55, 1.2, k * 0.6]])] },
    { id: 'memory', name: `${m.mem.type} memory`, basis: 'typical', to: 'memory', move: [0, 20, 0], text: `${m.mem.gb} GB on a ${m.mem.bus}-bit bus, shared by the CPU and the GPU. ${MEMORY[m.mem.type]}`, s: [box('chip', [...grid(1, half, cx - k / 2 - 10, cz, 1, 14.5, (x, z) => [x, 1.6, z, 14, 1.4, 12.5]), ...grid(1, half, cx + k / 2 + 10, cz, 1, 14.5, (x, z) => [x, 1.6, z, 14, 1.4, 12.5])])] },
    { id: 'inductors', name: 'Power phases', basis: 'typical', to: 'power', move: [0, 14, 0], text: 'Convert the input supply to the low voltages the processor needs.', s: [box('ferrite', grid(Math.floor((L - 16) / 10), 1, cx, 7, 9.6, 1, (x, z) => [x, 2.8, z, 7.6, 4, 7]))] },
    { id: 'conn', name: m.connector ?? 'Module connector', basis: 'typical', move: [0, -20, 0], text: m.connectorText ?? 'The module plugs into a carrier board made by whoever builds the robot or machine. Power, cameras, storage and networking all pass through here.', s: [box('plastic', [[cx, -3.6, W - 9, L * 0.74, 5.6, 11]])] },
    { id: 'plate', name: 'Thermal plate', basis: 'typical', move: [0, 62, 0], text: `Spreads up to ${m.watts} W to a heatsink and fan, or to the metal body of the machine.`, s: [box('metal', [[cx, 7.4, W / 2, L, 4, W]])] },
    { id: 'fins', name: 'Heatsink', basis: 'typical', move: [0, 98, 0], text: 'Adds surface area so air can take the heat away.', s: [box('fin', range(Math.floor(L / 3)).map((i) => [1.5 + i * 3, 19, W / 2, 0.8, 18, W]))] },
  ];
  parts.push(small(parts, 0, L, W, [], 420));
  return { id: 'board', title: m.boardTitle ?? 'The module', scale: m.size[2] ? `${L} × ${W} mm` : undefined, note: 'Core counts, memory size and bus width are published. The part placement and the number of memory chips drawn are illustrative.', parts };
}

/* Laptop: soldered to the motherboard and cooled by shared pipes */
function laptop(m) {
  const L = 250, W = 120, parts = boardParts(m, { cx: 125, cz: 62, pkg: m.pkg, L, W });
  parts.unshift(pcb(L, W, { name: 'Part of the motherboard', text: 'A laptop GPU has no card. The chip and its memory are soldered straight to the computer’s main board, so they cannot be swapped.' }));
  parts.push({ id: 'coldplate', name: 'Cold plate', basis: 'typical', move: [0, 40, 0], text: 'A thin copper plate over the GPU and its memory. Some laptops use a vapor chamber here.', s: [box('copper', [[125, 5, 62, 74, 2, 66]]), label('plastic', shortName(m), 46, 8, [[125, 6.06, 88]])] });
  parts.push({ id: 'pipes', name: 'Flattened heat pipes', basis: 'typical', move: [0, 52, 0], text: 'They carry heat sideways to the edges of the laptop, because there is no height for fins above the chip. The CPU often shares them.', s: [-14, 0, 14].map((o) => pipe('copper', 2.6, [[6, 7.5, -8 + o * 0.35], [48, 7.5, -8 + o * 0.35], [78, 7.5, 16 + o * 0.6], [100, 7.5, 62 + o], [150, 7.5, 62 + o], [172, 7.5, 16 + o * 0.6], [202, 7.5, -8 + o * 0.35], [244, 7.5, -8 + o * 0.35]], 0.5)) });
  parts.push({ id: 'fins', name: 'Fin stacks', basis: 'typical', move: [0, 46, -26], text: 'Small radiators at the vents.', s: [box('fin', [...range(26).map((i) => [2 + i * 2, 6, -8, 0.5, 12, 18]), ...range(26).map((i) => [198 + i * 2, 6, -8, 0.5, 12, 18])])] });
  parts.push({ id: 'fans', name: 'Blower fans', basis: 'typical', move: [0, 30, 40], text: 'Thin fans that pull air in through the base and push it out through the fins. How much power they can remove decides how fast this GPU may run.', s: [{ k: 'fan', m: 'dark', x: 28, y: 6, z: 34, r: 24, h: 8 }, { k: 'fan', m: 'dark', x: 222, y: 6, z: 34, r: 24, h: 8 }] });
  return { id: 'board', title: 'In the laptop', note: 'Every laptop maker designs its own board and cooling. This is a typical arrangement built from the published chip and memory counts.', parts };
}

const rim = (x, y, z, w, d, t, h) => [[x, y, z - (d - t) / 2, w, h, t], [x, y, z + (d - t) / 2, w, h, t], [x - (w - t) / 2, y, z, t, h, d - 2 * t], [x + (w - t) / 2, y, z, t, h, d - 2 * t]];

/* The package. Also used, simplified, on the module boards. */
function packageParts(m) {
  const k = m.pkg, [dw, dd] = dieSize(m), two = m.dies === 2, x = two ? [-(dw / 2 + 0.3), dw / 2 + 0.3] : [0], edge = two ? dw + 0.3 : dw / 2;
  const per = (m.hbm.stacks + (m.hbm.dead ?? 0)) / 2, hz = (i) => (i - (per - 1) / 2) * Math.min(12, (dd + 8) / per + 0.6);
  return [box('substrate', [[0, 0, 0, k, 1.8, k * 0.9]]), box('interposer', [[0, 1.2, 0, edge * 2 + 24, 0.5, Math.max(dd, per * 12) + 3]]), box('silicon', x.map((a) => [a, 2, 0, dw, 1.1, dd])),
    box('hbm', [-1, 1].flatMap((s) => range(per).map((i) => [s * (edge + 6.4), 2, hz(i), 10.4, 1.1, Math.min(10.6, (dd + 8) / per - 0.4)]))), box('metal', rim(0, 1.7, 0, k, k * 0.9, 4, 1.6))];
}

function packageScene(m) {
  const k = m.pkg, [dw, dd] = dieSize(m), parts = [];
  const nb = Math.min(30, Math.floor(k / 1.7)), pitch = (k - 3) / nb;
  const hbm = m.hbm, depth = hbm ? k * 0.9 : k;
  parts.push({ id: 'balls', name: 'Solder connections', basis: 'typical', move: [0, -14, 0], text: 'Join the package to the board. A large share of them carry only power and ground. NVIDIA does not publish the count, so the number drawn is illustrative.', s: [cyl('metal', grid(nb, Math.floor(nb * (depth / k)), 0, 0, pitch, pitch, (x, z) => [x, -1.6, z, pitch * 0.3, 0.9]))] });
  parts.push({ id: 'substrate', name: 'Substrate', basis: 'typical', move: [0, 0, 0], text: 'A miniature circuit board. It spreads thousands of microscopic contacts out until they are coarse enough for an ordinary board.', s: [box('substrate', [[0, 0, 0, k, 2, depth]])] });
  parts.push({ id: 'capacitors', name: 'Package capacitors', basis: 'typical', move: [0, 6, 0], text: 'Charge stored millimetres from the silicon, for the fastest changes in demand.', s: [box('ceramic', [...grid(12, 1, 0, -depth * 0.37, k * 0.055, 1, (x, z) => [x, 1.4, z, 1.6, 0.8, 0.9]), ...grid(12, 1, 0, depth * 0.37, k * 0.055, 1, (x, z) => [x, 1.4, z, 1.6, 0.8, 0.9])])] });
  parts.push({ id: 'frame', name: 'Stiffener', basis: 'typical', move: [0, 38, 0], text: 'Silicon and substrate expand by different amounts when hot. This metal frame stops the package from bowing and cracking its joints.', s: [box('metal', [[0, 2.1, -depth * 0.46, k, 1.8, depth * 0.08], [0, 2.1, depth * 0.46, k, 1.8, depth * 0.08], [-k * 0.46, 2.1, 0, k * 0.08, 1.8, depth * 0.84], [k * 0.46, 2.1, 0, k * 0.08, 1.8, depth * 0.84]])] });
  if (hbm) {
    const s = packageParts(m), two = m.dies === 2, total = hbm.stacks + (hbm.dead ?? 0), stacks = s[3].i, live = stacks.slice(0, hbm.stacks), dead = stacks.slice(hbm.stacks);
    const ip = s[1].i[0];
    parts.push({ id: 'bumps', name: 'Bumps and vias', basis: 'typical', move: [0, 6, 0], text: 'Connect the interposer to the substrate. Power comes up through them and outside signals go down.', s: [cyl('metal', grid(24, 18, 0, 0, ip[3] / 25, ip[5] / 19, (x, z) => [x, 1.2, z, 0.5, 0.5]))] });
    parts.push({ id: 'interposer', name: 'Interposer', basis: 'typical', move: [0, 13, 0], text: `A layer that exists only to hold wires. It is made with chip-making tools, so it can fit the ${(hbm.bus ?? total * 1024).toLocaleString('en-US')} data connections between the GPU and its memory.`, s: [box('interposer', [[0, 1.9, 0, ip[3], 0.7, ip[5]]])] });
    parts.push({ id: 'die', name: two ? 'Two GPU dies' : `${m.chip} die`, basis: 'spec', to: 'die', move: [0, 24, 0], text: two ? `Each die is about as large as a lithography machine can print. To go further, NVIDIA joined two. ${m.dieLink}` : `${m.area} mm² of silicon, face down. This is close to the largest chip that can be printed in one piece.`, s: [box('silicon', s[2].i.map(([x, , z, w, , d]) => [x, 3, z, w, 1.4, d]))] });
    if (two) parts.push({ id: 'link', name: 'Die-to-die link', basis: 'spec', move: [0, 30, 0], text: m.dieLink, s: [box('gold', [[0, 3.8, 0, 2.6, 0.3, dd * 0.86]])] });
    parts.push({ id: 'hbm', name: `${hbm.stacks} ${hbm.type} stacks`, basis: 'spec', to: 'memory', move: [0, 24, 0], text: `Each is a tower of memory dies${hbm.per ? ` holding ${hbm.per} GB` : ''}. They sit millimetres from the GPU, so they can use thousands of slow, efficient wires in place of a few fast ones.`, s: [box('hbm', live.map(([x, , z, w, , d]) => [x, 3, z, w, 1.4, d]))] });
    if (dead.length) parts.push({ id: 'dummy', name: 'Unused position', basis: 'spec', move: [0, 24, 0], text: hbm.deadText ?? 'A blank piece of silicon in the sixth memory position. It keeps the package level and evenly stressed.', s: [box('off', dead.map(([x, , z, w, , d]) => [x, 3, z, w, 1.4, d]))] });
  } else {
    const dies = m.form === 'soc' && m.dies === 2 ? [[-k * 0.2, k * 0.34], [k * 0.18, k * 0.38]] : [[0, m.form === 'soc' ? k * 0.55 : dw]], d = m.form === 'soc' ? k * 0.6 : dd;
    parts.push({ id: 'bumps', name: 'Solder bumps', basis: 'typical', move: [0, 8, 0], text: 'Thousands of microscopic bumps cover the face of the chip. Using the whole face gives power many short paths. Far fewer are drawn than exist.', s: dies.map(([x, w]) => cyl('metal', grid(Math.floor(w / 1.3), Math.floor(d / 1.3), x, 0, 1.25, 1.25, (a, z) => [a, 1.25, z, 0.32, 0.5]))) });
    parts.push({ id: 'underfill', name: 'Underfill', basis: 'typical', move: [0, 13, 0], text: 'A resin that fills the space between the bumps and shares out the stress each time the chip heats and cools.', s: [box('resin', dies.map(([x, w]) => [x, 1.35, 0, w + 1.6, 0.35, d + 1.6]))] });
    parts.push({ id: 'die', name: m.form === 'soc' ? (m.dies === 2 ? 'CPU and GPU dies' : 'Processor die') : `${m.chip} die`, basis: 'spec', to: 'die', move: [0, 24, 0], text: m.form === 'soc' ? 'Contains the CPU cores, the GPU, and the memory and camera interfaces. NVIDIA does not give the die size on its product page, so the size here is illustrative.' : `${m.area} mm² of silicon with ${m.transistors} billion transistors. It is mounted face down, so the side you see is the polished back.`, s: [box('silicon', dies.map(([x, w]) => [x, 2.3, 0, w, 1.4, d]))] });
  }
  return { id: 'package', title: 'The chip package', note: 'Die size and memory stack counts follow the published figures. Bumps, balls and substrate are simplified.', parts };
}

/* The die, seen from the wiring side */
function dieScene(m) {
  const [w, d] = m.form === 'soc' ? [20, 18] : dieSize(m), S = 60 / Math.max(w, d), W = w * S, D = d * S, H = 2, two = m.dies === 2 && m.form !== 'soc';
  const on = [], off = [], raster = [], T = m.gpc;
  const tile = (list, x, z, a, b) => list.push([x, H / 2 + 0.9, z, a * 0.88, 1.8, b * 0.9]);
  const areaW = W * 0.8, half = D * 0.33, l2D = D * 0.12;
  const xs = two ? [-(W / 2 + 1.5), W / 2 + 1.5] : [0];
  if (T) {
    const cols = Math.ceil(T.n / 2), gw = areaW / cols;
    for (const g of range(T.n)) {
      const c = g % cols, top = g < cols, inRow = top ? cols : T.n - cols, gx = (c - (inRow - 1) / 2) * gw, z0 = (top ? -1 : 1) * (l2D / 2 + half / 2 + 0.6);
      raster.push([gx, H / 2 + 0.5, z0 + (top ? 1 : -1) * half * 0.44, gw * 0.9, 1, half * 0.09]);
      for (const t of range(T.t)) for (const s of [0, 1]) tile((T.off[g] ?? []).includes(t) ? off : on, gx + (t - (T.t - 1) / 2) * ((gw * 0.92) / T.t), z0 + (top ? -1 : 1) * half * 0.06 + (s - 0.5) * half * 0.42, (gw * 0.92) / T.t, half * 0.42);
    }
  } else {
    const per = m.sms / xs.length, cols = Math.ceil(Math.sqrt(per * 1.6)), rows = Math.ceil(per / cols);
    for (const x of xs) for (const i of range(per)) { const r = Math.floor(i / cols), top = r < Math.ceil(rows / 2), rr = Math.ceil(rows / 2); tile(on, x + ((i % cols) - (cols - 1) / 2) * (areaW / cols), top ? -(l2D / 2 + 0.6 + (rr - r - 0.5) * (half / rr)) : l2D / 2 + 0.6 + (r - rr + 0.5) * (half / rr), areaW / cols, half / rr); }
  }
  const mc = m.hbm ? m.hbm.stacks : m.mem.chips, side = Math.ceil(mc / 2);
  const mcs = range(mc).map((i) => { const left = i < side, n = left ? side : mc - side; return [(left ? -1 : 1) * ((two ? W + 1.5 : W / 2) - W * 0.03), H / 2 + 0.6, ((left ? i : i - side) - (n - 1) / 2) * ((D * 0.9) / n), W * 0.05, 1.2, ((D * 0.9) / n) * 0.88]; });
  const parts = [
    { id: 'base', name: 'Silicon', basis: 'spec', to: 'transistor', move: [0, 0, 0], text: `${m.transistors ? `${m.transistors} billion transistors${m.area ? ` on ${m.area} mm²` : ''}` : 'The transistor count is not on the product page'}. The transistors form a thin layer at the surface, with the wiring built up above them.`, s: [box('silicon', xs.map((x) => [x, 0, 0, W, H, D]))] },
    { id: 'sm', name: `${m.sms} streaming multiprocessors`, basis: 'spec', to: 'sm', move: [0, 16, 0], text: `The processors that do the work. ${T ? `They come in pairs, grouped into ${T.n} clusters. ` : ''}The chip is one good design copied ${m.sms} times.`, s: [box('on', on)] },
  ];
  if (off.length) parts.push({ id: 'off', name: `${off.length} disabled processors`, basis: 'spec', move: [0, 9, 0], text: 'Present in the silicon but switched off. Allowing a few dead blocks means many more chips can be sold. Which ones are off varies from chip to chip, so these positions are an example.', s: [box('off', off)] });
  if (T && !m.hbm) parts.push({ id: 'raster', name: `${T.n} raster engines`, basis: 'typical', move: [0, 22, 0], text: 'One in each cluster. It works out which pixels each triangle covers.', s: [box('gold', raster)] });
  parts.push({ id: 'l2', name: `L2 cache${m.l2 ? `, ${m.l2} MB` : ''}`, basis: 'spec', to: 'transistor', move: [0, 28, 0], text: `Shared by every processor. Data found here does not have to come from memory, which saves time and energy.${m.l2Full > m.l2 ? ` The full chip has ${m.l2Full} MB.` : ''}`, s: [box('metal', xs.map((x) => [x, H / 2 + 0.8, 0, areaW, 1.6, l2D]))] });
  parts.push({ id: 'mc', name: `${mc} memory interfaces`, basis: m.form === 'soc' ? 'typical' : 'spec', to: 'memory', move: [0, 12, 0], text: m.hbm ? 'One for each memory stack, placed along the edges nearest to them.' : m.form === 'soc' ? 'Drive the shared memory. The number of blocks drawn is illustrative.' : 'One 32-bit controller for each memory channel, placed at the edges where signals leave the chip.', s: [box('copper', mcs)] });
  parts.push({ id: 'front', name: 'Front end and PCI Express', basis: 'typical', move: [0, 12, -12], text: 'Receives commands from the computer and hands out work to the clusters in small batches.', s: [box('interposer', xs.map((x) => [x, H / 2 + 0.6, -D * 0.465, W * 0.78, 1.2, D * 0.05]))] });
  parts.push({ id: 'io', name: m.nvlink ?? 'Video and display engines', basis: 'typical', move: [0, 12, 12], text: m.nvlink ? `Direct links between GPUs, much faster than PCI Express. ${m.nvlinkText ?? ''}` : `Fixed circuits that encode and decode video and drive the screens. ${m.video ?? ''}`, s: [box('gold', xs.map((x) => [x, H / 2 + 0.6, D * 0.465, W * 0.78, 1.2, D * 0.05]))] });
  if (two) parts.push({ id: 'link', name: 'Die-to-die link', basis: 'spec', move: [0, 34, 0], text: m.dieLink, s: [box('gold', [[0, H / 2 + 0.3, 0, 5, 1, D * 0.8]])] });
  return { id: 'die', title: two ? 'The dies' : 'The die', note: 'Block counts are the published ones. Their positions follow NVIDIA’s block diagrams, not the true floor plan, which is not public.', parts };
}

function smScene(m) {
  const parts = [], q = [-1.5, -0.5, 0.5, 1.5].map((i) => i * 16);
  parts.push({ id: 'base', name: 'Silicon', basis: 'typical', to: 'transistor', move: [0, 0, 0], text: 'One processor, a tiny rectangle of the die. Four near-identical partitions sit side by side above shared memory.', s: [box('silicon', [[0, 0, 0, 66, 2, 62]])] });
  parts.push({ id: 'sched', name: 'Schedulers', basis: 'spec', move: [0, 26, 0], text: 'One for each partition. Every cycle it picks a group of 32 threads that is ready and issues one instruction to all of them. When a group waits for memory, another takes over.', s: [box('gold', q.map((x) => [x, 2, -27, 14, 2, 4]))] });
  parts.push({ id: 'reg', name: 'Register files', basis: 'spec', to: 'transistor', move: [0, 20, 0], text: '256 KB in total. They hold the live values of every waiting thread, which is what makes switching between them free.', s: [box('metal', q.map((x) => [x, 2, -21.5, 14, 2, 5]))] });
  parts.push({ id: 'cuda', name: m.perSM === null ? 'CUDA cores' : `${m.perSM ?? 128} CUDA cores`, basis: m.perSM === null ? 'typical' : 'spec', to: 'transistor', move: [0, 14, 0], text: 'Each is a calculator lane that multiplies two numbers and adds a third in one step. They have no scheduler of their own, which keeps them small.', s: [box('on', q.flatMap((x) => grid(4, (m.perSM ?? 128) / 16, x - 2.2, -9.5, 2.3, 272 / (m.perSM ?? 128), (a, z) => [a, 1.9, z, 1.9, 1.8, 1.7])))] });
  if (m.fp64) parts.push({ id: 'fp64', name: `${m.fp64} double-precision units`, basis: 'spec', move: [0, 17, 0], text: 'For science and engineering, where tiny rounding errors would build up over billions of steps.', s: [box('hbm', q.flatMap((x) => grid(2, m.fp64 / 8, x + 0, 1.2, 3.2, 0.9, (a, z) => [a - 2, 2, z, 2.6, 2, 0.7])))] });
  parts.push({ id: 'tensor', name: '4 tensor cores', basis: 'spec', to: 'transistor', move: [0, 23, 0], text: 'Multiply small blocks of matrices in one go, which is most of what a neural network does. Each value read is reused across a whole row or column.', s: [box('copper', q.map((x) => [x + 4.9, 2.3, -9.5, 4, 2.6, 17]))] });
  parts.push({ id: 'ls', name: 'Load/store and special units', basis: 'typical', move: [0, 10, 0], text: 'Work out memory addresses, and handle functions such as sines and square roots.', s: [box('interposer', q.map((x) => [x, 1.8, 6.6, 14, 1.6, 3]))] });
  if (m.smL1) parts.push({ id: 'l1', name: `L1 cache, ${m.smL1} KB`, basis: 'spec', to: 'transistor', move: [0, 17, 8], text: 'Shared by the four partitions. Part of it can act as a scratchpad that a program controls directly.', s: [box('metal', [[0, 2, 13, 62, 2, 6]])] });
  parts.push({ id: 'tex', name: '4 texture units', basis: 'typical', move: [0, 11, 14], text: 'Read an image at a fractional position and blend the nearest four texels, in fixed hardware.', s: [box('interposer', range(4).map((i) => [(m.rt ? -27 + i * 8.5 : -24 + i * 16), 2, 22, m.rt ? 7.4 : 14, 2, 8]))] });
  if (m.rt) parts.push({ id: 'rt', name: 'Ray tracing core', basis: 'spec', move: [0, 22, 14], text: 'Finds what a ray of light hits. It tests boxes within boxes in fixed hardware, so millions of triangle checks become a few dozen.', s: [box('gold', [[18, 2.6, 22, 26, 3.2, 10]])] });
  return { id: 'sm', title: 'One processor', note: 'Unit counts are published. The arrangement follows NVIDIA’s block diagram and is not a floor plan.', parts };
}

function memoryScene(m) {
  if (m.hbm) {
    const n = m.hbm.layers ?? 8, parts = [
      { id: 'bumps', name: 'Microbumps', basis: 'typical', move: [0, -7, 0], text: 'Join the stack to the interposer.', s: [cyl('metal', grid(16, 14, 0, 0, 1.3, 1.3, (x, z) => [x, -1.3, z, 0.35, 0.6]))] },
      { id: 'base', name: 'Base die', basis: 'typical', move: [0, 0, 0], text: 'Not memory. It handles communication between the tower above and the GPU beside it.', s: [box('silicon', [[0, 0, 0, 24, 2, 21]])] }];
    parts.push({ id: 'dram', name: `${n} DRAM layers`, basis: m.hbm.layers ? 'spec' : 'typical', to: 'transistor', spread: 3.4, move: [0, 5, 0], text: `Each layer is a whole memory chip, ground down until it is thinner than paper.${m.hbm.layers ? '' : ' The number of layers is not on the product page, so this count is illustrative.'} A bit is one capacitor and one transistor.`, s: [box('hbm', range(n).map((i) => [0, 2 + i * 1.5, 0, 22, 1, 19]))] });
    parts.push({ id: 'tsv', name: 'Through-silicon vias', basis: 'typical', move: [30, 0, 0], text: 'Copper pillars that run straight up through every layer, like lift shafts. Far fewer are drawn than exist.', s: [cyl('copper', grid(18, 4, 0, 0, 1, 1.2, (x, z) => [x, 1 + n * 0.75, z, 0.25, n * 1.5]))] });
    return { id: 'memory', title: `One ${m.hbm.type} stack`, note: 'Thickness is exaggerated so the layers can be seen.', parts };
  }
  const lp = m.mem.type.startsWith('LP');
  return { id: 'memory', title: `One ${m.mem.type} chip`, note: 'A simplified memory chip. The layout inside is typical of DRAM and is not a specific part.', parts: [
    { id: 'balls', name: 'Solder balls', basis: 'typical', move: [0, -9, 0], text: 'Carry data, addresses, clock and power to the board.', s: [cyl('metal', grid(14, 10, 0, 0, 1.9, 2.1, (x, z) => [x, -1.3, z, 0.5, 0.9]))] },
    { id: 'substrate', name: 'Substrate', basis: 'typical', move: [0, 0, 0], text: 'Routes the fine contacts of the memory die to the balls below.', s: [box('substrate', [[0, 0, 0, 30, 1.6, 24]])] },
    { id: 'die', name: 'Silicon', basis: 'typical', to: 'transistor', move: [0, 10, 0], text: lp ? 'Often several dies are stacked in one package. One is drawn here.' : 'The memory die. Most of its area is cells, and the strip in the middle talks to the outside.', s: [box('silicon', [[0, 1.5, 0, 24, 1, 18]])] },
    { id: 'banks', name: 'Memory banks', basis: 'typical', to: 'transistor', move: [0, 17, 0], text: 'Each block is a grid of rows and columns, with one bit at every crossing: a capacitor to hold charge and a transistor to let it in or out. Several banks can be busy at once.', s: [box('hbm', [...grid(8, 2, 0, -5.4, 2.85, 3.3, (x, z) => [x, 2.4, z, 2.5, 0.8, 3]), ...grid(8, 2, 0, 5.4, 2.85, 3.3, (x, z) => [x, 2.4, z, 2.5, 0.8, 3])])] },
    { id: 'io', name: 'Sense amplifiers and interface', basis: 'typical', move: [0, 24, 0], text: `Amplify the faint charge from each cell, then send it out at high speed. ${MEMORY[m.mem.type]}`, s: [box('gold', [[0, 2.4, 0, 22.5, 0.9, 2.6]])] },
    { id: 'cap', name: 'Moulded cover', basis: 'typical', move: [0, 34, 0], text: 'Black resin that protects the silicon. The maker’s markings are printed on it.', s: [box('chip', [[0, 3.8, 0, 30, 1.6, 24]])] },
  ] };
}

function powerScene(m) {
  const v = m.vin ?? 12;
  return { id: 'power', title: 'One power phase', note: 'The standard circuit, drawn as real parts. The exact components on this product are not all public.', parts: [
    { id: 'pcb', name: 'Circuit board', basis: 'typical', move: [0, 0, 0], text: 'Wide copper areas carry the current, because thin wires would waste it as heat.', s: [box('board', [[0, 0, 0, 64, 1.6, 26]]), box('copper', [[-22, 0.9, 0, 15, 0.2, 18], [-2, 0.9, 0, 12, 0.2, 18], [22, 0.9, 0, 17, 0.2, 18]])] },
    { id: 'cin', name: 'Input capacitors', basis: 'typical', move: [-8, 10, 0], text: `Hold charge at ${v} V, ready for each pulse.`, s: [box('ceramic', grid(2, 4, -25, 0, 4, 4, (x, z) => [x, 1.9, z, 2.6, 1.8, 2.6]))] },
    { id: 'high', name: 'High-side transistor', basis: 'typical', to: 'transistor', move: [0, 16, -10], text: `Connects the output to ${v} V for a sliver of each cycle. ${v === 12 ? 'On for one twelfth of the time, 12 V averages out to 1 V.' : 'Designs at this voltage usually convert in two steps.'}`, s: [box('silicon', [[-12, 1.7, -4.5, 6, 1, 3.6]])] },
    { id: 'low', name: 'Low-side transistor', basis: 'typical', to: 'transistor', move: [0, 16, 0], text: 'Connects the output to ground for the rest of the cycle. It is larger, because it carries the current for most of the time.', s: [box('silicon', [[-12, 1.7, 0.6, 7.4, 1, 5.2]])] },
    { id: 'driver', name: 'Driver', basis: 'typical', move: [0, 16, 10], text: 'Turns both transistors on and off, and makes sure they are never on together, which would short the supply.', s: [box('gold', [[-12, 1.7, 5.4, 5, 0.9, 2.6]])] },
    { id: 'case', name: 'Power stage cover', basis: 'typical', move: [0, 28, 0], text: 'All three parts normally hide inside one small black package.', s: [box('chip', [[-12, 2.8, 0, 11, 0.9, 13.6]])] },
    { id: 'coil', name: 'Inductor winding', basis: 'typical', move: [0, 18, 0], text: 'A thick strip of copper. Current through it builds a magnetic field, which keeps the current flowing between pulses.', s: [pipe('copper', 1.5, [[1, 1.4, 0], [1, 5, 0], [4, 7.6, 0], [10, 7.6, 0], [13, 5, 0], [13, 1.4, 0]])] },
    { id: 'core', name: 'Inductor core', basis: 'typical', move: [0, 34, 0], text: 'Pressed magnetic powder around the winding. It concentrates the field and so stores more energy in less space.', s: [box('ferrite', [[7, 5.6, -5.4, 16, 9, 7], [7, 5.6, 5.4, 16, 9, 7], [7, 10.6, 0, 16, 2, 17.6]])] },
    { id: 'cout', name: 'Output capacitors', basis: 'typical', move: [8, 10, 0], text: 'Smooth what ripple is left. Many phases take turns, so one fills the gaps of another.', s: [box('ceramic', grid(3, 5, 25, 0, 4, 3.6, (x, z) => [x, 1.9, z, 2.6, 1.8, 2.2]))] },
  ] };
}

function transistorScene(m) {
  const f = [-12, 0, 12];
  return { id: 'transistor', title: 'One transistor', note: `A simplified FinFET, the type used in ${m.process ?? 'this process'}. Proportions are adjusted so every part is visible.`, parts: [
    { id: 'bulk', name: 'Silicon base', basis: 'typical', move: [0, 0, 0], text: 'The wafer. Each fin is carved from this same crystal.', s: [box('silicon', [[0, -4, 0, 44, 8, 46]])] },
    { id: 'sti', name: 'Insulating oxide', basis: 'typical', move: [0, -14, 0], text: 'Glass between the fins, so current cannot leak from one to the next.', s: [box('oxide', [[-19, 2, 0, 6, 4, 46], [-6, 2, 0, 8, 4, 46], [6, 2, 0, 8, 4, 46], [19, 2, 0, 6, 4, 46]])] },
    { id: 'fins', name: 'Fins', basis: 'typical', move: [0, 9, 0], text: 'Thin walls of silicon. Current flows along them, from one end to the other, but only when the gate allows it.', s: [box('interposer', f.map((x) => [x, 7, 0, 4, 14, 46]))] },
    { id: 'sd', name: 'Source and drain', basis: 'typical', move: [0, 18, 0], text: 'The two ends of the switch. Extra atoms are added here to give the silicon mobile charge.', s: [box('hbm', [-17, 17].flatMap((z) => f.map((x) => [x, 10, z, 9, 9, 10])))] },
    { id: 'ox', name: 'Gate insulator', basis: 'typical', move: [0, 30, 0], text: 'A film only nanometres thick. The gate’s electric field passes through it, but almost no current does.', s: [box('oxide', f.flatMap((x) => [[x, 14.6, 0, 5.6, 1, 11], [x - 2.5, 9.4, 0, 0.8, 10.4, 11], [x + 2.5, 9.4, 0, 0.8, 10.4, 11]]))] },
    { id: 'gate', name: 'Gate', basis: 'typical', move: [0, 44, 0], text: 'Metal wrapped over three sides of each fin. A voltage here pulls charge into the fin and opens the path. Three sides give it a much firmer grip than a flat gate had.', s: [box('metal', [[0, 17.8, 0, 42, 5.4, 10], [-18, 9.6, 0, 6, 11, 10], [-6, 9.6, 0, 5.4, 11, 10], [6, 9.6, 0, 5.4, 11, 10], [18, 9.6, 0, 6, 11, 10]])] },
    { id: 'contacts', name: 'Contacts', basis: 'typical', move: [0, 56, 0], text: 'Metal plugs that connect the transistor to the wiring above.', s: [box('copper', [[0, 18, -17, 32, 7, 5], [0, 18, 17, 32, 7, 5], [16, 23, 0, 5, 5, 5]])] },
    { id: 'wires', name: 'First metal layers', basis: 'typical', move: [0, 72, 0], text: 'The finest wires, joining neighbouring transistors. More than ten thicker layers follow above. Moving data along wires often costs more energy than the arithmetic.', s: [box('copper', [...[-17, 0, 17].map((z) => [0, 27.5, z, 48, 3, 4]), ...[-16, -8, 0, 8, 16].map((x) => [x, 34, 0, 3.4, 3, 50])])] },
  ] };
}

function nvl72(m) {
  const W = 60, D = 107, u = 4.45, parts = [], tray = (n) => [0, n * u, 0, W - 4, u * 0.86, D - 8], s = m.superchip;
  const power = [2, 3, 4, 5, 42, 43, 44, 45], lower = range(10).map((i) => 8 + i), sw = range(9).map((i) => 18 + i), upper = range(8).map((i) => 27 + i);
  parts.push({ id: 'compute', name: '18 compute trays', basis: 'spec', to: 'board', move: [0, 0, 70], text: `Each holds four GPUs and two ${s.cpu} CPUs. 18 × 4 = 72 GPUs, joined closely enough to act as one.`, s: [box('metal', [...lower, ...upper].map(tray)), box('on', [...lower, ...upper].flatMap((n) => [-14, 14].map((x) => [x, n * u, D / 2 - 3.6, 22, u * 0.5, 0.8])))] });
  parts.push({ id: 'switch', name: '9 NVLink switch trays', basis: 'spec', move: [0, 0, 105], text: 'They connect every GPU to every other at full speed. They sit in the middle of the rack so that no cable has to be long.', s: [box('gold', sw.map(tray))] });
  parts.push({ id: 'spine', name: 'NVLink spine', basis: 'typical', move: [0, 0, -46], text: 'Cable cartridges at the back that join compute trays to switch trays. Copper works here because the distances are short.', s: [box('copper', [-18, -6, 6, 18].map((x) => [x, 21 * u, -D / 2 - 1, 7, 28 * u, 5]))] });
  parts.push({ id: 'power', name: 'Power shelves', basis: 'typical', move: [0, 0, 40], text: 'Convert the building’s supply to low-voltage direct current for the whole rack. The number and position drawn are illustrative.', s: [box('dark', power.map(tray))] });
  parts.push({ id: 'busbar', name: 'Busbar', basis: 'typical', move: [0, 0, -72], text: 'A solid metal bar down the back. Each tray clips onto it for power, so there are no power cables to route.', s: [box('copper', [[0, 23 * u, -D / 2 - 6, 3, 44 * u, 4]])] });
  parts.push({ id: 'manifold', name: 'Liquid cooling manifolds', basis: 'typical', move: [26, 0, -40], text: 'Pipes that feed coolant to every tray and carry warm liquid away.', s: [cyl('metal', [[W / 2 - 3, 23 * u, -D / 2 - 5, 2, 44 * u], [-W / 2 + 3, 23 * u, -D / 2 - 5, 2, 44 * u]])] });
  parts.push({ id: 'frame', name: 'Rack frame', basis: 'typical', move: [0, 0, 0], text: 'The rack is the product. It is designed, sold and cooled as one computer.', s: [box('dark', [...[-1, 1].flatMap((a) => [-1, 1].map((b) => [a * W / 2, 23.5 * u, b * D / 2, 3, 48 * u, 3])), [0, 0, 0, W + 3, 2, D + 3], [0, 47.5 * u, 0, W + 3, 2, D + 3]])] });
  return { id: 'system', title: 'The rack', note: 'The numbers of compute and switch trays are published. The heights, the power shelves and the rear cabling are illustrative.', parts };
}

function hgx(m) {
  const S = m.system, parts = [], gx = (i) => -45 + (i % 4) * 30, gz = (i) => (i < 4 ? -24 : 16);
  parts.push({ id: 'gpus', name: '8 GPU modules', basis: 'spec', to: 'board', move: [0, 46, 0], text: 'Eight modules on one shared board. Software can treat them as one large pool of memory and arithmetic.', s: [box('board', range(8).map((i) => [gx(i), 6, gz(i), 22, 1.4, 30])), box('fin', range(8).flatMap((i) => range(9).map((k) => [gx(i) - 9.6 + k * 2.4, 15.4, gz(i), 0.8, 17, 28])))] });
  parts.push({ id: 'switches', name: `${S.switches} NVSwitch chips`, basis: 'spec', move: [0, 32, 26], text: `Every GPU connects to every switch, so any pair can talk at full speed without going through the CPU. ${m.nvlinkText ?? ''}`, s: [box('gold', range(S.switches).map((i) => [(i - (S.switches - 1) / 2) * 24, 7, 42, 13, 4, 11]))] });
  parts.push({ id: 'baseboard', name: 'GPU baseboard', basis: 'typical', move: [0, 20, 0], text: 'Carries NVLink traffic between modules, and brings them power.', s: [box('board', [[0, 3.6, 4, 128, 2, 92]])] });
  parts.push({ id: 'cpu', name: '2 CPUs and system memory', basis: 'spec', move: [0, -24, 0], text: 'Run the operating system, load data and hand out work to the GPUs.', s: [box('board', [[0, -9, 4, 128, 1.6, 92]]), box('metal', [[-26, -6, 4, 22, 4, 22], [26, -6, 4, 22, 4, 22]]), box('chip', [-52, -46, -6, 0, 6, 46, 52].map((x) => [x, -5, 4, 1.6, 6, 40]))] });
  parts.push({ id: 'net', name: 'Network cards', basis: 'typical', move: [0, -8, -40], text: 'Connect this server to others, so that thousands of GPUs can work on one problem.', s: [box('board', range(8).map((i) => [-52 + i * 15, -4, -56, 1.6, 12, 20]))] });
  parts.push({ id: 'psu', name: `${S.psus} power supplies`, basis: 'spec', move: [0, -34, -30], text: 'More than the server needs, so that one can fail without stopping it.', s: [box('metal', range(S.psus).map((i) => [(i - (S.psus - 1) / 2) * 20, -19, -36, 18, 9, 40]))] });
  parts.push({ id: 'fans', name: 'Fan wall', basis: 'typical', move: [0, 0, 52], text: 'Moves the air that all eight heatsinks depend on.', s: [box('dark', range(6).flatMap((i) => [[-52.5 + i * 21, 11, 60, 19, 19, 7], [-52.5 + i * 21, -9, 60, 19, 19, 7]]))] });
  parts.push({ id: 'case', name: 'Chassis', basis: 'typical', move: [0, -52, 0], text: `${S.name}, ${S.height} rack units tall.`, s: [box('dark', [[0, -25, 0, 134, 1.4, 136], [-67, 0, 0, 1.4, 50, 136], [67, 0, 0, 1.4, 50, 136]])] });
  return { id: 'system', title: 'The server', note: 'Counts of GPUs, switches, CPUs and power supplies are published. The layout is simplified.', parts };
}

const boards = { photo4090: card4090, sxm, superchip, soc, laptop };
export function scenes(m) {
  return [
    ...(m.system ? [m.system.kind === 'nvl72' ? nvl72(m) : hgx(m)] : []),
    (boards[m.form] ?? card)(m), packageScene(m), dieScene(m), smScene(m), memoryScene(m), powerScene(m), transistorScene(m),
  ];
}
