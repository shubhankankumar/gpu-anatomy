// Titles, the "At a glance" text and the common questions for each GPU page, all built from the catalog data.
import { gpus } from './gpus.js';
import { chips } from './chips.js';

const find = (slug) => gpus.find((g) => g.slug === slug);
export const short = (g) => g.name.replace(/^GeForce | Tensor Core GPU| Generation| \(T5000\)| Blackwell Ultra/g, '');
const list = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
const n = (x) => x.toLocaleString('en-US');

// Hand-written GPUs name their rows differently, and keep some figures only in the teardown.
export function facts(g) {
  const r = {};
  for (const [k, v] of [...g.specs.flatMap(([, rows]) => rows), ...g.layers.filter((l) => l.id !== 'sm' && l.id !== 'tensor').flatMap((l) => l.facts.map((f) => [f.k, f.v]))]) r[k] ??= v;
  const full = chips[g.chip], sms = g.model.sms, l2 = parseInt(r['L2 cache']);
  return {
    r, full, sms, l2,
    arch: r.Architecture ?? r.GPU?.match(/cores, (\w+)/)?.[1] ?? 'Blackwell',
    cores: r['CUDA cores'] ?? r.GPU?.match(/([\d,]+) CUDA/)?.[1],
    memory: (r.Capacity ?? r.Memory ?? r['GPU memory']).replace(/,.*/, '').replace(/ (?=[A-Z]*DDR|HBM)/, ' of '),
    bandwidth: r['GPU memory']?.split(', ')[1] ?? r.Bandwidth.replace('Up', 'up'),
    power: (r['Board power'] ?? r['Graphics power'] ?? r['GPU power'] ?? r['Power, SXM'] ?? (r['Chip power'] && `${r['Chip power']} for its chip`) ?? r.Power ?? r['Maximum power'] ?? r['Power per GPU'])?.replace(/^(Up|About)/, (x) => x.toLowerCase()),
  };
}

const titles = {
  rubin: 'NVIDIA Rubin GPU specs, HBM4 memory and 3D teardown',
  'gb200-nvl72': 'NVIDIA GB200 NVL72 specs, rack layout and 3D teardown',
  'jetson-thor': 'NVIDIA Jetson AGX Thor (T5000) specs and 3D teardown',
  'jetson-orin': 'NVIDIA Jetson AGX Orin 64GB specs and 3D teardown',
};
export const title = (g) => titles[g.slug] ?? [`NVIDIA ${short(g)}`, short(g)].map((x) => `${x} specs, ${g.chip} chip and 3D teardown`).find((t, i) => i || t.length <= 60);

export function description(g) {
  const f = facts(g), figures = g.slug === 'gb200-nvl72' ? ['72 Blackwell GPUs', '36 Grace CPUs', `${f.memory.replace(' of ', ' ')} at ${f.bandwidth}`, `${f.r['NVLink bandwidth']} NVLink`] : [f.cores && `${f.cores} CUDA cores`, `${f.memory.replace(' of ', ' ')} at ${f.bandwidth}`, f.power, g.slug === 'rubin' ? '336 billion transistors' : systems[g.slug] ? `${f.arch} generation` : `${f.arch} ${g.chip} chip`].filter(Boolean);
  const start = `${short(g)}: ${figures.join(', ')}.`;
  return [`${start} Full specs, ${g.gallery ? 'photos, ' : ''}3D teardown and sources.`, `${start} Specs, 3D teardown and sources.`].find((t, i) => i || t.length <= 150);
}

// Which sentences of the card's own explanation work when quoted alone. The number counts from 0, and the default is the first sentence.
const insight = {
  'rtx-5080': [1], 'rtx-5070-ti': [2], 'rtx-5050': [1], 'rtx-5080-laptop': [1], 'rtx-5050-laptop': 'Desktop RTX 5050 cards use slower GDDR6 memory.',
  'rtx-4070-ti-super': [0, 1], 'rtx-4070-ti': [1], 'rtx-4060': 'It is the smallest Ada desktop chip.', 'rtx-pro-6000-blackwell': [2],
  'rtx-pro-4500-blackwell': 'That is close to a full RTX 5080, with twice the memory at little more than half the power.', 'rtx-6000-ada': [1], 'rtx-2000-ada': [1],
  'rtx-4090': 'Twelve memory chips on a 384-bit bus feed the GPU, and 20 power phases turn 12 volts into the one volt it needs.',
};
const why = (g) => {
  const pick = insight[g.slug] ?? [0];
  if (typeof pick === 'string') return pick;
  const all = g.layers.find((l) => l.id === 'board').body.match(/<p>(.*?)<\/p>/s)[1].split(/(?<=\.)\s+(?=[A-Z])/);
  return pick.map((i) => all[i]).join(' ');
};
const active = (g, f) => {
  const cache = f.l2 < f.full.l2 && `${f.l2} of ${f.full.l2} MB of L2 cache`;
  if (f.sms === f.full.sms && !cache) return `It uses a complete ${f.arch} chip, the ${g.chip}, with all ${f.sms} processors (SMs) switched on.`;
  return `Its ${f.arch} chip, the ${g.chip}, has ${f.sms === f.full.sms ? `all ${f.sms}` : `${f.sms} of ${f.full.sms}`} processors (SMs)${cache ? ` and ${cache}` : ''} switched on.`;
};

const systems = {
  h100: (f) => `The NVIDIA H100 is a data center GPU from 2022, built for AI on the GH100 chip of the Hopper generation. The SXM5 module has ${f.cores} CUDA cores, ${f.memory} memory at ${f.bandwidth} and a limit of 700 W, while the PCIe card is held to 350 W. The module has ${f.r['Active SMs']} processors (SMs) switched on, so chips with a few faulty blocks can still be sold.`,
  a100: (f) => `The NVIDIA A100 is a data center GPU from 2020, built for AI and science on the GA100 chip of the Ampere generation. The SXM4 module has ${f.cores} CUDA cores, ${f.memory} memory at ${f.bandwidth} and a limit of ${f.power}, and there are versions with 40 GB and as a PCIe card. It cannot use FP8, the one-byte number format that arrived with the H100.`,
  h200: (f) => `The NVIDIA H200 is the H100 chip with a larger, faster memory: ${f.memory} at ${f.bandwidth}. Released in 2024, it keeps the GH100 chip of the Hopper generation, ${f.cores} CUDA cores and the 700 W limit of the SXM module. That gives it 1.76 times the capacity and 1.43 times the bandwidth of the H100.`,
  b200: (f) => `The NVIDIA B200 is a data center GPU made of two dies that work as one, with ${f.r.Transistors.split(' on')[0]} transistors in total. This 2024 Blackwell module has ${f.cores} CUDA cores and ${f.memory} memory at ${f.bandwidth}, and it uses up to ${f.power}. Each die is close to the largest that a lithography machine can print.`,
  b300: (f) => `The NVIDIA B300, or Blackwell Ultra, is a 2025 data center GPU with ${f.memory} memory at ${f.bandwidth}. It has the same ${f.cores} CUDA cores as the B200, but it gives up most double-precision speed for 50% more dense FP4 throughput, ${f.r['FP4 tensor, dense']}. One module uses ${f.power}.`,
  rubin: (f) => `NVIDIA Rubin is the data center GPU generation after Blackwell, from 2026. Each GPU joins two dies with ${f.r.Transistors.split(' on')[0]} transistors and ${f.r.SMs} processors (SMs) to ${f.memory} memory. NVIDIA gives a bandwidth of ${f.bandwidth}, and press reports say ${f.r['Bandwidth, press reports']}.`,
  'gb200-nvl72': (f) => `The NVIDIA GB200 NVL72 is a liquid-cooled rack that joins 72 Blackwell GPUs and 36 Grace CPUs into one computer. The GPUs have ${f.memory} memory in total, and NVLink connects them at ${f.r['NVLink bandwidth']}. The rack holds 18 compute trays and 9 switch trays, wired in copper.`,
  'dgx-spark': (f) => `The NVIDIA DGX Spark is a small desktop computer for AI, not a graphics card. Its GB10 chip combines a 20-core Arm CPU with a Blackwell GPU of ${f.cores} CUDA cores, as many as a GeForce RTX 5070, and both share ${f.memory} memory. That is enough to load models that no gaming card can hold, but the bandwidth is only ${f.bandwidth}.`,
  'jetson-thor': (f) => `The NVIDIA Jetson AGX Thor is a computer module for robots, released in 2025. The T5000 version has a Blackwell GPU with ${f.cores} CUDA cores, 14 Arm CPU cores and ${f.memory} shared memory on a board of ${f.r.Size}. The robot’s designer can set its power limit from ${f.power}.`,
  'jetson-orin': (f) => `The NVIDIA Jetson AGX Orin 64GB is a robotics module from 2022, built on the Ampere generation. It has ${f.cores} CUDA cores, 12 Arm CPU cores and ${f.memory} shared memory, and NVIDIA rates it at ${f.r['AI performance']} for AI. It runs on ${f.power}, so it suits drones, delivery robots and other machines with batteries.`,
};

export function summary(g) {
  const f = facts(g);
  if (systems[g.slug]) return systems[g.slug](f);
  const own = why(g), { power } = f;
  const intro = {
    'GeForce RTX 50': `The NVIDIA ${g.name} is a ${g.year} desktop graphics card with ${f.cores} CUDA cores, ${f.memory} memory at ${f.bandwidth} and a power limit of ${power}.`,
    'GeForce RTX 50 laptops': `The NVIDIA ${g.name} is a ${g.year} laptop chip with ${f.cores} CUDA cores and ${f.memory} memory at ${f.bandwidth}, and laptop makers set its power limit from ${power}.`,
    'GeForce RTX 40': `Released in ${g.year}, the NVIDIA ${g.name} is a desktop graphics card with ${f.memory} memory at ${f.bandwidth}, ${f.cores} CUDA cores and a ${power} power limit.`,
    'GeForce RTX 30': `The NVIDIA ${g.name} is a desktop graphics card from ${g.year} with ${f.memory} memory at ${f.bandwidth}, ${f.cores} CUDA cores and a power limit of ${power}.`,
    Workstations: `The NVIDIA ${g.name} is a professional workstation card with ${f.memory} memory. Released in ${g.year}, it has ${f.cores} CUDA cores, a bandwidth of ${f.bandwidth} and a power limit of ${power}.`,
    'Data center': `The NVIDIA ${g.name} is a ${g.year} server card for AI, graphics and video that runs within ${power}. It carries ${f.memory} memory at ${f.bandwidth} and ${f.cores} CUDA cores.`,
  }[g.group];
  return [intro, /\d+ processors are active/.test(own) ? `Its ${f.arch} chip is the ${g.chip}.` : active(g, f), own].join(' ');
}

const pairs = {
  'rtx-5090': 'rtx-4090', 'rtx-4090': 'rtx-5090', 'rtx-5070': 'rtx-5070-ti', 'rtx-4070-ti-super': 'rtx-4070-ti', 'rtx-4080': 'rtx-4080-super',
  rubin: 'b300', b300: 'b200', b200: 'h200', h200: 'h100', h100: 'h200', a100: 'h100', l40s: 'h100', l4: 'l40s', 'dgx-spark': 'rtx-5070', 'gb200-nvl72': null, 'rtx-pro-2000-blackwell': 'rtx-pro-4000-blackwell',
};
export function sibling(g) {
  if (g.slug in pairs) return find(pairs[g.slug]);
  if (g.slug.endsWith('-laptop')) return find(g.slug.replace('-laptop', ''));
  const near = family(g), at = gpus.indexOf(g), before = (x) => gpus.indexOf(x) < at;
  return near.find((x) => x.chip === g.chip && !before(x)) ?? near.findLast((x) => x.chip === g.chip) ?? near.find((x) => !before(x)) ?? near.at(-1);
}
export const family = (g) => gpus.filter((x) => x.group === g.group && x.slug !== g.slug);

const brief = (g, f) => `The ${short(g)} has ${[f.cores && `${f.cores} CUDA cores`, `${f.memory} memory at ${f.bandwidth}`].filter(Boolean).join(' and ')}, and uses ${f.power}.`;
function difference(g, f) {
  const s = sibling(g), t = facts(s), laptop = g.slug.endsWith('-laptop');
  const chip = short(g).includes(g.chip) ? `The ${short(g)} belongs to the ${f.arch} generation, and the ${short(s)} to ${t.arch}.` : g.chip !== s.chip ? `They use different chips: ${g.chip} in the ${short(g)} and ${s.chip} in the ${short(s)}.`
    : f.sms === t.sms ? `Both use the ${g.chip} chip with ${f.sms} processors (SMs) switched on.` : `Both use the ${g.chip} chip, with ${f.sms} processors (SMs) switched on in the ${short(g)} and ${t.sms} in the ${short(s)}.`;
  return laptop ? { q: `Is the ${short(g)} the same as the desktop ${short(s)}?`, a: `No. ${chip} ${brief(g, f)} ${brief(s, t)}` } : { q: `What is the difference between the ${short(g)} and the ${short(s)}?`, a: `${chip} ${brief(g, f)} ${brief(s, t)}` };
}

const rack = (f) => [
  { q: 'What is the GB200 NVL72?', a: 'The GB200 NVL72 is one liquid-cooled rack of Blackwell GPUs and Grace CPUs, wired so closely that they work as a single computer. It is a complete system, not a graphics card.' },
  { q: 'How many GPUs are in a GB200 NVL72?', a: 'A GB200 NVL72 rack has 72 Blackwell GPUs and 36 Grace CPUs. They sit in 18 compute trays, with four GPUs and two CPUs in each.' },
  { q: 'How much memory does the GB200 NVL72 have?', a: `The 72 GPUs have ${f.memory} memory in total, with a combined bandwidth of ${f.bandwidth}. The Grace CPUs add ${f.r['CPU memory'].split(',')[0].replace(' TB ', ' TB of ')}.` },
  { q: 'What is a GB200 superchip?', a: `A GB200 superchip is one board with 1 Grace CPU and 2 Blackwell GPUs. It has 372 GB of HBM3E, or ${f.r['GPU memory per GPU']} for each GPU. The rack holds 36 of these boards.` },
  { q: 'How much power does each GPU in the GB200 NVL72 use?', a: `Each GPU uses ${f.r['Power per GPU'].toLowerCase().replace(' w', ' W')}. The rack is cooled by liquid, which lets each tray be only one rack unit thin.` },
  { q: 'What is the difference between the GB200 NVL72 and the GB300 NVL72?', a: `The GB300 NVL72 is the later version, with 72 Blackwell Ultra GPUs. It has 20 TB of GPU memory against 13.4 TB, and its dense FP4 throughput is ${f.r['FP4 tensor, dense']} against ${f.r['NVFP4 tensor, dense']}.` },
];

export function questions(g) {
  const f = facts(g), s = short(g), { r } = f, type = f.memory.split(' ').at(-1), hbm = type.startsWith('HBM'), soc = g.model.form === 'soc';
  if (g.slug === 'gb200-nvl72') return rack(f);
  const bus = (r.Bus ?? r['Bus width with six stacks'])?.match(/[\d,]+-bit/)[0], chipsUsed = !hbm && parseInt(r['Memory chips']);
  // Buyers of professional cards, and many people looking at the RTX 5090, ask whether the memory is HBM.
  const askHbm = !soc && (['Workstations', 'Data center'].includes(g.group) || g.slug === 'rtx-5090');
  const kind = !askHbm ? '' : hbm ? ` ${type} is high-bandwidth memory: its stacks sit beside the GPU inside the package, where thousands of short wires carry data.` : ` ${type} is the usual memory of graphics cards, not HBM. For comparison, the HBM3 on an H100 moves ${facts(find('h100')).bandwidth}.`;
  const memory = { q: `How much ${hbm || soc ? 'memory' : 'VRAM'} does the ${s} have${askHbm ? ', and is it HBM' : ''}?`, a: `The ${s} has ${f.memory} memory${soc ? ', shared by its CPU and GPU' : ''}. ${bus ? `It is connected over ${bus.startsWith('8') ? 'an' : 'a'} ${bus} bus and` : 'It'} has a bandwidth of ${f.bandwidth}.${chipsUsed && !/ or /.test(f.memory) ? ` The capacity is spread over ${chipsUsed} memory chips.` : ''}${kind}` };

  const others = gpus.filter((x) => x.chip === g.chip && x !== g).map((x) => `the ${short(x)}`);
  const chip = g.slug !== 'rubin' && { q: `What chip is in the ${s}?`, a: `The ${s} uses the ${g.chip} chip, ${soc ? 'which combines Arm CPU cores with a GPU' : 'a GPU'} from NVIDIA’s ${f.arch} generation${r.Process ? `, made on the ${r.Process.replace(/ \(.*/, '')} process` : ''}.${others.length ? ` The same chip is in ${list(others)}.` : ''}` };

  const [count, dies] = r.Transistors?.split(' on ') ?? [], partly = Number(r.SMs?.match(/of (\d+)/)?.[1]) > f.sms;
  const transistors = count && { q: `How many transistors are in the ${s}${r['Die size'] ? ', and how big is its die' : ''}?`, a: `The ${s} has ${count} transistors${dies ? `, spread over ${dies.replace('2', 'two')}` : ` on ${g.chip.startsWith('A') ? 'an' : 'a'} ${g.chip} die of ${r['Die size']}`}.${partly ? ' The count is for the whole chip, including the parts that are switched off.' : ''}` };

  const all = Number(r.SMs?.match(/of (\d+)/)?.[1]), per = g.model.perSM ?? 128, off = (all - f.sms) * per;
  const cores = f.cores && { q: `How many CUDA cores does the ${s} have?`, a: `The ${s} has ${f.cores} CUDA cores, in ${f.sms} processors (SMs) of ${per} each.${off > 0 ? ` A full ${g.chip} chip has ${n(all * per)}, so ${n(off)} are switched off.` : off === 0 ? ` That is every core on the ${g.chip} chip.` : ''}${g.slug === 'h100' ? ' These figures are for the SXM5 module: the PCIe card has 114 SMs, or 14,592 cores.' : ''}${g.group.startsWith('GeForce') && r.FP32 ? ` Together they reach ${r.FP32} of FP32 arithmetic, a figure that does not predict game speed across generations.` : ''}` };

  const watts = Number(f.power?.match(/([\d,]+) W/)?.[1].replace(',', ''));
  const power = soc
    ? { q: `Does the ${s} go in a PCI Express slot?`, a: g.slug === 'dgx-spark' ? `No. The DGX Spark is a complete computer with its own ${r['Power supply']} supply. Its GB10 chip accounts for ${r['Chip power']} of that.` : `No. The ${s} is a module of ${r.Size} that plugs into a carrier board through a ${r.Connector.replace(' pins', '-pin')} connector. It uses ${f.power}, depending on the limit its designer sets.` }
    : g.slug.endsWith('-laptop') ? { q: `How much power does the ${s} use?`, a: `The ${s} runs at ${f.power}. The laptop maker chooses the limit, so the same GPU can be slower in one laptop than in another.` }
    : watts <= 75 ? { q: `Does the ${s} need a power cable?`, a: `No. The ${s} uses ${f.power}, and a PCI Express slot can supply 75 W, so it runs from the slot alone.${g.kind === 'Data center card' ? ' It has no fan, so it depends on the airflow of a server.' : ''}` }
    : hbm ? { q: `How much power does the ${s} use?`, a: `The ${s} uses ${f.power}${/up to|about/.test(f.power) ? '' : ' at most'}${g.slug === 'h100' ? ' as an SXM5 module, and 350 W as a PCIe card' : g.slug === 'a100' ? ' as an SXM4 module, and 250 W or 300 W as a PCIe card' : g.slug === 'h200' ? ' as an SXM module, and up to 600 W as an NVL card' : ''}. ${/^[ha]\d/.test(g.slug) ? 'The module' : 'It'} needs a server built for it and does not draw its power from a PCI Express slot.` }
    : { q: `How much power does the ${s} use?`, a: `The ${s} uses up to ${f.power}. A PCI Express slot supplies at most 75 W, so the card needs a power cable and cannot run from the slot alone.${g.kind === 'Data center card' ? ' It has no fan and relies on the airflow of a server.' : ''}` };

  const purpose = g.slug === 'dgx-spark' && { q: 'What is the DGX Spark used for?', a: 'The DGX Spark is for developing AI on a desk. A model too large for any gaming card can be loaded, tested and adjusted on it, then moved to a data center GPU, because both run the same software.' };
  return [purpose, memory, chip, transistors, cores, power, difference(g, f)].filter(Boolean);
}
