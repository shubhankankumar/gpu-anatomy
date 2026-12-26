// Hand-picked comparisons. Figures in the prose are read from the product data, so they cannot drift from the table.
// up/down/same also check the direction: if the data changes so that a sentence is no longer true, the build stops.
import { gpus } from './gpus.js';
import { chips } from './chips.js';

const n = (x) => x.toLocaleString('en-US');
const units = { TB: 1000, PFLOP: 1000, PFLOPS: 1000, GHz: 1000, 'TB/s': 1000 };
// The number in a specification, in the smaller unit of its kind. A range gives its upper end. A choice of versions has no single number.
export const amount = (text) => {
  if (/ or /.test(text)) return null;
  const m = text.replace(/,(?=\d{3})/g, '').match(/^(?:Up to )?(?:[\d.]+ to )?([\d.]+)\s*([A-Za-z/]*)/);
  return m && Number(m[1]) * (units[m[2]] ?? 1);
};
export const shortName = (g) => g.name.replace(/^GeForce | Tensor Core GPU$| Blackwell Ultra$| Generation$| \(T5000\)$| 64GB$/g, '').replace(/ Laptop GPU$/, ' laptop').replace(/ GPU$/, '');

// One name for each figure, whatever the product page calls it: [key, label, pattern, is text].
const table = [
  ['Chip', [['chip', 'GPU chip', /^(GPU|Chip)$/, true], ['arch', 'Architecture', /^Architecture$/, true], ['process', 'Process', /^Process$/, true], ['transistors', 'Transistors', /^Transistors$/], ['area', 'Die size', /^Die size$/], ['clock', 'Top GPU clock', /^(Boost|GPU) clock$/], ['year', 'Released', /^Year$/, true]]],
  ['Units', [['sms', 'Active processors (SMs)', /^SMs$/], ['cores', 'CUDA cores', /^CUDA cores$/], ['rt', 'RT cores', /^RT cores$/], ['tensor', 'Tensor cores', /^Tensor cores$/], ['texture', 'Texture units', /^Texture units$/], ['cpu', 'CPU', /^CPU$/, true]]],
  ['Memory', [['mem', 'Capacity', /^Capacity$/], ['type', 'Memory type', /^Type$/, true], ['bus', 'Bus width', /^Bus$/], ['rate', 'Speed per pin', /^Data rate$/], ['bw', 'Bandwidth', /^Bandwidth$/], ['l2', 'L2 cache', /^L2 cache$/]]],
  ['Peak throughput', [['fp32', 'FP32', /^FP32( and FP16)?$/], ['fp64', 'FP64', /^FP64$/], ['fp16s', 'FP16 tensor, with sparsity', /^FP16 tensor, (with sparsity|sparse)$/], ['fp8s', 'FP8 tensor, with sparsity', /^FP8 tensor, (with sparsity|sparse)$/], ['fp4', 'FP4 tensor, dense', /^(NV)?FP4 tensor, dense$/], ['fp4s', 'FP4, with sparsity', /^(AI performance, FP4( sparse)?|(NV)?FP4 tensor, sparse)$/]]],
  ['Power and connections', [['power', 'Maximum power', /^(Board power|Graphics power|GPU power|Chip power|Maximum power|Power|Power, SXM)$/], ['pcie', 'Host interface', /^(Host interface|PCI Express)$/, true], ['nvlink', 'NVLink', /^NVLink( 6| bandwidth)?$/], ['size', 'Size', /^Size$/, true]]],
];
const keys = table.flatMap(([, rows]) => rows);

// Splits cells that hold two figures, so that they line up with pages that list them apart.
const flat = (g) => g.specs.flatMap(([, rows]) => rows).flatMap(([k, v, s]) => {
  let m;
  if (k === 'GPU' && (m = v.match(/^([\d,]+) CUDA cores, (\w+)$/))) return [['CUDA cores', m[1], s], ['Architecture', m[2], s]];
  if (/^(Capacity|Memory)$/.test(k) && (m = v.match(/^(.*GB) (\w+)(, shared)?$/))) return [['Capacity', m[1], s], ['Type', m[2] + (m[3] ? ', shared with the CPU' : ''), s]];
  if (k === 'GPU memory' && (m = v.match(/^(.*TB) (\w+), (.*)$/))) return [['Capacity', m[1], s], ['Type', m[2], s], ['Bandwidth', m[3], s]];
  if (/^FP(8|16) tensor$/.test(k) && (m = v.match(/, ([\d.,]+) with sparsity$/))) return [[`${k}, sparse`, `${m[1]} TFLOPS`, s]];
  if (k === 'L2 cache' || k === 'Bus') return [[k, v.replace(/ \(.*|, .*/, ''), s]];
  if (k === 'Host interface' || k === 'PCI Express') return [[k, `PCI Express ${v.replace(/^PCI Express |, .*/g, '')}`, s]];
  return [[k, v, s]];
}).concat([['Year', `${g.year}`, null]], (g.layers.find((l) => l.id === 'die')?.facts ?? []).filter((f) => f.k === 'Architecture').map((f) => [f.k, f.v, f.src]));

const side = (g) => {
  const found = flat(g), val = {}, src = {};
  for (const [key, , re] of keys) { const row = found.find(([k]) => re.test(k)); if (row) [, val[key], src[key]] = row; }
  const of = val.sms?.match(/^(\d+) of (\d+)$/);
  const num = (k) => { const x = val[k] === undefined ? null : amount(val[k]); if (x === null) throw new Error(`${g.slug} has no single figure for ${k}`); return x; };
  return {
    ...val, val, src, num, slug: g.slug, name: shortName(g), fullName: g.name, href: `/gpu/${g.slug}/`, active: val.sms && amount(val.sms), off: of && of[2] - of[1], allSms: of?.[2],
    get perSm() { return `${(num('bw') / num('sms')).toFixed(1)} GB/s`; },
    get perWatt() { return `${Math.round(num('fp32') * 1000 / num('power'))} GFLOPS`; },
    get readMs() { return `${Math.round(num('mem') / num('bw') * 1000)} milliseconds`; },
  };
};

const pct = (x, y) => Math.round((x / y - 1) * 100);
const ratio = (x) => (x.toFixed(1) === '2.0' ? 'twice' : `${+x.toFixed(1)} times`);
const compare = (a, b) => {
  const go = (p, q, sign) => (k) => { const d = pct(p.num(k), q.num(k)); if (d * sign <= 0) throw new Error(`${a.slug} and ${b.slug}: ${k} differs by ${d}%`); return `${Math.abs(d)}%`; };
  return {
    a, b, up: go(a, b, 1), down: go(a, b, -1), upB: go(b, a, 1),
    times: (k) => ratio(a.num(k) / b.num(k)), timesB: (k) => ratio(b.num(k) / a.num(k)),
    same: (k) => { if (!a.val[k] || a.val[k] !== b.val[k]) throw new Error(`${a.slug} and ${b.slug}: ${k} is not the same`); return a.val[k]; },
  };
};
const difference = (x, y, key, isText) => {
  if (x === y) return 'Same';
  // Some pages leave out the lane count, so only the generation can be compared there.
  if (key === 'pcie') { const [g1, l1] = x.split(' × '), [g2, l2] = y.split(' × '); return g1 === g2 && !(l1 && l2) ? 'Same generation' : 'Different'; }
  if (isText) return 'Different';
  if (amount(x) === null || amount(y) === null) return 'Depends on version';
  const d = pct(amount(x), amount(y));
  return d ? `${d > 0 ? '+' : '−'}${n(Math.abs(d))}%` : amount(x) === amount(y) ? 'Same' : 'Under 1%';
};

export const families = [
  ['Laptop against desktop', 'laptops', 'A laptop GPU can share a name with a desktop card and hold a different chip.'],
  ['RTX 50 against RTX 40', 'new-or-old', 'Is the new generation a different chip, or the same amount of silicon with faster memory?'],
  ['RTX 30 against newer cards', 'rtx-30', 'What an owner of an RTX 30 card gains, and what the newer card gives up.'],
  ['Within the RTX 50 series', 'rtx-50', 'Which cards share a chip, and what is switched off in the cheaper one.'],
  ['Within the RTX 40 series', 'rtx-40', 'What a SUPER or Ti version adds, and what stays the same.'],
  ['Workstations', 'workstations', 'What a professional card adds to the gaming card built on the same silicon.'],
  ['Data center', 'data-center', 'Memory, number formats and power, from one 72 W card to the Rubin generation.'],
  ['Robots and desktop AI', 'robots', 'Machines where the CPU and GPU share one memory.'],
];

// [slug, slug, text]. The text gets both products and the comparison helpers above.
const pairs = {
  laptops: [
    ['rtx-5080-laptop', 'rtx-5080', ({ a, b, down, same }) => ({
      description: `RTX 5080 laptop vs desktop: the same ${same('chip')} chip and ${same('mem')}, but ${down('cores')} fewer CUDA cores and up to 150 W, not ${b.power}.`,
      verdict: `The laptop RTX 5080 uses the same ${same('chip')} chip as the desktop card, with less of it switched on. It has ${down('cores')} fewer CUDA cores and a power limit of 150 W at most, against ${b.power}. Memory is where they match: both have ${same('mem')}, and the laptop gives up only ${down('bw')} of the bandwidth.`,
      differs: [
        `The desktop card is a complete ${same('chip')}, with all ${b.active} processors working. The laptop part runs ${a.active} of them. That is a real cut, but it is not a change of chip, as in the RTX 5090, RTX 5070 Ti and RTX 5070 laptops.`,
        `Power is the wider gap. The laptop maker sets the limit, from ${a.power}. The rated clocks are ${a.clock} and ${b.clock}, and a chip held to the low end of that range will not stay near its rated clock in heavy work.`,
        `What is left of the chip is well supplied. It keeps the full ${same('l2')} of cache and the whole ${same('bus')} bus. Each active processor gets ${a.perSm} of bandwidth, against ${b.perSm} on the desktop.`,
      ],
      suits: [`People who need ${same('mem')} in a machine they can carry. Look for a model that allows 150 W.`, `People with a desk. It has the whole chip and more than twice the power to run it.`],
      qa: [
        ['Is the RTX 5080 laptop the same chip as the desktop RTX 5080?', `Yes, both are ${same('chip')}. The laptop version has ${a.cores} CUDA cores and the desktop version has ${b.cores}.`],
        ['Which desktop card is closest to the RTX 5080 laptop?', `By chip and memory, the RTX 5070 Ti. It is also a cut-down ${same('chip')} with ${same('mem')} and ${a.bw}. It has 70 active processors and a limit of 300 W, so expect it to be ahead.`],
        ['Can both run the same AI models?', `Yes, as far as memory goes. Both have ${same('mem')}. The desktop card reads all of it in ${b.readMs} and the laptop in ${a.readMs}, so the upper limit on speed is close for one user.`],
      ] })],
    ['rtx-5090-laptop', 'rtx-5090', ({ a, b, down, timesB }) => ({
      description: `RTX 5090 laptop vs desktop: not the same chip. The laptop has ${a.chip}, ${a.mem} and up to 150 W. The desktop has ${b.chip}, ${b.mem} and ${b.power}.`,
      verdict: `The laptop RTX 5090 is a different GPU from the desktop card. It uses ${a.chip}, the chip of the desktop RTX 5080, and has ${down('cores')} fewer CUDA cores than the desktop RTX 5090. It also has half the bandwidth and ${a.mem} of memory, not ${b.mem}. Judge the laptop part as its own product.`,
      differs: [
        `The desktop card is built on ${b.chip}, a ${b.area} die with a limit of ${b.power}. No laptop can supply or cool that. So NVIDIA took the ${a.area} ${a.chip} and turned on ${a.active} of its ${a.allSms} processors.`,
        `Power is the wider gap. The laptop maker sets the limit, from ${a.power}, which is about a quarter of the desktop figure at best. The rated clock drops much less, to ${a.clock} from ${b.clock}, because the last part of a chip’s speed costs the most power.`,
        `Memory is where it stands out. The bus is ${a.bus} with eight channels, which gives the desktop RTX 5080 its 16 GB. Here NVIDIA used 3 GB memory chips to reach ${a.mem}.`,
      ],
      suits: [`People who need ${a.mem} of GPU memory away from a desk.`, `People who can use a desktop. It has ${timesB('fp32')} the peak FP32 rate and twice the bandwidth.`],
      qa: [
        ['Is a laptop RTX 5090 the same as a desktop RTX 5080?', `It is the same chip but not the same product. The laptop GPU has ${a.active} active processors against 84, and a far lower power limit. It has more memory: ${a.mem} against 16 GB.`],
        ['Do all RTX 5090 laptops perform the same?', `No. The limit can be anywhere from ${a.power}, and thin laptops tend to use the lower end. Check the figure for the exact model before you buy.`],
        ['How can I tell which chip I have?', `By the machine. If the GPU came inside a laptop, it is ${a.chip}. Only the desktop card has ${b.chip}.`],
      ] })],
    ['rtx-5090-laptop', 'rtx-5080', ({ a, b, down, up, same }) => ({
      description: `RTX 5090 laptop vs desktop RTX 5080: the same ${same('chip')} chip. The laptop part has ${up('mem')} more memory, the desktop card far more power.`,
      verdict: `The RTX 5090 laptop GPU and the desktop RTX 5080 use the same ${same('chip')} chip with almost the same number of cores. The desktop card is faster on paper, with ${b.fp32} of peak FP32 against ${a.fp32}, because it may use ${b.power}. The laptop part holds more: ${a.mem} against ${b.mem}.`,
      differs: [
        `This is the honest desktop match for the laptop RTX 5090. It has ${a.active} of ${a.allSms} processors active, and the RTX 5080 has all ${b.active}. Cache is ${same('l2')} on both and the bus is ${same('bus')} on both.`,
        `Power separates them. The laptop limit is ${a.power}, so at best it gets well under half of the desktop figure. The rated clock falls only ${down('clock')}, because the last part of a chip’s clock speed is the most expensive in power.`,
        `The laptop part has the denser memory. Eight channels with 3 GB chips make ${a.mem}, and eight with 2 GB chips make ${b.mem}. The desktop chips run faster, at ${b.rate} against ${a.rate}.`,
      ],
      suits: [`People who need more than ${b.mem} in a machine they can carry.`, `People with a desk. It has the power budget and the large cooler that a laptop has no room for.`],
      qa: [
        ['What desktop card is the RTX 5090 laptop equivalent to?', `By chip, the RTX 5080. No desktop GeForce card pairs ${a.active} active ${a.chip} processors with ${a.mem}. By peak FP32 it sits between the desktop RTX 5070 Ti, at 43.9 TFLOPS, and the RTX 5080, at ${b.fp32}.`],
        ['Is the laptop part really so close to the desktop card?', `In silicon, yes. In long, heavy work the lower power limit counts for more than the core count, and it varies from one laptop to the next.`],
      ] })],
    ['rtx-5070-ti-laptop', 'rtx-5070-ti', ({ a, b, down, same }) => ({
      description: `RTX 5070 Ti laptop vs desktop: ${a.chip} against ${b.chip}, ${a.mem} against ${b.mem} and ${down('cores')} fewer CUDA cores. Same name, smaller chip.`,
      verdict: `The laptop RTX 5070 Ti is a smaller GPU than the desktop card of the same name. It uses ${a.chip}, the chip of the desktop RTX 5070, with ${a.mem} of memory against ${b.mem} and ${down('cores')} fewer CUDA cores. Compare it with a desktop RTX 5070, not with an RTX 5070 Ti.`,
      differs: [
        `The desktop card uses a ${b.area} ${b.chip}, the chip of the RTX 5080. The laptop part drops one size, to the ${a.area} ${a.chip}, and runs ${a.active} of its ${a.allSms} processors. The RTX 5090 and RTX 5070 names drop a chip size in laptops too. The RTX 5080, RTX 5060 and RTX 5050 do not.`,
        `Memory shrinks with the chip. Six channels in place of eight give ${a.mem} and ${a.bw}, against ${b.bw}. The memory chips themselves are just as fast, ${same('rate')}, which is unusual for a laptop.`,
        `The cache is equal at ${same('l2')}. The desktop card has part of its cache switched off, and the laptop chip has all of it on. So the laptop part is a small GPU that is well supplied, on ${a.power}.`,
      ],
      suits: [`People who want ${a.mem} in a laptop without the size and heat of an RTX 5080 or RTX 5090 model.`, `People who can use a desktop, or need ${b.mem}.`],
      qa: [
        ['Is the laptop RTX 5070 Ti as fast as a desktop RTX 5070?', `It has nearly the same hardware: 46 active processors against 48, and the same bandwidth and cache. Its power limit is less than half, so its peak FP32 is lower, ${a.fp32} against 30.9 TFLOPS.`],
        ['How much lower is the peak rate than on the desktop RTX 5070 Ti?', `${down('fp32')} lower, ${a.fp32} against ${b.fp32}. Fewer cores and a lower clock both add to that.`],
      ] })],
    ['rtx-5070-laptop', 'rtx-5070', ({ a, b, down }) => ({
      description: `RTX 5070 laptop vs desktop: a smaller chip (${a.chip}, not ${b.chip}), ${a.mem} of memory against ${b.mem}, and ${down('bw')} less bandwidth.`,
      verdict: `The laptop RTX 5070 is not the desktop card with a lower power limit. It uses ${a.chip}, the chip of the desktop RTX 5060 Ti, with ${down('cores')} fewer CUDA cores. It is sold with ${a.mem} of memory, against ${b.mem}, and has ${down('bw')} less bandwidth.`,
      differs: [
        `The desktop RTX 5070 uses ${b.chip}, a ${b.area} die with six memory channels. The laptop version uses ${a.chip}, a ${a.area} die with four. That explains the memory: four channels with 2 GB chips give 8 GB. A later version uses 3 GB chips to reach ${b.mem}, on the same bus.`,
        `The memory is also slower for each pin, ${a.rate} against ${b.rate}. Slower signals take less power, which counts for more on a battery. The two cuts together take bandwidth from ${b.bw} to ${a.bw}.`,
        `If you want ${b.chip} in a laptop, look at the RTX 5070 Ti laptop. It has 46 of the 50 processors on that chip, and the same ${b.mem} and ${b.bw} as the desktop RTX 5070.`,
      ],
      suits: [`People who want a thinner laptop. Check which memory size the exact model has.`, `People who can use a desktop, and want ${b.mem} with the faster bus.`],
      qa: [
        ['Is the laptop RTX 5070 closer to an RTX 5060 Ti?', `In silicon, yes. It has the same ${a.chip} chip with the same ${a.active} active processors. It has slower memory and a limit of 100 W at most, against 180 W for the desktop RTX 5060 Ti.`],
        ['Can the laptop version have more than 8 GB?', `Yes. NVIDIA now lists the RTX 5070 Laptop GPU with 8 GB or 12 GB of GDDR7, both on a ${a.bus} bus. The larger one holds more but is not wider. The RTX 5070 Ti laptop also has 12 GB, with ${b.bw} of bandwidth.`],
      ] })],
    ['rtx-5060-laptop', 'rtx-5060', ({ a, b, down, same }) => ({
      description: `RTX 5060 laptop vs desktop: this time the chip is the same ${same('chip')}. The laptop part has ${down('cores')} fewer cores, slower memory and up to ${a.num('power')} W.`,
      verdict: `The laptop RTX 5060 is close to the desktop card, which is not the rule in this series. Both use ${same('chip')} with ${same('mem')} of memory and ${same('l2')} of cache. The laptop part has ${down('cores')} fewer CUDA cores, ${down('bw')} less bandwidth, and a limit of ${a.num('power')} W at most against ${b.power}.`,
      differs: [
        `The RTX 5090, RTX 5070 Ti and RTX 5070 names all have a smaller chip in laptops than on the desktop. Here NVIDIA only switched off a little more of the same one: ${a.active} of ${a.allSms} processors are active, against ${b.active}.`,
        `The memory bus is a full ${same('bus')} on both. The laptop chips run at ${a.rate} and the desktop ones at ${b.rate}, to save power. With fewer processors to feed, each still gets ${a.perSm}, almost the same as the ${b.perSm} on the desktop.`,
        `The rated clock is the same, ${same('clock')}, but it takes power to hold it. The limit can be set as low as 45 W, and a chip held there will not stay at that clock in heavy games.`,
      ],
      suits: [`People who want a portable machine for games that fit in ${a.mem}. Look for one with a high power setting.`, `People with room for a desktop, who want the same memory and a steadier clock.`],
      qa: [
        ['Is the laptop RTX 5060 the same chip as the desktop one?', `Yes, both are ${same('chip')}. So are the desktop RTX 5060 Ti and the laptop RTX 5070.`],
        ['What should I check before buying a laptop with it?', `The power limit. The range is ${a.power}, so two laptops with the same GPU name can differ by more than a factor of two in the power they allow.`],
      ] })],
    ['rtx-5090-laptop', 'rtx-5080-laptop', ({ a, b, up, same }) => ({
      description: `RTX 5090 laptop vs RTX 5080 laptop: one ${same('chip')} chip, ${up('cores')} more cores and ${a.mem} against ${b.mem}, with the same top power limit.`,
      verdict: `The RTX 5090 and RTX 5080 Laptop GPUs share one chip, ${same('chip')}, and one bandwidth figure, ${same('bw')}. The RTX 5090 laptop has ${up('cores')} more CUDA cores and ${a.mem} of memory against ${b.mem}. Buy it for the memory. The extra cores have to share the same power budget.`,
      differs: [
        `The RTX 5090 version turns on ${a.active} of ${a.allSms} processors, and the RTX 5080 version ${b.active}. Bus, memory speed and the ${same('l2')} cache are the same.`,
        `Both stop at 150 W. More processors on the same power must run slower, and the rated clocks show it: ${a.clock} against ${b.clock}. The peak FP32 rate is ${up('fp32')} higher, not ${up('cores')}.`,
        `The extra memory comes from denser chips. Both have eight memory channels, filled with 3 GB chips on one and 2 GB chips on the other.`,
      ],
      suits: [`People who run AI models or scenes between ${b.mem} and ${a.mem} on a laptop.`, `People who mainly play games. A well-cooled one set to 150 W can be a better machine than an RTX 5090 laptop held at 95 W.`],
      qa: [
        ['Does the power limit matter more than the name?', `Often, yes. The ranges are ${a.power} and ${b.power}, so they overlap almost entirely. A laptop’s cooling decides where in the range it sits.`],
        ['Do they have the same bandwidth?', `Yes, ${same('bw')}. The RTX 5080 laptop has fewer processors sharing it, so each gets ${b.perSm}, against ${a.perSm}.`],
      ] })],
  ],
  'new-or-old': [
    ['rtx-5090', 'rtx-4090', ({ a, b, up, times }) => ({
      description: `RTX 5090 vs RTX 4090: ${up('bw')} more memory bandwidth, ${up('cores')} more CUDA cores and ${up('power')} more power. Chips and specs compared.`,
      verdict: `The RTX 5090 is ahead on every main specification: ${up('cores')} more CUDA cores, ${a.mem} of memory against ${b.mem}, and ${up('bw')} more bandwidth. It also draws up to ${a.power}, against ${b.power} for the RTX 4090. Memory is the biggest step. If your work fits in ${b.mem} and is not waiting for memory, the gap is much smaller.`,
      differs: [
        `Both chips are made on the same process, ${a.process}. NVIDIA could not get a large gain from smaller transistors, so it used more of them. The ${a.chip} die is ${a.area}, against ${b.area} for ${b.chip}, which is ${up('area')} more silicon.`,
        `That shows in the power figures. At its limit the RTX 5090 is rated for ${a.perWatt} of FP32 arithmetic per watt, and the RTX 4090 for ${b.perWatt}. The peak rate went up because the power went up.`,
        `Memory did improve. The bus is ${a.bus} wide against ${b.bus}, and each pin carries ${a.rate.replace(' per pin', '')} against ${b.rate.replace(' per pin', '')}. Each active processor gets ${a.perSm} of bandwidth, up from ${b.perSm}, so more of the chip can stay busy when data does not fit in the cache.`,
      ],
      suits: [`People who need ${a.mem} of memory or the most bandwidth on a GeForce card, for large AI models, heavy scenes or very high resolutions. The power supply and the case must cope with ${a.power}.`, `People who already own one, or who work inside ${b.mem}. It still has more memory, more cache and more bandwidth than an RTX 5080.`],
      qa: [
        ['Is the RTX 5090 more efficient than the RTX 4090?', `Not in peak arithmetic. Divide the listed FP32 rate by the power limit and the two come out almost equal, near ${a.perWatt} per watt. Real work rarely reaches either limit, so this says nothing about a particular game or program.`],
        ['Is the RTX 5090 a full chip?', `No. It uses ${a.active} of the ${a.allSms} processors on ${a.chip}, so ${a.off} are switched off. The RTX 4090 uses ${b.active} of ${b.allSms} on ${b.chip}. A more complete ${a.chip} is sold as the RTX PRO 6000 Blackwell.`],
        [`Does ${a.mem} matter for local AI?`, `Yes, because a model has to fit before speed matters. ${a.mem} holds a third more weights than ${b.mem}. The faster bus also counts: writing one word means reading the active weights once, and the RTX 5090 has ${times('bw')} the bandwidth.`],
      ] })],
    ['rtx-5080', 'rtx-4090', ({ a, b, down, upB }) => ({
      description: `RTX 5080 vs RTX 4090: the older card has ${upB('cores')} more CUDA cores and ${b.mem} of memory, not ${a.mem}. The newer one uses ${down('power')} less power.`,
      verdict: `The RTX 4090 is still the bigger GPU. It has ${upB('cores')} more CUDA cores and ${b.mem} of memory against ${a.mem} on the RTX 5080. The RTX 5080 nearly matches it in bandwidth, has a power limit ${down('power')} lower, and brings Blackwell’s newer tensor and ray tracing cores.`,
      differs: [
        `These cards come from different tiers. The RTX 5080 is a complete ${a.chip}, with all ${a.active} processors working on ${a.area} of silicon. The RTX 4090 uses ${b.active} processors on a ${b.area} die. A newer design does not make up for that difference in size when both are made on the same process.`,
        `The surprise is the memory. The RTX 5080 has only a ${a.bus} bus, against ${b.bus}. But its GDDR7 runs at ${a.rate}, and GDDR6X on the RTX 4090 at ${b.rate}. The result is ${a.bw} against ${b.bw}, a gap of only ${down('bw')}.`,
        `With fewer processors sharing it, each one on the RTX 5080 gets ${a.perSm}, against ${b.perSm}. It is the better fed chip. It is just a smaller one.`,
      ],
      suits: [`People buying a card for a normal case and power supply, whose work fits in ${a.mem}.`, `People who need ${b.mem}, or who already have the card. For large AI models, capacity decides what runs at all.`],
      qa: [
        ['Does the RTX 5080 replace the RTX 4090?', `Not on paper. Its peak FP32 rate is ${a.fp32}, which is ${down('fp32')} lower than the ${b.fp32} of the RTX 4090, and it has a third less memory. By chip size it takes the place of the RTX 4080 SUPER.`],
        ['Why is the bandwidth so close with a much narrower bus?', `Bandwidth is width times speed. A ${a.bus} bus at ${a.rate} comes to ${a.bw}. A ${b.bus} bus at ${b.rate} comes to ${b.bw}. GDDR7 makes up in speed almost all of what the bus loses in width.`],
        ['Which one uses less power?', `The RTX 5080, with a limit of ${a.power} against ${b.power}. That shows in the heat and in the size of the power supply.`],
      ] })],
    ['rtx-5080', 'rtx-4080-super', ({ a, b, up, same }) => ({
      description: `RTX 5080 vs RTX 4080 SUPER: nearly the same size of chip and ${up('cores')} more cores, but ${up('bw')} more memory bandwidth. What changed inside.`,
      verdict: `The RTX 5080 is a modest step in processors and a large one in memory speed. It has ${up('cores')} more CUDA cores than the RTX 4080 SUPER and ${up('bw')} more bandwidth, with the same ${same('mem')}. If you own the older card, the case for changing rests on memory-heavy work and Blackwell’s newer cores.`,
      differs: [
        `Both are complete chips with nothing switched off, so this is a clean look at two designs. ${a.chip} is ${a.area} with ${a.transistors} transistors. ${b.chip} is ${b.area} with ${b.transistors}. NVIDIA fitted ${a.active} processors where it had ${b.active}, using slightly fewer transistors.`,
        `The bus is ${same('bus')} on both and the cache is ${same('l2')} on both. The extra bandwidth comes from the memory chips alone: GDDR7 at ${a.rate}, against GDDR6X at ${b.rate}.`,
        `The power limit rose ${up('power')}, from ${b.power} to ${a.power}. The peak FP32 rate rose ${up('fp32')}. The generation did not make plain arithmetic cheaper.`,
      ],
      suits: [`People buying new in this tier, or running work that waits for memory, such as high resolutions and AI models that fit in ${a.mem}.`, `People who already own one. They have the same capacity, the same cache and nearly as many processors.`],
      qa: [
        ['Does the RTX 5080 have more memory than the RTX 4080 SUPER?', `No. Both have ${same('mem')}. The RTX 5080 reads it faster: a full pass takes ${a.readMs} against ${b.readMs}.`],
        ['Is GB203 just AD103 with new memory?', `No, though they are close in size. Blackwell doubles the integer rate of each processor, adds FP4 to the tensor cores and brings a new generation of ray tracing cores. The basic layout of 128 CUDA cores per processor is unchanged.`],
      ] })],
    ['rtx-5070-ti', 'rtx-4070-ti-super', ({ a, b, up, same }) => ({
      description: `RTX 5070 Ti vs RTX 4070 Ti SUPER: the same peak arithmetic, ${same('mem')} each, and ${up('bw')} more bandwidth on the newer card.`,
      verdict: `The RTX 5070 Ti and the RTX 4070 Ti SUPER have the same peak arithmetic on paper: ${a.fp32} for the RTX 5070 Ti and ${b.fp32} for the RTX 4070 Ti SUPER. The RTX 5070 Ti moves data ${up('bw')} faster and has newer cores. It is the better hardware when both are on the shelf, but a small reason to replace a card you own.`,
      differs: [
        `Each card is a cut-down version of its generation’s second chip. ${a.chip} has ${a.off} of ${a.allSms} processors off here. ${b.chip} has ${b.off} of ${b.allSms} off. Both also lose a quarter of the cache, which leaves ${same('l2')}.`,
        `The RTX 5070 Ti has ${up('cores')} more CUDA cores but a lower rated clock, ${a.clock} against ${b.clock}. The two effects cancel, which is why the FP32 figures meet.`,
        `So the real change is outside the chip. On the same ${same('bus')} bus, GDDR7 at ${a.rate} replaces GDDR6X at ${b.rate}. Each processor gets ${a.perSm} where it had ${b.perSm}.`,
      ],
      suits: [`People choosing between the two today, above all for high resolutions or AI work that keeps reading memory.`, `People who own it already. Capacity, cache and peak arithmetic are all level.`],
      qa: [
        ['Why is the FP32 figure the same if the RTX 5070 Ti is newer?', `FP32 rate is cores times two times clock. More cores at a lower clock gives the same product. It is a measure of peak arithmetic, not of how a game runs, and it does not count the changes to memory, ray tracing or tensor cores.`],
        ['Do they need different power supplies?', `Hardly. The limits are ${a.power} and ${b.power}, a difference of ${a.num('power') - b.num('power')} W.`],
      ] })],
    ['rtx-5070-ti', 'rtx-4080-super', ({ a, b, down, up, same }) => ({
      description: `RTX 5070 Ti vs RTX 4080 SUPER: ${same('mem')} each. The older card has more cores and cache, the newer one ${up('bw')} more memory bandwidth.`,
      verdict: `The RTX 4080 SUPER is ahead of the RTX 5070 Ti in processors, and behind it in memory speed. It has more CUDA cores, more cache and a higher peak FP32 rate. The RTX 5070 Ti has ${up('bw')} more memory bandwidth and Blackwell’s newer cores. Both have ${same('mem')}, so neither can hold more than the other.`,
      differs: [
        `The dies are almost the same size, ${a.area} and ${b.area}. The difference is how much of each is in use. The RTX 4080 SUPER runs all ${b.active} processors of ${b.chip}. The RTX 5070 Ti runs ${a.active} of ${a.allSms} on ${a.chip} and also gives up a quarter of the cache, ${a.l2} against ${b.l2}.`,
        `The memory leans the other way. Both buses are ${same('bus')} wide, but GDDR7 carries ${a.rate} and the GDDR6X here carries ${b.rate}. With fewer processors to share it, each one on the RTX 5070 Ti gets ${a.perSm}, against ${b.perSm}.`,
        `So the older card does more when data is close by, in the cache. The newer card loses less when it is not.`,
      ],
      suits: [`People buying new, or doing AI work that streams weights from memory. FP4 support and bandwidth both help there.`, `People who own one already. It has ${b.cores} CUDA cores, the same capacity, and nothing switched off.`],
      qa: [
        ['Is the RTX 5070 Ti an upgrade from the RTX 4080 SUPER?', `Not a clear one. Peak FP32 is ${down('fp32')} lower and capacity is equal. The gains are bandwidth and the newer tensor and ray tracing cores.`],
        ['Which one draws less power?', `They are nearly level: ${a.power} for the RTX 5070 Ti and ${b.power} for the RTX 4080 SUPER.`],
      ] })],
    ['rtx-5070', 'rtx-4070', ({ a, b, up, same }) => ({
      description: `RTX 5070 vs RTX 4070: ${up('bw')} more bandwidth and ${up('l2')} more cache, but only ${up('cores')} more CUDA cores and the same ${same('mem')}. Specs compared.`,
      verdict: `The RTX 5070 improves on the RTX 4070 mainly in memory. It has ${up('bw')} more bandwidth and ${up('l2')} more cache, but only ${up('cores')} more CUDA cores and the same ${same('mem')}. It also draws up to ${a.power}, against ${b.power}.`,
      differs: [
        `The two cards reach a similar core count from opposite directions. The RTX 5070 uses nearly all of a small chip: ${a.active} of ${a.allSms} processors on the ${a.area} ${a.chip}. The RTX 4070 uses part of a larger one: ${b.active} of ${b.allSms} on the ${b.area} ${b.chip}.`,
        `The RTX 4070 also lost a quarter of its chip’s cache and kept ${b.l2}. The RTX 5070 keeps all ${a.l2}. Add GDDR7 at ${a.rate} in place of GDDR6X at ${b.rate}, and the newer card is better supplied at both steps.`,
        `Peak FP32 rises ${up('fp32')} for ${up('power')} more power. If your work is limited by arithmetic and not by memory, this is a small step.`,
      ],
      suits: [`People buying in this tier now, for faster memory and Blackwell’s features.`, `People who value a ${b.power} limit, or who own one and are not held back by bandwidth.`],
      qa: [
        ['Should I replace an RTX 4070 with an RTX 5070?', `The hardware gives a thin case for it. Capacity is the same ${same('mem')}, and the core count is within ${up('cores')}. The RTX 5070 Ti is the nearest card with more of both.`],
        ['Does every RTX 4070 have GDDR6X?', `No. A later version uses plain GDDR6 at 20 Gb/s, which costs about 5% of the bandwidth. This page uses the original card, so the gap to the later one is slightly wider.`],
      ] })],
    ['rtx-5070', 'rtx-4070-super', ({ a, b, up, down, upB, same }) => ({
      description: `RTX 5070 vs RTX 4070 SUPER: the newer card has ${down('cores')} fewer CUDA cores but ${up('bw')} more bandwidth. Both have ${same('mem')}. Chips compared.`,
      verdict: `The RTX 5070 has fewer CUDA cores than the RTX 4070 SUPER, ${a.cores} against ${b.cores}, and a lower peak FP32 rate. It answers with ${up('bw')} more memory bandwidth and Blackwell’s newer cores. This is a sideways move for an owner of the SUPER, because both cards stop at ${same('mem')}.`,
      differs: [
        `NVIDIA built the RTX 5070 on a smaller chip. ${a.chip} is ${a.area}, against ${b.area} for ${b.chip}. It carries ${a.allSms} processors at most, and the card uses ${a.active}. The RTX 4070 SUPER uses ${b.active} of ${b.allSms}.`,
        `Smaller does not mean less power here. The RTX 5070 is rated at ${a.power} and the SUPER at ${b.power}, so the newer card has the higher limit and the lower peak arithmetic.`,
        `The balance is different. Both have a ${same('bus')} bus and ${same('l2')} of cache, but GDDR7 lifts bandwidth from ${b.bw} to ${a.bw}. Per processor that is ${a.perSm} against ${b.perSm}. Work that misses the cache gains, and work that is limited by shading may not.`,
      ],
      suits: [`People buying new who want Blackwell features and fast memory in a two-slot card.`, `People who own one. It has ${upB('cores')} more CUDA cores and a limit ${a.num('power') - b.num('power')} W lower.`],
      qa: [
        ['Is the RTX 5070 slower than the RTX 4070 SUPER?', `Its peak FP32 rate is ${down('fp32')} lower, ${a.fp32} against ${b.fp32}. That does not settle speed in games, because bandwidth and the design of the cores also count. We publish specifications here, not benchmarks.`],
        [`Is ${same('mem')} the limit on both?`, `Yes. Six memory channels with a 2 GB chip on each give ${same('mem')}. A task that needs more will spill into system memory over PCI Express, which is many times slower on either card.`],
      ] })],
    ['rtx-5060-ti', 'rtx-4060-ti', ({ a, b, up, same }) => ({
      description: `RTX 5060 Ti vs RTX 4060 Ti: ${up('bw')} more memory bandwidth on the same ${same('bus')} bus, but only ${up('cores')} more CUDA cores. Specs side by side.`,
      verdict: `The RTX 5060 Ti fixes the weak point of the RTX 4060 Ti, which was memory speed. Bandwidth goes from ${b.bw} to ${a.bw}, a rise of ${up('bw')}. The rest barely moves: ${up('cores')} more CUDA cores and ${up('fp32')} more peak arithmetic. Choose the 16 GB version of either if you plan to run AI models.`,
      differs: [
        `The two chips are twins on paper. Both designs have ${a.allSms} processors, ${same('l2')} of cache and a ${same('bus')} bus. The RTX 5060 Ti uses all ${a.active} processors, and the RTX 4060 Ti uses ${b.active}. ${a.chip} is even slightly smaller, at ${a.area} against ${b.area}.`,
        `The RTX 4060 Ti relied on its cache to hide a narrow bus. That works until the data no longer fits, which happens more often at high resolutions. GDDR7 at ${a.rate}, in place of GDDR6 at ${b.rate}, makes each miss cost less.`,
        `Both cards connect with eight PCI Express lanes, not sixteen. The RTX 5060 Ti uses Gen 5, which has twice the speed per lane of Gen 4, if the motherboard supports it.`,
      ],
      suits: [`People buying in this tier now, mainly for the faster memory.`, `People who own one and are not short of bandwidth. The processors are almost the same in number.`],
      qa: [
        ['Is the 16 GB version faster than the 8 GB version?', `Not in bandwidth. On both cards the larger version puts two memory chips on each channel, so it holds more and moves it at the same speed. It helps only when 8 GB is too little.`],
        ['Did the power limit change?', `Yes, from ${b.power} to ${a.power}, which is ${up('power')} more.`],
      ] })],
    ['rtx-5060', 'rtx-4060', ({ a, b, up, same }) => ({
      description: `RTX 5060 vs RTX 4060: ${up('cores')} more CUDA cores, ${up('bw')} more bandwidth and ${up('l2')} more cache, with the same ${same('mem')} of memory.`,
      verdict: `The RTX 5060 is a real step up from the RTX 4060 in everything except capacity. It has ${up('cores')} more CUDA cores, ${up('bw')} more bandwidth and a larger cache. Both cards have ${same('mem')}, and that limit has not moved.`,
      differs: [
        `The RTX 5060 moves up a chip size. The RTX 4060 is a complete ${b.chip} in processors, the smallest Ada chip on a desktop card. The RTX 5060 is a ${a.chip}, the chip of the RTX 5060 Ti, with ${a.off} of ${a.allSms} processors switched off.`,
        `It keeps the whole cache of that larger chip, ${a.l2} against ${b.l2}. GDDR7 adds the rest: ${a.rate} on the same ${same('bus')} bus, against ${b.rate}.`,
        `The cost in power is ${a.num('power') - b.num('power')} W. The limit is ${a.power}, up from ${b.power}, and that ${up('power')} rise is about the same size as the rise in cores.`,
      ],
      suits: [`People buying a small card for games that fit in ${a.mem}.`, `People with a small case or a modest power supply, for whom ${b.power} matters more than speed.`],
      qa: [
        [`Is ${same('mem')} enough?`, `It depends on the game and its settings, and the limit is the same for both cards. The RTX 5060 can read its memory faster, but it cannot hold more. If you expect to need more, look at the 16 GB version of the RTX 5060 Ti.`],
        ['Does the RTX 5060 need a PCI Express Gen 5 motherboard?', `No. PCI Express works across generations, at the speed of the slower side. Both cards use eight lanes, so each has half the connection of a card with sixteen in the same slot.`],
      ] })],
    ['rtx-5080', 'rtx-4080', ({ a, b, up, same }) => ({
      description: `RTX 5080 vs RTX 4080: ${up('cores')} more CUDA cores and ${up('bw')} more memory bandwidth, with the same ${same('mem')}. Chips and memory compared.`,
      verdict: `The RTX 5080 is ahead of the RTX 4080 everywhere except capacity. It has ${up('cores')} more CUDA cores, ${up('fp32')} more peak FP32 and ${up('bw')} more memory bandwidth. Both cards hold ${same('mem')}, so an RTX 4080 owner gains speed but no room for larger work.`,
      differs: [
        `The RTX 5080 has every one of its ${a.active} processors switched on. The RTX 4080 has ${b.active} of ${b.allSms}. The dies are almost the same size, ${a.area} and ${b.area}, so part of the gain is simply that nothing is disabled.`,
        `Memory is the larger step. Both use a ${same('bus')} bus with ${same('l2')} of cache behind it. GDDR7 at ${a.rate} takes the RTX 5080 to ${a.bw}, and GDDR6X at ${b.rate} leaves the RTX 4080 at ${b.bw}.`,
        `The limit on power rises too, from ${b.power} to ${a.power}. For each watt of that limit the peak FP32 rate is nearly unchanged: ${a.perWatt} against ${b.perWatt}. Both generations are made on the same TSMC process.`,
      ],
      suits: [`People buying new, and people whose work waits for memory, such as local language models.`, `People who already own one, or find one used at a good price. It holds the same models and the same textures.`],
      qa: [
        ['Is it worth upgrading from an RTX 4080 to an RTX 5080?', `For capacity, no, because both have ${same('mem')}. The gain on paper is ${up('fp32')} in arithmetic and ${up('bw')} in bandwidth. We publish specifications and not frame rates, so check a test of the games you play.`],
        ['Does the RTX 5080 need a bigger power supply than the RTX 4080?', `Its limit is ${up('power')} higher, ${a.power} against ${b.power}. A supply chosen with some room to spare for the RTX 4080 may be enough, but check the figure that the card maker recommends.`],
      ] })],
    ['rtx-5070-ti', 'rtx-4090', ({ a, b, down, upB }) => ({
      description: `RTX 5070 Ti vs RTX 4090: ${down('cores')} fewer CUDA cores and ${a.mem}, not ${b.mem}, but only ${down('bw')} less bandwidth and ${down('power')} less power.`,
      verdict: `The RTX 4090 is far ahead of the RTX 5070 Ti in processors and capacity. It has ${upB('cores')} more CUDA cores, and ${b.mem} of memory against ${a.mem}. The RTX 5070 Ti comes close in one place, memory bandwidth, where it is ${down('bw')} behind. It does that with a power limit ${down('power')} lower.`,
      differs: [
        `This is a third-tier card of one generation against the top card of the last. The RTX 5070 Ti uses ${a.active} processors on a ${a.area} die. The RTX 4090 uses ${b.active} on ${b.area}.`,
        `The bandwidth is close because GDDR7 is quick. A ${a.bus} bus at ${a.rate} gives ${a.bw}, and the ${b.bus} bus of the RTX 4090 at ${b.rate} gives ${b.bw}. With fewer processors to feed, each one on the RTX 5070 Ti gets ${a.perSm}, against ${b.perSm}.`,
        `The newer card can calculate in FP4, which stores a model in half the space of FP8. That narrows the gap in capacity for software that supports it. It does not close it, because the RTX 4090 can also store small formats and has more room.`,
      ],
      suits: [`People who want a new card with a moderate power draw, for games and for models that fit in ${a.mem}.`, `People who need ${b.mem}, or the highest arithmetic rate of the two, and can supply ${b.power}.`],
      qa: [
        ['Is the RTX 5070 Ti as fast as an RTX 4090?', `Not in its hardware figures. Its peak FP32 rate is ${a.fp32} against ${b.fp32}, or ${down('fp32')} lower. Frames that software generates are a separate matter, and are not counted in these figures.`],
        ['Which is better for local AI, the RTX 5070 Ti or the RTX 4090?', `The RTX 4090, if the model needs more than ${a.mem}. For a smaller model and one user, memory bandwidth sets the upper limit, and there the two are only ${down('bw')} apart.`],
      ] })],
    ['rtx-5070-ti', 'rtx-4080', ({ a, b, down, up, same }) => ({
      description: `RTX 5070 Ti vs RTX 4080: ${same('mem')} on both. The older card has slightly more cores, the newer one ${up('bw')} more bandwidth. Which to pick.`,
      verdict: `The RTX 5070 Ti and the RTX 4080 are near equals that trade places. The RTX 4080 has the higher peak arithmetic, because the RTX 5070 Ti has ${down('cores')} fewer CUDA cores. The RTX 5070 Ti has ${up('bw')} more memory bandwidth and a slightly lower power limit. Both have ${same('mem')}.`,
      differs: [
        `Both cards are cut-down versions of the second chip in their generation. The RTX 5070 Ti runs ${a.active} of ${a.allSms} processors, and the RTX 4080 runs ${b.active} of ${b.allSms}. The RTX 5070 Ti also loses a quarter of its cache, ${a.l2} against ${b.l2}.`,
        `Faster memory makes up for some of that. Each processor on the RTX 5070 Ti has ${a.perSm} of bandwidth, against ${b.perSm} on the RTX 4080. Work that misses the cache often should suit the newer card.`,
        `On paper the RTX 4080 leads in peak FP32, ${b.fp32} against ${a.fp32}. The RTX 5070 Ti adds FP4 in its tensor cores and a PCI Express Gen 5 link.`,
      ],
      suits: [`People buying new. It has the faster memory, the newer cores and the lower limit of ${a.power}.`, `People who already own it. Nothing in these specifications makes the RTX 5070 Ti a clear upgrade.`],
      qa: [
        ['Is the RTX 5070 Ti an upgrade from the RTX 4080?', `Hardly. Memory capacity is the same and the peak FP32 rate is ${down('fp32')} lower. The gains are in bandwidth and in the newer tensor and ray tracing cores.`],
        ['Which has more cache, the RTX 5070 Ti or the RTX 4080?', `The RTX 4080, with ${b.l2} of L2 against ${a.l2}. The full chips behind the two cards have the same amount.`],
      ] })],
    ['rtx-5070', 'rtx-4080', ({ a, b, down, same }) => ({
      description: `RTX 5070 vs RTX 4080: ${down('cores')} fewer CUDA cores and ${a.mem} of memory, not ${b.mem}, but nearly the same bandwidth for ${down('power')} less power.`,
      verdict: `The RTX 4080 is the stronger card. The RTX 5070 has ${down('cores')} fewer CUDA cores and ${a.mem} of memory against ${b.mem}. What it offers in return is almost the same memory bandwidth, only ${down('bw')} lower, with a limit of ${a.power} and not ${b.power}.`,
      differs: [
        `The chips are a class apart. The RTX 5070 uses ${a.chip}, a ${a.area} die, and the RTX 4080 uses ${b.chip}, at ${b.area}. Both come from the same ${same('process').replace(/ \(.*/, '')} process, so the larger one simply holds more.`,
        `The narrower ${a.bus} bus of the RTX 5070 costs capacity more than speed. Its GDDR7 runs at ${a.rate}, which brings ${a.bw} against ${b.bw}. But six channels of 2 GB stop at ${a.mem}, where the eight of the RTX 4080 reach ${b.mem}.`,
        `Efficiency does not separate them. At the power limit, the RTX 5070 has a peak of ${a.perWatt} for each watt and the RTX 4080 has ${b.perWatt}.`,
      ],
      suits: [`People building a smaller or cooler computer, whose games and models fit in ${a.mem}.`, `People who play at high resolutions with large textures, or run models that need ${b.mem}.`],
      qa: [
        ['Is the RTX 5070 better than the RTX 4080?', `Not by its specifications. Its peak FP32 rate is ${a.fp32} against ${b.fp32}, and it has less memory. It is newer, supports FP4 and uses less power.`],
        ['Which older card does the RTX 5070 really replace?', `Look at the bus and the chip size. The RTX 4070 family has the same ${a.bus} bus and the same ${a.mem}, so the RTX 5070 is its successor. The RTX 5080 follows the RTX 4080.`],
      ] })],
    ['rtx-5060-ti', 'rtx-4070', ({ a, b, down, upB }) => ({
      description: `RTX 5060 Ti vs RTX 4070: ${down('cores')} fewer CUDA cores and ${down('bw')} less bandwidth, but a 16 GB version. Which one suits games and AI.`,
      verdict: `The RTX 4070 is the faster design on paper, and the RTX 5060 Ti can hold more. The RTX 4070 has ${upB('cores')} more CUDA cores and ${upB('bw')} more bandwidth, with ${b.mem} of memory. The RTX 5060 Ti is sold with ${a.mem}. The 16 GB version is the one to consider here, because 8 GB is a step down.`,
      differs: [
        `The RTX 5060 Ti uses all ${a.active} processors of ${a.chip}, a ${a.area} die. The RTX 4070 uses ${b.active} of ${b.allSms} on ${b.chip}, which is ${b.area}. Even with a quarter of its processors off, the larger chip has more left.`,
        `The bus is ${a.bus} on the RTX 5060 Ti and ${b.bus} on the RTX 4070. GDDR7 recovers most of that loss: ${a.bw} against ${b.bw}. A 128-bit bus has four channels, so the card can have 8 GB or 16 GB but not 12 GB.`,
        `The link to the computer differs as well. The RTX 5060 Ti has eight PCI Express lanes and the RTX 4070 has 16. That matters mainly on older boards, and when a game needs more memory than the card has.`,
      ],
      suits: [`People who want 16 GB at a limit of ${a.power}, for local AI or games with large textures.`, `People who value processing speed, and whose games fit in ${b.mem}.`],
      qa: [
        ['Is the 16 GB RTX 5060 Ti better for AI than the RTX 4070?', `For models that need more than ${b.mem}, yes, because they fit. For models that fit on both, the RTX 4070 has ${upB('bw')} more bandwidth, while the RTX 5060 Ti supports FP4.`],
        ['Does the RTX 5060 Ti use less power than the RTX 4070?', `A little. The limits are ${a.power} and ${b.power}, a difference of ${down('power')}.`],
      ] })],
    ['rtx-5060', 'rtx-4070', ({ a, b, down, upB }) => ({
      description: `RTX 5060 vs RTX 4070: ${down('cores')} fewer CUDA cores and ${a.mem} of memory, not ${b.mem}. Newer does not mean bigger. Chips compared.`,
      verdict: `The RTX 4070 is the better card, although the RTX 5060 is newer. It has ${upB('cores')} more CUDA cores, ${b.mem} of memory against ${a.mem}, and ${upB('bw')} more bandwidth. The RTX 5060 answers with a lower power limit, ${a.power} against ${b.power}.`,
      differs: [
        `The first digits of the name give the generation and the last two give the class. A 60 card has a small chip: ${a.chip} at ${a.area}, with ${a.active} processors in use. The 70 card of the generation before has ${b.active} on ${b.chip}, at ${b.area}.`,
        `Memory capacity is the gap that is hardest to work around. A game or model that needs a little more than ${a.mem} still fits on the RTX 4070. On the RTX 5060 the rest has to cross the PCI Express slot, and that card has only eight lanes.`,
        `Bandwidth is closer than the bus widths suggest. At ${a.rate}, GDDR7 gives the RTX 5060 ${a.bw} over ${a.bus}. The RTX 4070 has ${b.bw} over ${b.bus}.`,
      ],
      suits: [`People with a small case or power supply, who play games that fit in ${a.mem}.`, `Nearly everyone else, if the price is close. Capacity and processors both favour it.`],
      qa: [
        ['Should I replace an RTX 4070 with an RTX 5060?', `No. The peak FP32 rate would fall by ${down('fp32')} and the memory from ${b.mem} to ${a.mem}.`],
        ['What does the RTX 5060 have that the RTX 4070 lacks?', `FP4 in its tensor cores, newer ray tracing cores, a PCI Express Gen 5 link and a power limit ${down('power')} lower.`],
      ] })],
  ],
  'rtx-50': [
    ['rtx-5090', 'rtx-5080', ({ a, b, up, times }) => ({
      description: `RTX 5090 vs RTX 5080: ${times('cores')} the CUDA cores, ${times('mem')} the memory and ${up('power')} more power. The widest gap in the range, explained.`,
      verdict: `The RTX 5090 is about two RTX 5080s in one card. It has ${times('cores')} the CUDA cores, ${a.mem} of memory against ${b.mem}, and a bus twice as wide. No other neighbours in the desktop RTX 50 range are this far apart. Choose the RTX 5090 for its memory, and the RTX 5080 for work that fits in ${b.mem}.`,
      differs: [
        `The two cards use different chips. ${a.chip} is ${a.area}, close to the largest die that can be printed. ${b.chip} is ${b.area}, almost exactly half. The RTX 5080 is a complete ${b.chip}, while the RTX 5090 leaves ${a.off} of its ${a.allSms} processors off.`,
        `The power does not double. ${a.power} against ${b.power} is ${up('power')} more. The larger chip runs at a lower clock, ${a.clock} against ${b.clock}, and lower clocks need less voltage. That makes each operation cheaper.`,
        `The RTX 5080 has the faster memory chips, ${b.rate} against ${a.rate}, so its bandwidth is a little more than half: ${b.bw} against ${a.bw}.`,
      ],
      suits: [`People whose models, scenes or datasets need more than ${b.mem}, and who can supply and cool ${a.power}.`, `People who want a fast card for games and creative work without building the computer around it.`],
      qa: [
        ['Is the RTX 5080 a cut-down RTX 5090?', `No. It is a separate, smaller chip with nothing switched off. The cut-down versions of its ${b.chip} chip include the RTX 5070 Ti and the laptop RTX 5080 and RTX 5090.`],
        ['Does twice the hardware mean twice the frame rate?', `Not as a rule. The peak FP32 rate is ${times('fp32')} as high, but a game also waits for the CPU, for memory and for steps that do not split well over more processors.`],
      ] })],
    ['rtx-5070-ti', 'rtx-5080', ({ a, b, down, same }) => ({
      description: `RTX 5070 Ti vs RTX 5080: the same ${same('chip')} chip and ${same('mem')} of memory, with ${down('cores')} fewer cores and ${down('bw')} less bandwidth on the Ti.`,
      verdict: `The RTX 5070 Ti is an RTX 5080 with part of the chip switched off. Both use ${same('chip')} and have ${same('mem')} of GDDR7. The Ti gives up ${down('cores')} of the CUDA cores and ${down('bw')} of the bandwidth. Both can load the same models and textures, so the choice is about speed, not about what fits.`,
      differs: [
        `Making a ${a.area} die without a fault is hard. ${same('chip')} has ${b.allSms} processors. A chip with all of them working can be an RTX 5080. One with a bad cluster can still be an RTX 5070 Ti, which needs only ${a.active}.`,
        `The Ti also loses a quarter of the cache, ${a.l2} against ${b.l2}, and its rated clock is lower, ${a.clock} against ${b.clock}. Fewer cores at a lower clock add up to ${down('fp32')} less peak FP32, a larger gap than the core count suggests.`,
        `The memory bus is untouched. Only the chips on it are slower: ${a.rate}, against ${b.rate}. So each processor on the Ti has slightly more bandwidth, ${a.perSm} against ${b.perSm}.`,
      ],
      suits: [`People limited by memory capacity, not speed. For AI models that need up to ${a.mem}, it loads everything the RTX 5080 does.`, `People who want the full chip, or a Founders Edition card. NVIDIA made none for the RTX 5070 Ti.`],
      qa: [
        ['Is the RTX 5070 Ti a failed RTX 5080?', `Sometimes, but not always. Selling dies with a few faults as a lower model is normal in chip making. Dies that work fully can be sold that way too, and NVIDIA does not say how many are.`],
        ['How much less power does the RTX 5070 Ti use?', `Its limit is ${a.power} against ${b.power}, which is ${down('power')} less.`],
      ] })],
    ['rtx-5070-ti', 'rtx-5070', ({ a, b, up, same }) => ({
      description: `RTX 5070 Ti vs RTX 5070: a larger chip, ${up('cores')} more CUDA cores and ${a.mem} of memory, not ${b.mem}. Closer in name than in hardware.`,
      verdict: `The RTX 5070 Ti is a class above the RTX 5070, whatever the names suggest. It is built on the chip of the RTX 5080 and has ${up('cores')} more CUDA cores, ${a.mem} of memory against ${b.mem}, and ${up('bw')} more bandwidth. The power limit rises by only ${up('power')}.`,
      differs: [
        `The two cards hold different silicon. The RTX 5070 Ti uses ${a.chip}, a ${a.area} die. The RTX 5070 uses ${b.chip}, at ${b.area}. “Ti” does not always mean the same chip with more turned on. Here it means the next chip up.`,
        `Memory capacity follows from that. ${a.chip} has eight memory channels and ${b.chip} has six. With a 2 GB chip on each, you get ${a.mem} or ${b.mem}, and no setting can change it.`,
        `The cache is the one thing they share, at ${same('l2')}. On the RTX 5070 that is all its chip has. On the RTX 5070 Ti it is three quarters, spread over more processors.`,
      ],
      suits: [`People who use high resolutions or run AI models larger than ${b.mem}.`, `People with a small case. The Founders Edition is 242 mm long, and the limit is ${b.power}.`],
      qa: [
        ['Why does the RTX 5070 have less memory?', `Its chip has a ${b.bus} bus, against ${a.bus}. Each memory chip takes 32 of those wires, so there is room for six chips and not eight.`],
        ['Which is more efficient on paper?', `The RTX 5070 Ti. It is rated for ${a.perWatt} of FP32 per watt, against ${b.perWatt}. A wide chip at a modest clock usually beats a narrow chip pushed harder.`],
      ] })],
    ['rtx-5070', 'rtx-5060-ti', ({ a, b, up }) => ({
      description: `RTX 5070 vs RTX 5060 Ti: ${up('cores')} more CUDA cores and ${up('bw')} more bandwidth on the RTX 5070, but the 16 GB RTX 5060 Ti holds more.`,
      verdict: `The RTX 5070 is the faster design, and the 16 GB RTX 5060 Ti is the roomier one. The RTX 5070 has ${up('cores')} more CUDA cores and ${up('bw')} more bandwidth, with ${a.mem} of memory. For games, start with the RTX 5070. For AI models between ${a.mem} and 16 GB, the RTX 5060 Ti can load what the RTX 5070 cannot.`,
      differs: [
        `Capacity and speed usually rise together. Here they do not, and the bus explains why. ${a.chip} has six memory channels, so 2 GB chips give ${a.mem}. ${b.chip} has only four, which gives 8 GB, or 16 GB with two chips on each channel.`,
        `Doubling up adds no speed. The 16 GB card still moves ${b.bw}, against ${a.bw}. It can hold a larger model but reads it more slowly.`,
        `The RTX 5070 is also the bigger piece of silicon, ${a.area} against ${b.area}. It has ${up('l2')} more cache, and it connects with sixteen PCI Express lanes where the RTX 5060 Ti has eight. It needs ${a.num('power') - b.num('power')} W more.`,
      ],
      suits: [`People who mainly play games, or whose models fit in ${a.mem}.`, `People who want 16 GB on a ${b.power} card. The 8 GB version gives up that advantage.`],
      qa: [
        ['Is 16 GB on the RTX 5060 Ti better than 12 GB on the RTX 5070?', `Only for work that needs more than ${a.mem}. Below that line the extra memory sits empty, and the RTX 5070 has ${up('bw')} more bandwidth and ${up('fp32')} more peak arithmetic.`],
        ['Do they use the same chip?', `No. The RTX 5070 uses ${a.chip} with ${a.active} of ${a.allSms} processors active. The RTX 5060 Ti uses a complete ${b.chip} with ${b.active}.`],
      ] })],
    ['rtx-5070', 'rtx-5060', ({ a, b, up, same }) => ({
      description: `RTX 5070 vs RTX 5060: ${up('cores')} more CUDA cores, ${a.mem} against ${b.mem} and twice the PCI Express lanes, for ${up('power')} more power.`,
      verdict: `The RTX 5070 is a full class above the RTX 5060. It has ${up('cores')} more CUDA cores, ${up('bw')} more bandwidth, and ${a.mem} of memory against ${b.mem}. The RTX 5060 answers with a limit of ${b.power}, against ${a.power}, which suits a small or older computer.`,
      differs: [
        `Every part of the RTX 5070 is larger. Its ${a.chip} die is ${a.area}, against ${b.area} for the ${b.chip} in the RTX 5060. It has six memory channels in place of four, and ${a.l2} of cache in place of ${b.l2}.`,
        `Both run their memory at ${same('rate')}, so bandwidth and capacity grow in step with the channels: half as much again. The core count grows a little more than that, so each processor on the RTX 5060 is slightly better supplied, at ${b.perSm} against ${a.perSm}.`,
        `The connection differs too. The RTX 5060 has eight PCI Express lanes and the RTX 5070 has sixteen. That matters most when a game does not fit in memory and data has to come from the computer.`,
      ],
      suits: [`People who play at higher resolutions or want room above ${b.mem}.`, `People with a modest power supply, who play games that fit in ${b.mem}.`],
      qa: [
        ['Which of the two is more efficient on paper?', `The RTX 5060. It is rated for ${b.perWatt} of FP32 per watt at its limit, against ${a.perWatt}. The RTX 5070 delivers more in total, and pays for it in power.`],
        ['Is there a card between them?', `Yes, the RTX 5060 Ti. It is the full version of the RTX 5060 chip, and it can be bought with 16 GB, more than the RTX 5070 has.`],
      ] })],
    ['rtx-5060-ti', 'rtx-5060', ({ a, b, up, same }) => ({
      description: `RTX 5060 Ti vs RTX 5060: one ${same('chip')} chip and the same ${same('bw')} bandwidth. The Ti has ${up('cores')} more cores and a 16 GB version.`,
      verdict: `Both cards use the same ${same('chip')} chip, and the RTX 5060 Ti has ${up('cores')} more cores switched on. Bandwidth, bus and cache are identical. The stronger reason to pick the Ti is its 16 GB version, because the RTX 5060 comes only with ${b.mem}.`,
      differs: [
        `The RTX 5060 Ti is a full chip, with all ${a.active} processors in use. The RTX 5060 has ${b.active}, so one in six is off. NVIDIA left the memory side whole on both: ${same('bus')}, ${same('rate')} and ${same('l2')} of cache.`,
        `That gives the RTX 5060 more bandwidth to share out. Each of its processors has ${b.perSm}, against ${a.perSm} on the Ti. When memory is the limit, the gap between them should be smaller than the core count suggests.`,
        `Power follows the cores: ${a.power} against ${b.power}, or ${up('power')} more.`,
      ],
      suits: [`People who want 16 GB for local AI or texture-heavy games. The 8 GB version is a harder choice against the RTX 5060.`, `People who play games that fit in ${b.mem} and want the smaller power draw.`],
      qa: [
        ['Does the 16 GB RTX 5060 Ti have a wider bus?', `No. It is still ${same('bus')} and ${same('bw')}. Two memory chips share each channel, so capacity doubles and speed does not.`],
        ['Do they both use eight PCI Express lanes?', `Yes, both are Gen 5 with eight lanes. In an older Gen 4 slot, each gets half of that speed.`],
      ] })],
    ['rtx-5060', 'rtx-5050', ({ a, b, up, same }) => ({
      description: `RTX 5060 vs RTX 5050: ${up('cores')} more CUDA cores and faster GDDR7 memory for only ${a.num('power') - b.num('power')} W more. Both have ${same('mem')}. Chips compared.`,
      verdict: `The RTX 5060 is much more card for very little more power. It has ${up('cores')} more CUDA cores and ${up('bw')} more bandwidth, and its limit is ${a.power} against ${b.power}. Both have ${same('mem')}. The RTX 5050 makes sense only when it costs clearly less.`,
      differs: [
        `The RTX 5050 is a complete ${b.chip}, the smallest Blackwell chip, with ${b.active} processors. The RTX 5060 is a ${a.chip} with ${a.off} of ${a.allSms} switched off. A cut-down larger chip beats a whole small one here.`,
        `The memory is a different type. The RTX 5050 is the only desktop card of its series on GDDR6, at ${b.rate}. The RTX 5060 has GDDR7 at ${a.rate}, on a bus of the same width, ${same('bus')}.`,
        `On paper the RTX 5060 gives ${a.perWatt} of FP32 per watt and the RTX 5050 only ${b.perWatt}. Part of the reason is that memory, fans and power circuits use a share of the budget that hardly shrinks with the chip.`,
      ],
      suits: [`Nearly everyone choosing between the two.`, `People with light needs who find it for much less, or whose power supply has no room above ${b.power}.`],
      qa: [
        ['Why does the laptop RTX 5050 have faster memory than the desktop card?', `The ${b.chip} chip can use both types. The laptop version has GDDR7, because it moves more data for each unit of energy. The desktop card has GDDR6, which is a choice about cost.`],
        ['Do they have the same cache?', `No. The RTX 5060 has ${a.l2}. The RTX 5050 is listed with ${b.l2}, three quarters of what its chip carries.`],
      ] })],
    ['rtx-5080', 'rtx-5070', ({ a, b, up }) => ({
      description: `RTX 5080 vs RTX 5070: ${up('cores')} more CUDA cores, ${up('bw')} more bandwidth and ${a.mem} of memory against ${b.mem}, for ${up('power')} more power.`,
      verdict: `The RTX 5080 is a much larger step above the RTX 5070 than the names suggest. It has ${up('cores')} more CUDA cores, ${up('bw')} more bandwidth and ${a.mem} of memory against ${b.mem}. Between them sits the RTX 5070 Ti, which has the memory size of the RTX 5080 and most of its bandwidth.`,
      differs: [
        `They use different chips. The RTX 5080 is a complete ${a.chip} with ${a.active} processors on ${a.area}. The RTX 5070 has ${b.active} of ${b.allSms} on ${b.chip}, a ${b.area} die.`,
        `The bus goes from ${b.bus} to ${a.bus}, and the RTX 5080 also has the fastest memory of the two, ${a.rate} against ${b.rate}. That brings ${a.bw} against ${b.bw}.`,
        `Processors grow faster than bandwidth, so each one on the RTX 5080 has less to work with: ${a.perSm} against ${b.perSm}. In work that waits for memory, the gap will be nearer to the ${up('bw')} than to the ${up('cores')}.`,
      ],
      suits: [`People who play at 4K, render, or run models that need ${a.mem}.`, `People who play at 1440p and want a card with a limit of ${b.power}, if ${b.mem} is enough.`],
      qa: [
        ['How much faster is the RTX 5080 than the RTX 5070?', `Its peak FP32 rate is ${up('fp32')} higher, ${a.fp32} against ${b.fp32}. Real gains are usually smaller than the peak, and depend on the game and on the resolution.`],
        ['Is there a card between the RTX 5070 and the RTX 5080?', `Yes, the RTX 5070 Ti. It uses the same ${a.chip} chip as the RTX 5080 with 70 processors active, and has 16 GB of memory at 896 GB/s.`],
      ] })],
  ],
  'rtx-40': [
    ['rtx-4080-super', 'rtx-4080', ({ a, b, up, same }) => ({
      description: `RTX 4080 SUPER vs RTX 4080: ${up('cores')} more CUDA cores and ${up('bw')} more bandwidth on the same ${same('chip')} chip. Why the two are so close.`,
      verdict: `The RTX 4080 SUPER and the RTX 4080 are nearly the same card. The SUPER has ${up('cores')} more CUDA cores and ${up('bw')} more bandwidth. The ${same('chip')} chip, the ${same('mem')} of memory, the cache and the ${same('power')} limit are the same. Buy whichever costs less.`,
      differs: [
        `The RTX 4080 has ${b.active} of ${b.allSms} processors active. The SUPER turns on the last ${b.off}, which makes it a complete ${same('chip')}.`,
        `The memory chips are a faster grade, ${a.rate} against ${b.rate}, on the same ${same('bus')} bus. That gives ${a.bw} against ${b.bw}.`,
        `Everything else matches, so there is no job that one can do and the other cannot. Peak FP32 differs by ${up('fp32')}, which includes a slightly higher clock.`,
      ],
      suits: [`People choosing between the two at the same price.`, `People who find it cheaper, and anyone who already has one.`],
      qa: [
        ['Is the RTX 4080 SUPER worth it over the RTX 4080?', `Only at about the same price. A gain of ${up('cores')} in cores and ${up('bw')} in bandwidth is hard to notice in use.`],
        ['Do the RTX 4080 and RTX 4080 SUPER have the same VRAM?', `Yes. Both have ${same('mem')} of ${same('type')} on a ${same('bus')} bus. Only the speed differs a little.`],
      ] })],
    ['rtx-4070-super', 'rtx-4070', ({ a, b, up, same }) => ({
      description: `RTX 4070 SUPER vs RTX 4070: ${up('cores')} more CUDA cores and a third more cache for ${up('power')} more power. Memory is the same ${same('mem')}.`,
      verdict: `The RTX 4070 SUPER is a real step up from the RTX 4070, unlike some refreshes. It has ${up('cores')} more CUDA cores and ${up('l2')} more cache for ${up('power')} more power. The memory does not change: ${same('mem')} at ${same('bw')} on both.`,
      differs: [
        `Both use ${same('chip')}. The RTX 4070 has ${b.active} of ${b.allSms} processors switched on and the SUPER has ${a.active}, so most of what was disabled is in use.`,
        `The cache goes from ${b.l2} to ${a.l2}, the full amount on the chip. That helps, because the extra processors have to share the same ${same('bw')}. Each one gets ${a.perSm}, against ${b.perSm}.`,
        `The clock is the same, ${same('clock')}, so the peak FP32 rate rises in step with the cores, from ${b.fp32} to ${a.fp32}. The power limit rises by less, from ${b.power} to ${a.power}.`,
      ],
      suits: [`Most buyers. It has more of the same chip, for a small rise in power.`, `People who find it clearly cheaper, or whose work is limited by memory and not by processors.`],
      qa: [
        ['Does the RTX 4070 SUPER have more VRAM than the RTX 4070?', `No, both have ${same('mem')}. For 16 GB in this family, look at the RTX 4070 Ti SUPER, which uses a larger chip.`],
        ['Are there two versions of the RTX 4070?', `Yes. The original has GDDR6X memory. A later one uses plain GDDR6 at 20 Gb/s, which costs about 5% of the bandwidth. This comparison uses the original.`],
      ] })],
    ['rtx-4060-ti', 'rtx-4060', ({ a, b, up, same }) => ({
      description: `RTX 4060 Ti vs RTX 4060: ${up('cores')} more CUDA cores, but only ${up('bw')} more bandwidth. Different chips, the same narrow ${same('bus')} bus.`,
      verdict: `The RTX 4060 Ti has far more processing than the RTX 4060 and hardly any more memory speed. It has ${up('cores')} more CUDA cores and only ${up('bw')} more bandwidth. It is also sold with 16 GB, while the RTX 4060 has ${b.mem}. The RTX 4060 is the low-power choice, at ${b.power} against ${a.power}.`,
      differs: [
        `The chips are different. The RTX 4060 Ti uses ${a.chip}, a ${a.area} die, with ${a.active} of ${a.allSms} processors active. The RTX 4060 uses all ${b.active} of ${b.chip}, at ${b.area}.`,
        `Both have a ${same('bus')} bus, and the memory speeds are close, ${a.rate} and ${b.rate}. Each processor on the RTX 4060 Ti therefore gets less, ${a.perSm} against ${b.perSm}. Its larger cache, ${a.l2} against ${b.l2}, is there to make up for that.`,
        `The difference shows most when a game fits in the cache well, as it tends to at 1080p. At higher resolutions more requests go to memory, where the two are almost equal.`,
      ],
      suits: [`People who play at high frame rates at 1080p, or want the 16 GB version for local AI.`, `People who want a small, quiet card for games that fit in ${b.mem}.`],
      qa: [
        ['Is the 16 GB RTX 4060 Ti faster than the 8 GB one?', `Its processors and its ${a.bw} of bandwidth are the same. It pulls ahead only when a game or a model needs more than 8 GB.`],
        ['Do the RTX 4060 Ti and RTX 4060 use the same chip?', `No. The Ti has ${a.chip} with ${a.transistors} transistors, and the RTX 4060 has ${b.chip} with ${b.transistors}.`],
      ] })],
  ],
  workstations: [
    ['rtx-pro-6000-blackwell', 'h100', ({ a, b, down, up, upB, timesB }) => ({
      description: `RTX PRO 6000 Blackwell vs H100: ${a.mem} against ${b.mem}, but ${timesB('bw')} the memory bandwidth on the H100. Which AI jobs suit each.`,
      note: 'These figures are for the workstation card and for the H100 SXM5 module. The H100 PCIe and H100 NVL cards have other figures.',
      verdict: `The RTX PRO 6000 Blackwell holds more, and the H100 moves data faster. The PRO card has ${a.mem} of memory against ${b.mem}, and supports FP4. The H100 has ${timesB('bw')} the bandwidth, and NVLink to join eight GPUs. Choose the PRO card for one large model on one card, and the H100 for serving many users or for training across GPUs.`,
      differs: [
        `Memory type explains most of it. The PRO card has GDDR7 chips on the circuit board, over ${a.bus.replace('-bit', '')} wires. The H100 has HBM3 stacks inside its package, over ${b.bus.replace('-bit', '')}. For each processor that is ${a.perSm} against ${b.perSm}.`,
        `For a chatbot with one user, this sets the pace. A model reads its active weights once for every word it writes. Reading the whole memory takes ${a.readMs} on the PRO card and ${b.readMs} on the H100.`,
        `The PRO card is the newer chip, from ${a.year} against ${b.year}. Its tensor cores accept FP4, which halves the size of a model against FP8. It also has ray tracing cores and display outputs, which the H100 lacks. The H100 has ${b.fp64} of FP64 for science and NVLink at ${b.nvlink}. NVIDIA’s pages for the PRO card list no NVLink.`,
      ],
      suits: [`One person or a small team, running a model that fits in ${a.mem} on a single card, or mixing AI with rendering. It fits an ordinary workstation that can supply ${a.power}.`, `Training, and serving many users at once, where bandwidth and the link between GPUs count for more than capacity.`],
      qa: [
        ['Is the RTX PRO 6000 faster than an H100?', `In plain FP32 it is rated ${up('fp32')} higher. In memory bandwidth it is ${down('bw')} lower, and most language models wait for memory. The answer depends on the job, and we publish specifications here, not benchmarks.`],
        ['Can the RTX PRO 6000 use NVLink like the H100?', `NVIDIA’s product pages for it list no NVLink. Several cards in one computer exchange data over PCI Express Gen 5. An H100 module has ${b.nvlink} of NVLink as well.`],
        ['Does the server version have the same bandwidth?', `Not according to NVIDIA. Its page for the RTX PRO 6000 Server Edition lists a lower bandwidth than its page for the workstation card. Check which version a cloud service rents.`],
      ] })],
    ['rtx-pro-6000-blackwell', 'rtx-5090', ({ a, b, up, times, same }) => ({
      description: `RTX PRO 6000 Blackwell vs RTX 5090: the same ${same('chip')} chip and bandwidth, ${times('mem')} the memory and ${up('cores')} more CUDA cores.`,
      verdict: `The RTX PRO 6000 Blackwell is the RTX 5090 chip with ${times('mem')} the memory: ${a.mem} against ${b.mem}. It has ${up('cores')} more CUDA cores and the same ${same('bw')} of bandwidth. If your work fits in ${b.mem}, the RTX 5090 does most of the same job. If it does not, only the PRO card will hold it.`,
      differs: [
        `Both cards use ${same('chip')}. The PRO 6000 turns on ${a.active} of its ${a.allSms} processors and the RTX 5090 turns on ${b.active}. It also has the full ${a.l2} of cache, against ${b.l2}.`,
        `The bus is the same ${same('bus')} on both, so the extra memory adds capacity and no speed. Reading all ${a.mem} takes ${a.readMs}, against ${b.readMs} for ${b.mem}. A model that fills the PRO card therefore takes about three times as long over each word as one that fills the RTX 5090.`,
        `Peak FP32 is ${up('fp32')} higher, from the extra cores and a higher rated clock, on nearly the same power: ${a.power} against ${b.power}.`,
      ],
      suits: [`People who run or tune AI models that need more than ${b.mem}, or who render very large scenes. A 300 W Max-Q version lets several cards share one computer.`, `People who play games, create, or run models that fit in ${b.mem}.`],
      qa: [
        ['Is one RTX PRO 6000 the same as three RTX 5090 cards?', `Only in capacity. Three RTX 5090 cards have three times the bandwidth and many more cores, but a model must be split between them. The PRO card keeps the whole model in one memory, at up to ${a.power}.`],
        ['Will the RTX PRO 6000 run games faster?', `It has ${up('cores')} more cores with the same bandwidth, so the hardware is slightly ahead on paper. That is not why it exists. Nearly all of the difference is in memory.`],
        ['Is the RTX PRO 6000 a full chip?', `Almost. Only ${a.off} of ${a.allSms} processors are off.`],
      ] })],
    ['rtx-6000-ada', 'rtx-4090', ({ a, b, up, down, times, same }) => ({
      description: `RTX 6000 Ada vs RTX 4090: one ${same('chip')} chip, two jobs. ${a.mem} against ${b.mem}, with ${down('power')} less power on the RTX 6000 Ada.`,
      verdict: `The RTX 6000 Ada has twice the memory of the RTX 4090, ${a.mem} against ${b.mem}, and a power limit ${down('power')} lower. Both use ${same('chip')}. The RTX 4090 has slightly more bandwidth and a higher power budget. The choice comes down to whether you need more than ${b.mem}.`,
      differs: [
        `The RTX 6000 Ada is the more complete chip. It uses ${a.active} of ${a.allSms} processors and all ${a.l2} of cache. The RTX 4090 uses ${b.active} and ${b.l2}.`,
        `The memory type differs for a reason. The RTX 4090 has GDDR6X at ${b.rate}. The workstation card has ordinary GDDR6 at ${a.rate}, which runs cooler, with a second set of chips on the back of the board. It gives up ${down('bw')} of the bandwidth to double the capacity.`,
        `The listed peak rates are close, ${a.fp32} and ${b.fp32}, but a chip held to ${a.power} has less room to stay at its top clock in heavy work. The RTX 6000 Ada has a blower, which pushes its heat out of the case, so cards can sit side by side.`,
      ],
      suits: [`People who need ${a.mem} in one card, or several cards in one workstation.`, `People with one card, whose work fits in ${b.mem} and gains from the higher power limit.`],
      qa: [
        ['Is the RTX 6000 Ada faster than the RTX 4090?', `Its peak FP32 rate is ${up('fp32')} higher on paper. In long, heavy work the lower power limit can cancel that. The clear advantage is capacity, at ${times('mem')} the RTX 4090.`],
        ['Is the RTX 6000 Ada the same as the RTX PRO 6000?', `No. The RTX PRO 6000 Blackwell is the next generation, with a GB202 chip and 96 GB of GDDR7.`],
      ] })],
    ['rtx-pro-6000-blackwell', 'rtx-6000-ada', ({ a, b, up, times }) => ({
      description: `RTX PRO 6000 Blackwell vs RTX 6000 Ada: ${times('mem')} the memory and ${up('bw')} more bandwidth, at ${times('power')} the power limit.`,
      verdict: `The RTX PRO 6000 Blackwell doubles the memory of the RTX 6000 Ada, from ${b.mem} to ${a.mem}, and has ${up('bw')} more bandwidth. It also doubles the power limit, from ${b.power} to ${a.power}. For AI it is a large upgrade. In a workstation with several cards, plan for the heat or look at the 300 W Max-Q version.`,
      differs: [
        `The names are close, and the products are a generation apart. The newer card has ${a.chip}, at ${a.area}. The older one has ${b.chip}, at ${b.area}. Both are nearly complete chips, with ${a.off} and ${b.off} processors off.`,
        `Memory improved most. The bus grew from ${b.bus} to ${a.bus}, and GDDR7 at ${a.rate} replaced GDDR6 at ${b.rate}. Capacity grew slightly more than speed, so reading all of it takes ${a.readMs}, against ${b.readMs}.`,
        `Arithmetic per watt went the other way on paper. At the listed limits, the older card is rated for ${b.perWatt} of FP32 per watt and the newer one for ${a.perWatt}. The full PRO 6000 is set up for speed, not for efficiency.`,
      ],
      suits: [`People who have outgrown ${b.mem}, or whose models wait for memory. Its tensor cores also handle FP4, which halves the size of a model against FP8.`, `People with working software, several cards in one case, and models that fit in ${b.mem}.`],
      qa: [
        ['Which card is newer?', `The RTX PRO 6000 Blackwell, released in ${a.year}. The RTX 6000 Ada is from ${b.year}.`],
        ['Can the RTX PRO 6000 replace an RTX 6000 Ada in the same computer?', `Not without checking. The standard card draws up to ${a.power}, twice as much, and its fans blow air through the card. The older card is a blower that pushes heat out of the back. The Max-Q version has the same 300 W limit as the older card.`],
      ] })],
  ],
  'rtx-30': [
    ['rtx-4060', 'rtx-3060', ({ a, b, up, down, upB, times }) => ({
      description: `RTX 4060 vs RTX 3060: ${up('fp32')} more peak FP32 for ${down('power')} less power, but ${a.mem} of memory against ${b.mem}. Which one to keep.`,
      verdict: `The RTX 4060 is the more efficient card, and the RTX 3060 holds more. The newer card has a ${up('fp32')} higher peak FP32 rate with ${down('power')} less power. The older one has ${b.mem} of memory against ${a.mem} and ${upB('bw')} more bandwidth. For games that fit in 8 GB, choose the RTX 4060. For local AI models, the extra memory of the RTX 3060 counts for more.`,
      differs: [
        `The RTX 4060 has fewer CUDA cores, ${a.cores} against ${b.cores}. It makes up for that with clock speed: ${a.clock} against ${b.clock}. The smaller transistors of the newer process allow it. Its ${a.chip} die is ${a.area}, against ${b.area} for ${b.chip}, and still has more transistors.`,
        `The memory bus shrank from ${b.bus} to ${a.bus}, and the bandwidth from ${b.bw} to ${a.bw}. In return the RTX 4060 has ${a.l2} of L2 cache, ${times('l2')} the ${b.l2} of the RTX 3060. When data is in the cache, the narrow bus does not matter. When it is not, it does.`,
        `At their limits, the RTX 4060 is rated for ${a.perWatt} of FP32 per watt and the RTX 3060 for ${b.perWatt}. The newer card also has Ada’s third generation of ray tracing cores, and NVIDIA offers DLSS frame generation from the RTX 40 series on.`,
      ],
      suits: [`People buying a card for games at 1080p, or with a small power supply. It needs only ${a.power}.`, `People who already own one, and people who need ${b.mem} for AI models or large textures. Look for the ${b.mem} version: a later one has 8 GB and a narrower bus.`],
      qa: [
        ['Is it worth upgrading from an RTX 3060 to an RTX 4060?', `On paper it is a small step. You gain ${up('fp32')} in peak arithmetic and lose ${b.num('mem') - a.num('mem')} GB of memory. An RTX 4060 Ti or RTX 5060 Ti with 16 GB avoids the loss.`],
        [`Why does the older card have more memory?`, `Because of the bus. Memory comes in one chip for each 32 bits. The RTX 3060 has six channels with 2 GB each, which makes ${b.mem}. The RTX 4060 has four, which makes ${a.mem}.`],
        ['Which is better for running AI models at home?', `The RTX 3060, if the model needs more than ${a.mem}. A model that does not fit runs far slower or not at all. For a model that fits in both, the RTX 3060 also reads its memory ${upB('bw')} faster.`],
      ] })],
    ['rtx-5060', 'rtx-3060', ({ a, b, up, down, times }) => ({
      description: `RTX 5060 vs RTX 3060: ${up('fp32')} more peak FP32 and ${up('bw')} more bandwidth, with ${a.mem} of memory against ${b.mem}. Two generations compared.`,
      verdict: `The RTX 5060 is the faster design in every figure except capacity. It has ${up('fp32')} more peak FP32, ${up('bw')} more bandwidth and a lower power limit, ${a.power} against ${b.power}. But it has ${a.mem} of memory, and the RTX 3060 has ${b.mem}. If you often fill more than ${a.mem}, the upgrade can disappoint.`,
      differs: [
        `The core counts are close, ${a.cores} against ${b.cores}. The clock is not: ${a.clock} against ${b.clock}. Two generations of smaller transistors went into speed and cache, not into more cores.`,
        `The RTX 5060 has a narrower bus, ${a.bus} against ${b.bus}, and still moves more data. Its GDDR7 carries ${a.rate}, and the GDDR6 of the RTX 3060 carries ${b.rate}. That gives ${a.bw} against ${b.bw}.`,
        `The cache grew from ${b.l2} to ${a.l2}. The newer card also has tensor cores that work in FP4 and FP8. The RTX 3060 has neither format, so small AI models gain more than the FP32 figure suggests, as long as they fit.`,
      ],
      suits: [`People who play at 1080p and want DLSS frame generation and lower power.`, `People who own the ${b.mem} card and use the whole of it.`],
      qa: [
        ['Is the RTX 5060 a good upgrade from an RTX 3060?', `For speed, yes: the peak FP32 rate is ${times('fp32')} as high. For memory, no. The RTX 5060 Ti with 16 GB is the step that gains in both.`],
        ['Does the RTX 5060 need a new motherboard?', `No. It uses ${a.val.pcie.split(' × ')[1]} lanes of PCI Express Gen 5 and also works in older slots, at the speed of the slot. The RTX 3060 has 16 lanes, so on an old Gen 3 board it has the wider link.`],
      ] })],
    ['rtx-4070', 'rtx-3080', ({ a, b, down, up, upB }) => ({
      description: `RTX 4070 vs RTX 3080: almost the same peak FP32, for ${down('power')} less power. ${a.mem} against ${b.mem}, and the older card has ${upB('bw')} more bandwidth.`,
      verdict: `The RTX 4070 matches the RTX 3080 in peak arithmetic, ${a.fp32} against ${b.fp32}, and needs ${a.power} where the older card needs ${b.power}. It has a little more memory, ${a.mem} against ${b.mem}. This is an upgrade in heat, noise and features, not in raw speed. An RTX 3080 owner has little reason to pay for it.`,
      differs: [
        `The two reach the same figure in opposite ways. The RTX 3080 has ${b.cores} CUDA cores at ${b.clock}. The RTX 4070 has ${a.cores} at ${a.clock}, on a die less than half the size: ${a.area} against ${b.area}.`,
        `The older card has the wider bus, ${b.bus} against ${a.bus}, and moves ${b.bw} against ${a.bw}. The RTX 4070 answers with ${a.l2} of L2 cache, where the RTX 3080 has ${b.l2}.`,
        `For each watt at the limit, the RTX 4070 is rated for ${a.perWatt} of FP32 and the RTX 3080 for ${b.perWatt}. It also adds AV1 video encoding and DLSS frame generation, which NVIDIA does not offer on the RTX 30 series.`,
      ],
      suits: [`People buying today, above all for a small or quiet computer.`, `People who already own one. It is still level in peak FP32 and ahead in bandwidth.`],
      qa: [
        ['Should I replace an RTX 3080 with an RTX 4070?', `Only for the lower power, the newer features or the extra ${a.num('mem') - b.num('mem')} GB. For more speed, look at least one step higher, such as the RTX 5070 Ti.`],
        ['Which one is better at high resolutions?', `The figures point both ways. The RTX 3080 has ${upB('bw')} more bandwidth, which helps when data misses the cache. The RTX 4070 has more memory. We have not measured either card, so check tests of the games you play.`],
      ] })],
    ['rtx-4090', 'rtx-3090', ({ a, b, up, times, same }) => ({
      description: `RTX 4090 vs RTX 3090: ${times('fp32')} the peak FP32 and ${up('cores')} more CUDA cores, but the same ${same('mem')} and only ${up('bw')} more bandwidth.`,
      verdict: `The RTX 4090 computes much faster, and it holds exactly as much. It has ${times('fp32')} the peak FP32 rate of the RTX 3090 and ${up('cores')} more CUDA cores. Both have ${same('mem')} of ${same('type')}, and bandwidth rises by only ${up('bw')}. For running language models at home, that makes the RTX 3090 closer than its age suggests.`,
      differs: [
        `The gain comes from a better process. The RTX 4090 die is slightly smaller, ${a.area} against ${b.area}, but it has ${times('transistors')} the transistors. They went into more cores, a clock of ${a.clock} against ${b.clock}, and ${a.l2} of L2 cache against ${b.l2}.`,
        `The memory is almost the same. Both have a ${same('bus')} bus, at ${a.rate} and ${b.rate}. The RTX 3090 needs 24 chips on both sides of the board to reach ${same('mem')}. The RTX 4090 uses 12 larger ones, all on the front.`,
        `The power limit went from ${b.power} to ${a.power}. For each watt, the newer card is rated for ${a.perWatt} of FP32, against ${b.perWatt}. It also has FP8 in its tensor cores. In exchange, it lost NVLink, which can join two RTX 3090 cards.`,
      ],
      suits: [`People who want the speed for rendering, high resolutions or AI work that is limited by arithmetic.`, `People who want ${same('mem')} and do not need the newest cores, or who want two cards joined by NVLink. Half of its memory chips are on the back, so check the cooling of a used card.`],
      qa: [
        ['Is the RTX 3090 still good for AI?', `For models that fit in ${same('mem')}, yes. Writing text one word-piece at a time is limited by bandwidth, and the RTX 4090 has only ${up('bw')} more. For training and for making images, arithmetic matters more, and the RTX 4090 is far ahead.`],
        ['Do two RTX 3090 cards add up to one larger memory?', `Not by themselves. Software has to split the model over the two cards. NVLink makes the exchange between them faster, and many AI programs can also do it over PCI Express.`],
      ] })],
    ['rtx-3090', 'rtx-3080', ({ a, b, up, times, same }) => ({
      description: `RTX 3090 vs RTX 3080: the same ${same('chip')} chip and ${up('cores')} more CUDA cores, but ${times('mem')} the memory. When 24 GB is worth it.`,
      verdict: `The RTX 3090 is an RTX 3080 with more memory and a little more of everything else. Both use the ${same('chip')} chip. The RTX 3090 has ${up('cores')} more CUDA cores, ${up('bw')} more bandwidth and ${a.mem} against ${b.mem}. For games the cards are close. For AI models and large 3D scenes, the memory decides.`,
      differs: [
        `One chip, two cuts. The RTX 3090 runs ${a.active} of ${a.allSms} processors and the RTX 3080 runs ${b.active}. The peak FP32 rates are ${a.fp32} and ${b.fp32}, a difference of ${up('fp32')}.`,
        `The RTX 3090 uses all twelve memory channels, and the RTX 3080 uses ten. The larger card also puts two chips on each channel, one on either side of the board. That is how it reaches ${times('mem')} the capacity with a bus that is only a little wider.`,
        `The power limits are near each other, ${a.power} and ${b.power}. The sizes are not: the Founders Edition of the RTX 3090 is three slots thick, and that of the RTX 3080 is two.`,
      ],
      suits: [`People who need more than ${b.mem}: local AI models, video work and large 3D scenes. It is also the one with NVLink.`, `People who mainly play games and can work within ${b.mem}.`],
      qa: [
        ['Is the RTX 3090 much faster than the RTX 3080 in games?', `The hardware gap is small, ${up('fp32')} in peak FP32 and ${up('bw')} in bandwidth. The difference is larger only when a game needs more than ${b.mem}.`],
        ['Was there an RTX 3080 with 12 GB?', `Yes, from January 2022. It has 8,960 cores and a 384-bit bus, which puts it between these two cards. This page compares the original with ${b.mem}.`],
      ] })],
    ['rtx-3080', 'rtx-3070', ({ a, b, up }) => ({
      description: `RTX 3080 vs RTX 3070: a larger chip with ${up('cores')} more CUDA cores and ${up('bw')} more bandwidth, for ${up('power')} more power. Specs compared.`,
      verdict: `The RTX 3080 is a clear step above the RTX 3070, because it uses a larger chip. It has ${up('cores')} more CUDA cores and ${up('bw')} more memory bandwidth, with ${a.mem} against ${b.mem}. It costs ${up('power')} more power: ${a.power} against ${b.power}. The RTX 3070 is the easier card to cool and to fit.`,
      differs: [
        `The RTX 3080 uses ${a.chip}, a ${a.area} die that it shares with the RTX 3090. The RTX 3070 uses ${b.chip}, which is ${b.area} and has ${b.allSms} processors at most. The larger chip is heavily cut, with ${a.off} processors off, and still has far more of them.`,
        `The memory is a different type. GDDR6X on the RTX 3080 carries ${a.rate} on a ${a.bus} bus. GDDR6 on the RTX 3070 carries ${b.rate} on ${b.bus}. The result is ${a.bw} against ${b.bw}.`,
        `Peak FP32 rises by ${up('fp32')}, about in step with power. At the limit, one is rated for ${a.perWatt} per watt and the other for ${b.perWatt}.`,
      ],
      suits: [`People with a high-resolution screen, or work that waits for memory.`, `People with a smaller case or power supply. It draws ${b.power}.`],
      qa: [
        ['Is 8 GB on the RTX 3070 a problem?', `It can be. Neither card has much: ${b.mem} and ${a.mem}. A game or model that needs more has to move data over PCI Express, which is far slower. If memory is your main concern, the RTX 3060 has 12 GB.`],
        ['Do the RTX 3080 and RTX 3070 use the same chip?', `No. They use ${a.chip} and ${b.chip}. The RTX 3080 shares its chip with the RTX 3090.`],
      ] })],
    ['rtx-3070', 'rtx-3060', ({ a, b, up, upB }) => ({
      description: `RTX 3070 vs RTX 3060: ${up('fp32')} more peak FP32 on the RTX 3070, ${upB('mem')} more memory on the RTX 3060. Which matters for you.`,
      verdict: `The RTX 3070 is much the faster card, and the RTX 3060 has more memory. The RTX 3070 has ${up('cores')} more CUDA cores and ${up('bw')} more bandwidth. The RTX 3060 has ${b.mem} against ${a.mem}. Take the RTX 3070 for games and the RTX 3060 for AI models that need the room.`,
      differs: [
        `They use different chips. ${a.chip} is ${a.area} with ${a.transistors} transistors, and ${b.chip} is ${b.area} with ${b.transistors}. Both cards leave only one pair of processors off.`,
        `The odd capacities come from the bus. The RTX 3070 has eight channels with 1 GB each. The RTX 3060 has six with 2 GB each. So the smaller card holds more and reads it more slowly: ${b.bw} against ${a.bw}.`,
        `Power differs less than speed, ${a.power} against ${b.power}. At their limits the RTX 3070 is rated for ${a.perWatt} of FP32 per watt and the RTX 3060 for ${b.perWatt}.`,
      ],
      suits: [`People who play games that fit in ${a.mem}.`, `People who try AI models at home, or keep a card for a long time and worry about memory first.`],
      qa: [
        ['Which is better for local AI, the RTX 3070 or the RTX 3060?', `The RTX 3060, when the model needs between ${a.mem} and ${b.mem}. If it fits in ${a.mem}, the RTX 3070 is faster in both arithmetic and bandwidth.`],
        ['Are all RTX 3060 cards the same?', `No. A later version has 8 GB on a 128-bit bus and is slower. This page describes the original with ${b.mem}.`],
      ] })],
  ],
  'data-center': [
    ['h100', 'a100', ({ a, b, up, down, times, same }) => ({
      description: `H100 vs A100: ${times('fp32')} the FP32 rate, ${up('bw')} more memory bandwidth, and FP8, for up to 700 W against ${b.power}. Same ${b.num('mem')} GB of memory.`,
      verdict: `The H100 is the faster GPU by a wide margin. The 80 GB A100 matches it only in capacity. The H100 has ${times('fp32')} the FP32 rate and ${times('fp16s')} the FP16 tensor rate, and it adds FP8. Its memory is ${up('bw')} faster. It may use 700 W as a module, against ${b.power}.`,
      differs: [
        `The dies are about the same size, ${a.area} and ${b.area}. The H100 is made on a finer process and has ${a.transistors} transistors against ${b.transistors}. It has ${a.active} active processors against ${b.active}, and each has 128 CUDA cores where the A100 has 64.`,
        `Number formats matter most for AI. The A100 stops at FP16 and INT8. The H100 adds FP8, a one-byte format that doubles the rate of FP16 and is accurate enough for much training. Compare figures of the same kind: with sparsity, FP16 is ${a.fp16s} against ${b.fp16s}.`,
        `Both hold ${b.num('mem')} GB, so they can load the same model on one GPU. The H100 reads it in ${a.readMs} and the A100 in ${b.readMs}. Links between GPUs also grew, from ${b.nvlink} to ${a.nvlink}, and PCI Express went from Gen 4 to Gen 5.`,
      ],
      suits: [`Training large models, and serving them where speed or the cost of power decides.`, `Research, smaller models and jobs that fit in 80 GB, when the hourly price is much lower. Check that you get 80 GB, because a 40 GB version is also in use.`],
      qa: [
        ['How much faster is the H100 than the A100?', `In peak figures, ${times('fp32')} in FP32 and ${times('fp16s')} in FP16 tensor work. The much larger claims from its launch were NVIDIA’s projections for whole clusters with newer networking, not for one GPU against another.`],
        ['Can an A100 be replaced by an H100 in the same server?', `Not as a module. The A100 uses the SXM4 form and the H100 uses SXM5, with more power and more links. The PCIe cards fit ordinary slots, but the server still has to supply the power and the airflow.`],
        ['Can both be split into smaller GPUs?', `Yes. The A100 introduced Multi-Instance GPU, with up to 7 instances. The H100 offers 7 as well. With 80 GB, each instance has 10 GB on either one.`],
      ] })],
    ['h100', 'rtx-4090', ({ a, b, up, down, times }) => ({
      description: `H100 vs RTX 4090: nearly the same number of CUDA cores, but ${times('mem')} the memory and ${times('bw')} the bandwidth. Why the H100 is the AI chip.`,
      note: 'These figures are for the H100 SXM5 module, not the PCIe card.',
      verdict: `The H100 and the RTX 4090 have nearly the same number of CUDA cores, ${a.cores} and ${b.cores}. The difference is everything around them. The H100 has ${times('mem')} the memory, ${times('bw')} the bandwidth, and a fast link to other GPUs. For one person with a model that fits in ${b.mem}, the RTX 4090 is enough. The H100 is made for models that do not fit in one GPU.`,
      differs: [
        `Both are very large chips. The H100 has the ${a.area} ${a.chip}, and the RTX 4090 has the ${b.area} ${b.chip}, both on TSMC 4N. In peak FP32 the gaming card is even ahead, ${b.fp32} against ${a.fp32}, because it runs at a higher clock.`,
        `Memory is the main gap. The H100 has HBM3 stacks beside the GPU in one package, over ${a.bus.replace('-bit', '')} wires. The RTX 4090 has GDDR6X chips on the board, over ${b.bus.replace('-bit', '')}. Each processor in the H100 gets ${a.perSm}, against ${b.perSm}.`,
        `The rest of the area went to different jobs. The H100 has ${a.fp64} of FP64 for science and NVLink at ${a.nvlink}, which lets eight work on one model. The RTX 4090 has ray tracing cores and display outputs. The H100 has neither.`,
      ],
      suits: [`Companies that train large models, or serve them to many users, in a server built for up to 700 W per module.`, `One person who runs models that fit in ${b.mem}, renders, or plays games on the same card.`],
      qa: [
        ['Can an H100 play games?', `It is a poor choice for that. It has no display outputs and no ray tracing cores, and only two of its texture processing clusters can do graphics work at all.`],
        ['Why does the H100 cost more than an RTX 4090?', `We do not track prices, but the hardware explains part of it. The die is ${up('area')} larger, the memory comes as HBM stacks that need an advanced package, and the module carries NVLink. The market also differs: the H100 is sold to data centers.`],
        ['Can four RTX 4090 cards replace one H100?', `In capacity, yes: four have 96 GB between them. But the RTX 4090 has no NVLink, so a model that is split over them has to exchange results through PCI Express. That can be fine for one user and slow for training.`],
      ] })],
    ['h100', 'h200', ({ a, b, upB, same }) => ({
      description: `H100 vs H200: the same ${same('chip')} chip and the same peak throughput. The H200 has ${upB('mem')} more memory and ${upB('bw')} more bandwidth.`,
      verdict: `The H200 is an H100 with better memory. The ${same('chip')} chip, the ${same('cores')} CUDA cores and the peak throughput are the same. The H200 has ${b.mem} against ${a.mem}, and ${b.bw} of bandwidth against ${a.bw}. For running large language models, that is often the part that counts.`,
      differs: [
        `Nothing changed in the arithmetic. Both list ${same('fp32')} in FP32 and ${same('fp8s')} in FP8 with sparsity, at the same power limit of 700 W for the SXM module. A job that keeps its data on the chip should run much the same on either.`,
        `The memory moved from HBM3 to HBM3E. The H100 package has six positions for memory stacks and uses five. The H200 figures fit six stacks in use, though NVIDIA’s product page does not give the count.`,
        `This matters because chatbots spend their time reading. To write one word, a model reads its active weights once. The H200 has ${upB('bw')} more bandwidth for that. With ${upB('mem')} more room it can also hold a larger model, or keep more conversations in memory at once.`,
      ],
      suits: [`Training or science codes limited by arithmetic, and teams that already own H100 servers.`, `Serving large language models, long conversations and anything that did not fit in ${a.mem}.`],
      qa: [
        ['Can an H200 go into an H100 server?', `NVIDIA kept the two compatible. The baseboard, the four NVSwitch chips and the power budget are the same, so server makers could change the module and little else. An upgrade in a server you own is a question for its maker.`],
        ['Is the H200 twice as fast as the H100?', `Not in peak throughput, where they are equal. On work limited by bandwidth, the hardware can add at most ${upB('bw')}. More can come from capacity, when a model fits on fewer GPUs.`],
        ['Do both support Multi-Instance GPU?', `Yes. Each can be split into up to 7 instances. They are 10 GB each on the H100 and 18 GB on the H200.`],
      ] })],
    ['h200', 'b200', ({ a, b, upB, timesB }) => ({
      description: `H200 vs B200: two dies, ${timesB('transistors')} the transistors, ${upB('bw')} more bandwidth and ${timesB('fp8s')} the FP8 rate, for ${upB('power')} more power.`,
      verdict: `The B200 is a new generation, not a larger H200. It joins two dies into one GPU and has ${timesB('fp8s')} the FP8 throughput with sparsity. It also has ${upB('bw')} more memory bandwidth and ${b.mem} against ${a.mem}. It needs ${b.power} per module, against 700 W.`,
      differs: [
        `The H200 has one ${a.area} die, close to the largest that can be printed. To go further, NVIDIA put two dies in the B200 and joined them with a 10 TB/s link, so that software sees one GPU. The transistor count goes from ${a.transistors} to ${b.transistors.replace(' on 2 dies', '')}.`,
        `The number of processors hardly shows it: ${b.active} against ${a.active}, only ${upB('sms')} more. FP32 rises by just ${upB('fp32')}. The gain is in tensor cores that work on small numbers. Blackwell adds FP4, a format the Hopper generation did not have.`,
        `NVLink doubles to ${b.nvlink}, from ${a.nvlink}. For a model spread over many GPUs that can matter as much as the chip. A DGX B200 server is also ten rack units tall, against eight, because there is more heat for air to carry away.`,
      ],
      suits: [`Existing Hopper servers, and codes that use FP32 or FP64. The gain in those formats is small: FP64 goes from ${a.fp64} to ${b.fp64}.`, `Training and serving large models that can use FP8 or FP4, in a building that can supply and cool about 14.3 kW per server.`],
      qa: [
        ['Can a B200 go into an H200 server?', `Do not expect it to. It draws ${b.power} per module, needs newer NVSwitch chips and comes in a taller server. The step from H100 to H200 kept the board. This one did not.`],
        ['How much more memory does the B200 have?', `${b.mem} against ${a.mem}, or ${upB('mem')} more. Bandwidth grew faster, by ${upB('bw')}, so a full pass over the memory takes ${b.readMs}, down from ${a.readMs}.`],
      ] })],
    ['h100', 'b200', ({ a, b, upB, timesB }) => ({
      description: `H100 vs B200: ${timesB('mem')} the memory, ${timesB('bw')} the bandwidth and ${timesB('fp8s')} the FP8 rate, but only ${upB('fp32')} more FP32.`,
      verdict: `For AI, the B200 is more than two H100s in one module. It has ${timesB('mem')} the memory, ${timesB('bw')} the bandwidth and ${timesB('fp8s')} the FP8 throughput with sparsity. It uses ${b.power}, against 700 W. For ordinary FP32 and FP64 work the two are nearly level.`,
      differs: [
        `The B200 has ${timesB('transistors')} the transistors, but only ${upB('sms')} more processors and ${upB('fp32')} more FP32. It was not built to do everything faster. The budget went into tensor cores for small number formats, and into moving data.`,
        `Memory is wider and faster. Eight HBM3E stacks give ${b.bus.replace('-bit', '')} wires, against ${a.bus.replace('-bit', '')} from five HBM3 stacks. Each processor gets ${b.perSm}, up from ${a.perSm}.`,
        `The formats changed as well. The H100 introduced FP8. The B200 adds FP4, at ${b.fp4} dense, and a model stored in FP4 takes half the space and half the traffic. NVLink also doubles, from ${a.nvlink} to ${b.nvlink}.`,
      ],
      suits: [`Work that uses FP32, FP64 or FP16, models that fit in ${a.mem}, and sites limited to about 10.2 kW per server.`, `Training and serving large models in FP8 or FP4, where one module can do the job of several.`],
      qa: [
        ['Does the B200 use less energy for the same AI work?', `On paper, yes, in FP8. It has ${timesB('fp8s')} the listed rate for ${upB('power')} more power. How much of that you see depends on the model and the software.`],
        ['How do the servers compare?', `Both hold eight GPUs. The DGX H100 is eight rack units tall and draws up to 10.2 kW. The DGX B200 is ten units tall and draws about 14.3 kW. It holds 1,440 GB of GPU memory, against 640 GB.`],
        ['Where does the H200 fit?', `Between them. It is the H100 chip with 141 GB of memory at 4.8 TB/s, and its arithmetic is unchanged.`],
      ] })],
    ['b300', 'b200', ({ a, b, up, same }) => ({
      description: `B300 vs B200: Blackwell Ultra has ${up('mem')} more memory and ${up('fp4')} more dense FP4, and gives up nearly all of its FP64 throughput.`,
      verdict: `The B300 is a B200 tuned for AI and little else. It has ${a.mem} of memory against ${b.mem}, and ${up('fp4')} more dense FP4 throughput. In return, FP64 falls from ${b.fp64} to ${a.fp64}. Choose the B300 to serve large models, and the B200 for scientific work that needs double precision.`,
      differs: [
        `The outline is the same: two dies, ${same('transistors').replace(' on 2 dies', '')} transistors, ${same('sms')} processors and ${same('cores')} CUDA cores. What changed is how the area inside each processor is used.`,
        `Double precision was the price. The B200 runs FP64 at half its FP32 rate. On the B300 the ratio is about 1 to 64. Dense FP4 rises to ${a.fp4}, from ${b.fp4}.`,
        `Memory grows by ${up('mem')}, but bandwidth stays at ${same('bw')}. Models that reason write long hidden text before an answer, and all of it stays in memory. More capacity means more users at once, not a faster answer for one.`,
      ],
      suits: [`Serving reasoning models, long contexts and many users, in FP4 or FP8.`, `Mixed sites that run simulation as well as AI, or that must stay near ${b.power} per module.`],
      qa: [
        ['Is Blackwell Ultra a new architecture?', `It is a version of Blackwell. The process, the transistor count and the number of processors are unchanged.`],
        ['Does the B300 use more power?', `The listed limit is ${a.num('power').toLocaleString('en-US')} W, against ${b.power}. The top figure is for liquid-cooled systems. NVIDIA’s DGX B300 server lists about 14 kW for eight GPUs and everything around them, so the GPUs there must run well below it.`],
      ] })],
    ['gb200-nvl72', 'b200', ({ a: b, b: a, times: timesB }) => ({
      description: `GB200 NVL72 vs B200: a rack of 72 GPUs against one module. Per GPU they are close. What differs is the CPU, the NVLink reach and the cooling.`,
      note: 'The GB200 NVL72 column is for the whole rack of 72 GPUs. The B200 column is for one module.',
      verdict: `The B200 is one GPU, and the GB200 NVL72 is a rack that holds 72 GPUs of the same Blackwell generation. GPU for GPU they are close: 186 GB of memory in the rack against ${a.mem}, both at ${a.bw}. What you pay for in the rack is the wiring, which lets all 72 work as one.`,
      differs: [
        `The names cause the confusion. GB200 is a board with one Grace CPU and two Blackwell GPUs. NVL72 is the rack with 36 of those boards. The B200 is a module that goes into an ordinary server with eight GPUs and two Intel CPUs.`,
        `NVLink is the real difference. Each GPU has ${a.nvlink} in both products. In a B200 server that link reaches eight GPUs. In the rack it reaches 72, for ${b.nvlink} in total. Beyond that group, traffic has to use a slower network.`,
        `The CPU link differs too. In the rack, NVLink-C2C lets a GPU read the memory of its Grace CPU, up to 480 GB for each board. It also needs liquid cooling, while a B200 server is cooled by air.`,
      ],
      suits: [`Companies that train or serve models too large for eight GPUs, above all models split into many experts.`, `Companies that buy servers one at a time, use x86 software or have no liquid cooling.`],
      qa: [
        ['Is a GB200 the same as two B200 GPUs?', `Close, plus a CPU. A GB200 board has two Blackwell GPUs with 372 GB of memory between them, and one Grace CPU with 72 cores.`],
        ['How much faster is the rack than one B200?', `In dense FP4 it lists ${b.fp4}, against ${a.fp4}, which is ${timesB('fp4')} as much from 72 GPUs. Each GPU in the rack is rated slightly higher.`],
        ['Can I buy the rack and use one GPU?', `The rack is sold as one machine. If you need one GPU or eight, the B200 is the product that comes in that size.`],
      ] })],
    ['rubin', 'b300', ({ a, b, up, times, same }) => ({
      description: `Rubin vs Blackwell Ultra (B300): the same ${same('mem')} of memory, up to ${times('bw')} the bandwidth and ${up('sms')} more processors. HBM4 explained.`,
      verdict: `Rubin’s main advance over Blackwell Ultra is memory speed. NVIDIA lists ${a.bw.toLowerCase().replace('tb', 'TB')}, against ${b.bw} on the B300, with the same ${same('mem')} of capacity. It also has ${up('transistors')} more transistors and ${up('sms')} more processors. Some press reports give a lower bandwidth, 19.2 TB/s, so check NVIDIA’s current page.`,
      differs: [
        `HBM4 is behind the jump. It doubles the width of each memory stack’s interface, so eight stacks have 16,384 wires against 8,192. Each wire is also faster. Capacity did not grow, so at NVIDIA’s figure the whole memory can be read in ${a.readMs}, down from ${b.readMs}.`,
        `That suits the way AI models work now. A model writing one word reads its active weights once, and on the B300 that read is often the limit. Rubin raises the limit without a change to the model.`,
        `Rubin also brings back double precision. It lists ${a.fp64} of FP64, against ${b.fp64} on the B300, which had given most of it up. The link between GPUs doubles to ${a.nvlink}, from ${b.nvlink}, though press reports say 3.0 TB/s.`,
      ],
      suits: [`New data centers planned around liquid-cooled racks, such as the Vera Rubin NVL72.`, `Air-cooled servers with eight GPUs, and teams that need hardware with settled figures.`],
      qa: [
        ['How do the FP4 figures compare?', `NVIDIA lists Rubin at 50 PFLOPS for inference and 35 PFLOPS for training in NVFP4. The B300 lists ${b.fp4} of dense FP4. The labels are not the same, so do not read the ratio as an exact speedup.`],
        ['Why did the memory not grow?', `NVIDIA has not said so directly, but the parts explain it. Both have eight stacks of 36 GB, which makes ${same('mem')}. This step went into speed, after Blackwell Ultra had raised the capacity.`],
      ] })],
    ['h100', 'l40s', ({ a, b, upB, times }) => ({
      description: `H100 vs L40S: ${times('bw')} the memory bandwidth on the H100, more FP32 and ray tracing on the L40S. Which job suits each GPU.`,
      note: 'These figures are for the H100 SXM5 module, not the PCIe card.',
      verdict: `The H100 is the one for large language models, because it moves ${a.bw} from memory against ${b.bw} on the L40S. The L40S is the all-rounder. It has a higher FP32 rate, ray tracing cores and video encoders, and it is an ordinary server card with half the power limit of the H100 SXM5 module.`,
      differs: [
        `The H100 has ${a.chip}, a data center chip. The L40S has ${b.chip}, the chip of the RTX 4090, on a card with no fans. By plain counts the L40S is ahead: ${upB('cores')} more CUDA cores and ${upB('fp32')} more peak FP32.`,
        `So why is the H100 the AI chip? Memory. Five HBM3 stacks connect over ${a.bus.replace('-bit', '')} wires. The L40S has ${b.bus.replace('-bit', '')} wires to GDDR6 chips. For each processor, that is ${a.perSm} against ${b.perSm}.`,
        `The H100 also has ${a.fp64} of FP64 for science, and NVLink at ${a.nvlink}, so eight can share a model. In return it gives up graphics: it has no ray tracing cores and no display outputs. The L40S has both.`,
      ],
      suits: [`Training, and serving language models that are limited by memory speed or spread over several GPUs.`, `Servers that mix image generation, 3D rendering, video and smaller AI models.`],
      qa: [
        ['Can the L40S run large language models?', `Yes, if they fit in ${b.mem}. Expect it to write more slowly: a full pass over its memory takes ${b.readMs}, against ${a.readMs} on the H100, which also holds more.`],
        ['Why does the L40S have a higher FP32 figure?', `It has more cores and a higher rated clock, ${b.clock} against ${a.clock}. FP32 on the ordinary cores is not what drives large AI models. They run on the tensor cores in smaller formats, and wait for memory.`],
        ['What about the H100 PCIe card?', `It is the closer match for a normal server. It uses 114 processors in place of ${a.active} and runs at 350 W, the same power as the L40S.`],
      ] })],
    ['l4', 'l40s', ({ a, b, timesB }) => ({
      description: `L4 vs L40S: ${a.power} against ${b.power}. The L40S has ${timesB('bw')} the bandwidth and twice the memory. The L4 needs no power cable.`,
      verdict: `The L4 is the small one and the L40S is the strong one. The L4 runs on ${a.power} from the slot alone, with ${a.mem} of memory. The L40S needs ${b.power} and has ${b.mem}, ${timesB('bw')} the bandwidth and ${timesB('fp32')} the peak FP32 rate. Choose the L4 for many light jobs and the L40S for heavy ones.`,
      differs: [
        `Both are Ada Lovelace cards from ${a.year}, at opposite ends of the range. The L4 has ${a.chip}, the ${a.area} chip of the RTX 4070, with ${a.active} of ${a.allSms} processors on. The L40S has ${b.chip}, at ${b.area}, with ${b.active} of ${b.allSms}.`,
        `The L4 has a fairly large chip for its power, and it runs that chip gently. Its clock is lower, ${a.clock} against ${b.clock}, and its memory runs at only ${a.rate}, against ${b.rate}. Both choices save power.`,
        `The result is efficiency. On paper the L4 gives ${a.perWatt} of FP32 per watt, against ${b.perWatt}. It also has four video decoders against three, which helps in video work.`,
      ],
      suits: [`Video processing, search, and small AI models across many servers. It is half height, one slot thick and needs no power cable.`, `Image generation, rendering, tuning models and any model between ${a.mem} and ${b.mem}.`],
      qa: [
        ['Is one L40S the same as several L4 cards?', `Not for a single model. About ${Math.round(b.num('power') / a.num('power'))} L4 cards use the power of one L40S and together have more memory, but a job must be split between them. For many separate small jobs, the L4 cards are the better fit.`],
        ['Can I put an L4 in a desktop computer?', `It fits the slot, but it has no fan and no display outputs. It expects a server to blow air through it.`],
      ] })],
  ],
  robots: [
    ['dgx-spark', 'rtx-5090', ({ a, b, down, times, timesB }) => ({
      description: `DGX Spark vs RTX 5090 for local AI: ${times('mem')} the memory on the Spark, ${timesB('bw')} the bandwidth on the RTX 5090. Which models suit each.`,
      verdict: `Choose by the size of the model. The RTX 5090 is much faster with any model that fits in its ${b.mem}, because it has ${timesB('bw')} the memory bandwidth. The DGX Spark has ${a.mem}, ${times('mem')} as much, so it can load models that the RTX 5090 cannot hold at all. It runs them slowly, at ${a.bw}.`,
      differs: [
        `They are different kinds of product. The Spark is a complete computer with a 20-core Arm CPU, storage and a 240 W supply. The RTX 5090 is a card that needs a computer around it, and draws up to ${b.power} by itself.`,
        `For language models, bandwidth sets the ceiling. A model reads its active weights once for every word-piece it writes for one user. With weights that fill ${b.mem}, that is at most ${Math.floor(b.num('bw') / b.num('mem'))} a second on the RTX 5090 and ${Math.floor(a.num('bw') / b.num('mem'))} on the Spark. Real speed is lower on both.`,
        `The Spark’s memory is shared by the CPU and GPU, and its GPU has ${down('cores')} fewer CUDA cores. Both belong to the Blackwell generation and handle FP4, so a model prepared for one should suit the other, if it fits.`,
      ],
      suits: [`Developers who want to load and test large models at a desk, and then move them to a data center GPU. Models that read only part of their weights for each word suit it best.`, `People whose models fit in ${b.mem} with room for the conversation, who generate images, or also play games.`],
      qa: [
        ['Can an RTX 5090 run a 70B model?', `Not in FP4 on one card. At half a byte for each parameter, the weights alone are larger than its ${b.mem}. The DGX Spark holds them with room to spare, but at ${a.bw} its upper limit for one user is about ${Math.floor(a.num('bw') / 35)} word-pieces a second, unless the model reads only part of its weights.`],
        ['Is the DGX Spark faster than an RTX 5090?', `Not for work that fits on the card. The RTX 5090 has ${timesB('cores')} the CUDA cores and ${timesB('bw')} the bandwidth. The Spark wins only when the job needs more than ${b.mem}.`],
        ['Can two RTX 5090 cards match the memory of a DGX Spark?', `No. It takes four, at ${b.mem} each, to reach ${a.mem}. They would have far more bandwidth, but each one draws up to ${b.power}, and the model has to be split between them.`],
      ] })],
    ['dgx-spark', 'jetson-thor', ({ a, b, times, timesB, same }) => ({
      description: `DGX Spark vs Jetson AGX Thor: both have ${same('mem')} of shared memory at ${same('bw')}. One is a desktop computer, the other a robot module.`,
      verdict: `The DGX Spark is a finished computer for a desk, and the Jetson AGX Thor is a module to build into a robot. Both have ${same('mem')} of shared memory at ${same('bw')}, so they can hold much the same AI models. The Spark has ${times('cores')} the CUDA cores. Thor has ${timesB('fp4s')} the listed FP4 rate.`,
      differs: [
        `The two specifications seem to disagree. The Spark has ${a.cores} CUDA cores and lists up to 1 PFLOP in FP4. Thor has ${b.cores} cores and lists ${b.fp4s}. Both figures count sparsity. CUDA cores do general work, and the FP4 figure comes from tensor cores, so Thor is weighted toward running networks.`,
        `For language models, neither figure is likely to be the limit. The shared memory is. At ${same('bw')}, both take ${a.readMs} to read all ${same('mem')} once, and a model has to read its active weights for every word it writes.`,
        `The products around the chip are not alike. The Spark comes with storage, network ports and a power supply. Thor has a 699-pin connector and expects a carrier board. In return it takes in up to 20 cameras over the network and can be limited to 40 W.`,
      ],
      suits: [`Developers who want to load, test and tune large models at a desk. Two units can be linked.`, `Robots, vehicles and machines that have to see and act in real time on battery power.`],
      qa: [
        ['Which one is faster for chatbots?', `Expect them to be close on large models, because both wait for the same ${same('bw')} of memory. We have no measured results to quote.`],
        ['Can I use a Jetson Thor as a desktop computer?', `Not the module alone. It has no ordinary sockets and needs a carrier board. The Spark is ready to plug in.`],
        ['How much power do they use?', `The chip in the Spark is rated at ${a.power}, and the whole computer has a 240 W supply. The Thor module can be set anywhere from ${b.power}.`],
      ] })],
    ['jetson-thor', 'jetson-orin', ({ a, b, up, times, same }) => ({
      description: `Jetson AGX Thor vs AGX Orin: twice the memory and ${up('bw')} more bandwidth in a module of the same size, but up to ${a.num('power')} W, not ${b.num('power')} W.`,
      verdict: `The Jetson AGX Thor is the more capable robot computer, with ${a.mem} of shared memory against ${b.mem} on the AGX Orin 64GB. It also moves from the Ampere to the Blackwell generation. It can use up to ${a.num('power')} W, against ${b.num('power')} W. For a machine that runs well on Orin and has a small battery, Orin is still the better fit.`,
      differs: [
        `CUDA cores rise by only ${up('cores')}, from ${b.cores} to ${a.cores}. The larger change is in what the tensor cores accept. Orin is rated in INT8, whole numbers stored in one byte. Thor adds FP4, stored in half a byte, so the same model can take half the space.`,
        `That also makes the headline figures hard to compare. Thor lists ${a.fp4s} in FP4 with sparsity. Orin lists 275 TOPS in INT8. They count different work, so dividing one by the other overstates the gain.`,
        `Memory is a safer guide: ${times('mem')} the capacity and ${up('bw')} more bandwidth. The extra room lets one robot keep several large models loaded at once.`,
      ],
      suits: [`Humanoid robots and machines that run several large models at once, with power to spare.`, `Drones, cameras and small robots that need a limit as low as 15 W, and products already designed around Orin.`],
      qa: [
        ['Is Thor a drop-in replacement for Orin?', `Do not assume so. Both modules measure ${same('size')} and have 699 pins, but a matching size does not prove that the signals or the power needs match. Check NVIDIA’s design guide for the carrier board.`],
        ['Is there a smaller Thor?', `Yes. The T4000 has 1,536 CUDA cores and 64 GB, and runs on 40 to 70 W. In memory and power it is closer to the AGX Orin.`],
      ] })],
  ],
};

const bySlug = new Map(gpus.map((g) => [g.slug, g]));
export const comparisons = families.flatMap(([, family]) => pairs[family].map(([x, y, write]) => {
  const a = side(bySlug.get(x)), b = side(bySlug.get(y));
  const specs = table.map(([caption, rows]) => [caption, rows.filter(([k]) => a.val[k] && b.val[k]).map(([key, label, , isText]) => ({ key, label, a: a.val[key], b: b.val[key], diff: difference(a.val[key], b.val[key], key, isText) }))]).filter(([, rows]) => rows.length);
  const used = new Set(specs.flatMap(([, rows]) => rows.flatMap((r) => [a.src[r.key], b.src[r.key]])).filter(Boolean));
  return { slug: `${x}-vs-${y}`, href: `/compare/${x}-vs-${y}/`, name: `${a.name} vs ${/laptop$/.test(a.name) && !/laptop$/.test(b.name) ? 'desktop ' : ''}${b.name}`, family, a, b, specs, used, ...write(compare(a, b)) };
}));

// Comparisons that include this product, for the product page. Each has href, name and description.
export const relatedComparisons = (slug) => comparisons.filter((c) => c.a.slug === slug || c.b.slug === slug);
// For a comparison page: those that share a product first, then the rest of the family.
export const nearby = (c) => [...new Set([...relatedComparisons(c.a.slug), ...relatedComparisons(c.b.slug), ...comparisons.filter((x) => x.family === c.family)])].filter((x) => x !== c).slice(0, 6);
