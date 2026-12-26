// Builds a full catalog entry for a card or laptop GPU from one row of numbers plus shared explanations.
import rtx4090 from './rtx-4090.js';
import { chips, archs } from './chips.js';
import { logicLayer, transistorLayer } from './shared-layers.js';
import { deadMap } from './die-map.js';

const n = (x) => x.toLocaleString('en-US');
const from4090 = (id) => rtx4090.layers.find((l) => l.id === id);
const pick = (id, ...qs) => from4090(id).deeper.filter((d) => qs.some((q) => d.q.startsWith(q)));

export const memoryLayer = (g) => {
  const levels = { GDDR6: 'two', GDDR6X: 'four', GDDR7: 'three' }[g.type];
  const signal = {
    GDDR6: `<p>GDDR6 signals the simple way: high voltage is a 1 and low is a 0. With only two levels they sit far apart, so errors are rare and the chips run cooler than the faster types.</p>`,
    GDDR6X: `<p>An ordinary wire signals with two levels, high or low. <strong>GDDR6X uses four</strong>, a scheme called PAM4, so each symbol carries two bits. The catch is that the levels sit three times closer together, so noise that a normal signal would shrug off can cause an error.</p>`,
    GDDR7: `<p><strong>GDDR7 uses three voltage levels</strong>, called PAM3. Two symbols in a row can form nine patterns, enough for three bits. That is 1.5 bits per symbol, less than the two bits of GDDR6X, but the levels are farther apart. The signal is cleaner, so the wire can be switched faster.</p>`,
  }[g.type];
  return {
    id: 'memory', title: 'Graphics memory', scale: `${g.gb} GB`, diagram: null,
    lead: `${g.count} chips feed the GPU over ${g.bus} wires, and move ${n(g.bw)} GB every second.`,
    body: `<p>A DRAM bit is <strong>one capacitor and one transistor</strong>. A charged capacitor is a 1, an empty one a 0. It is tiny, which is why gigabytes fit in a chip. The price is that charge leaks away, so every cell has to be read and rewritten many times a second.</p>
<p>The bus has ${g.channels} channels of 32 wires: ${g.channels} × 32 = ${g.bus}. Each wire carries ${g.rate} billion bits a second, so ${g.bus} × ${g.rate} ÷ 8 = <strong>${n(Math.round(g.bus * g.rate / 8))} GB/s</strong>.</p>
${signal}${g.clam ? `<p>Each channel serves ${g.gb / g.channels} GB. It comes from two chips, one on each side of the board, which share the wires. It doubles the capacity but adds no speed.</p>` : ''}`,
    facts: [
      { k: 'Channels', v: `${g.channels} × 32-bit`, kind: 'calc' }, { k: 'Capacity per channel', v: `${+(g.gb / g.channels).toFixed(1)} GB`, kind: 'calc' },
      { k: 'Memory chips', v: g.clam ? `${g.count}, on both sides` : `${g.count}`, kind: 'calc' }, { k: 'Speed per wire', v: `${g.rate} Gb/s`, src: g.src },
      { k: 'Bandwidth', v: `${n(g.bw)} GB/s`, src: g.src }, { k: 'Signal levels', v: levels, src: { GDDR7: 'bw', GDDR6X: g.arch.src }[g.type], kind: g.type === 'GDDR6' ? 'std' : undefined },
      { k: 'Storage capacitors', v: `About ${(g.gb * 2 ** 30 * 8 / 1e9).toFixed(0)} billion`, kind: 'calc' },
    ],
    deeper: [
      ...pick('memory', 'What happens inside'),
      { q: 'How long does it take to read the whole memory?', a: `<p>${g.gb} GB ÷ ${n(g.bw)} GB/s = ${(g.gb / g.bw * 1000).toFixed(0)} milliseconds. A game that wants ${Math.min(144, Math.round(g.bw / g.gb))} frames a second can touch at most ${(g.bw / Math.min(144, Math.round(g.bw / g.gb))).toFixed(1)} GB in each one, which is why caches and compression matter so much.</p>` },
      { q: 'Why does the GPU not share the computer’s own memory?', a: `<p>System memory is built for quick answers over a narrow path. A typical desktop moves under 100 GB/s, against ${n(g.bw)} GB/s here. Graphics work can wait a little for each answer, but it needs a flood of them.</p>` },
    ],
  };
};

export const powerLayer = (g) => {
  const volts = 1.0, amps = g.watts / volts, low = g.watts <= 75;
  return {
    id: 'power', title: 'Power delivery', diagram: 'buck', calc: { vin: 12, phases: g.phases, watts: Math.round(g.watts * 0.8), max: g.watts, volts },
    lead: `The supply is 12 volts. The chip wants about one volt, and ${amps > 200 ? 'hundreds of' : 'dozens of'} amps of it.`,
    body: `<p>Power is voltage times current. ${g.watts} W is ${(g.watts / 12).toFixed(1)} A at 12 V, but as much as ${Math.round(amps)} A at 1 V. Wires waste power as I²R, so doubling the current quadruples the loss. The answer is to carry power at a higher voltage and convert it in the last centimetre.</p>
<p>The converter is a <strong>buck converter</strong>, and it works in three steps. A pair of transistors <strong>chops</strong> the supply into pulses. An inductor <strong>smooths</strong> them, because current through a coil cannot change suddenly. Capacitors <strong>store</strong> enough charge to hold the output steady. On for one twelfth of the time, 12 V averages out to 1 V.</p>
<p>Several copies run side by side and take turns, so one fills the gaps left by another. ${low ? 'At this power the card draws everything from the slot and needs no cable.' : g.laptop ? 'A laptop feeds these circuits from its battery or adapter, often at a voltage other than 12 V. The calculator assumes 12 V to keep the comparison simple.' : 'The number of phases is not in the published specification and differs between card makers, so the calculator uses an estimate.'}</p>`,
    facts: [
      { k: g.laptop ? 'GPU power range' : 'Board power', v: g.tgp ?? `${g.watts} W`, src: g.src }, { k: 'Input current at full power', v: `${(g.watts / 12).toFixed(1)} A at 12 V`, kind: 'calc' },
      { k: 'Upper bound on chip current', v: `${Math.round(amps)} A at 1 V`, kind: 'calc' }, { k: 'Phases used in the calculator', v: `${g.phases}`, kind: 'est' }, ...(g.laptop ? [] : [{ k: 'PCI Express slot limit', v: '75 W', kind: 'std' }]),
    ],
    deeper: [
      ...pick('power', 'What is a power stage').map((d) => ({ q: d.q, a: d.a.replace(/ The exact part used.*?<\/p>/, '</p>') })),
      ...(g.watts >= 300 && !g.laptop ? pick('power', 'Why did some') : []),
      { q: 'Does more power mean more speed?', a: `<p>Less than you might hope. Switching power rises with voltage squared times frequency, and higher frequency needs higher voltage. So the last 10% of clock speed can cost 25% or more extra power. This is why the same chip appears in products with very different power limits and similar results.</p>` },
    ],
  };
};

const coolerLayer = (g) => {
  const per = g.watts / (g.area / 100), text = {
    flow: ['Both fans blow straight through the card.', `<p>The circuit board is short and sits in the middle. At each end there is only a block of fins with a fan, so air passes from one face of the card to the other without hitting a wall. NVIDIA calls this Double Flow Through. The display and PCI Express connectors sit on small separate boards, joined to the main one.</p>`],
    fan: ['Fans push air down through a wide field of fins.', `<p>Fans blow onto the fins from the front. Some air turns and leaves along the edges, and some passes straight through where the board ends before the cooler does. ${g.fe ? '' : 'Partner companies design their own coolers for this GPU, so sizes and fan counts vary.'}</p>`],
    blower: ['One fan pushes air along the whole card and out of the case.', `<p>A radial fan at the far end draws air in and drives it down a closed duct, over the fins and out through the bracket. It is louder than open fans for the same cooling. The benefit is that no hot air stays inside the case, so several cards can sit next to each other.</p>`],
    passive: ['There is no fan on the card at all.', `<p>The card is a finned block inside a duct. A server has a wall of powerful fans at the front, and it forces air through every card at once. In an ordinary desktop case this card would overheat within minutes.</p>`],
    lowprofile: ['A small heatsink is enough at this power.', `<p>The card is about half the usual height so that it fits in slim computers. There is little room for fins, so the design depends on the GPU using little power in the first place.</p>`],
    laptop: ['The heat has to travel sideways.', `<p>There is no height for a heatsink above the chip. Flattened heat pipes or a thin vapor chamber carry heat to fins at the edges, where blower fans push it out. The CPU often shares the same pipes, so the two compete for cooling as well as for power.</p>`],
  }[g.form];
  return {
    id: 'cooler', title: 'The cooler', diagram: null, lead: text[0],
    body: `<p>Every watt the GPU draws ends up as heat. If all ${g.watts} W left through the ${g.area} mm² chip, each square centimetre of silicon would shed about ${per.toFixed(0)} W. A kitchen hob ring manages something like 7.</p>${text[1]}<p>Inside heat pipes and vapor chambers is a little liquid at very low pressure. It boils where it is hot, the vapor rushes to where it is cooler, condenses and soaks back through a wick. That moves heat far better than solid copper can.</p>`,
    facts: [{ k: 'Heat to remove', v: g.tgp ?? `${g.watts} W`, src: g.src }, { k: 'Heat per cm² of die, upper bound', v: `${per.toFixed(0)} W`, kind: 'calc' }, ...(g.scale ? [{ k: 'Card size', v: g.scale, src: g.sizeSrc ?? g.src }] : [])],
    deeper: [{ q: `How much air does ${g.watts} W need?`, a: `<p>Heat carried by air = mass flow × specific heat × temperature rise. Air holds about 1,005 J per kilogram per degree. If it may warm by 15 °C, you need ${g.watts} ÷ (1,005 × 15) = ${(g.watts / 15075).toFixed(3)} kg every second, or roughly ${(g.watts / 15075 / 0.0012).toFixed(0)} litres.</p>` }, ...pick('cooler', 'Why the paste')],
  };
};

const boardLayer = (g) => ({
  id: 'board', title: g.laptop ? 'On the motherboard' : 'The circuit board', diagram: null,
  lead: g.laptop ? 'There is no card. The GPU and its memory are soldered to the laptop’s own main board.' : 'Everything on the board does one of three jobs: feed the GPU power, feed it data, or carry its results away.',
  body: `<p>${g.why}</p><p>Start at the middle and work outwards. The <strong>GPU package</strong> is in the centre. Around it, within a few centimetres, are the <strong>memory chips</strong>, because their signals change so fast that distance matters. Beyond those are rows of <strong>inductors and power stages</strong> that make the low voltage the chip needs. ${g.laptop ? 'Beyond those, the board belongs to the rest of the laptop.' : `Along one edge are the gold contacts of the <strong>PCI Express</strong> connector, and at the end by the bracket are the display outputs.`}</p><p>Pick a part in the 3D model to see what it does. Counts that come from the specification are marked as such. Where the maker has published nothing, the model says the layout is typical.</p>`,
  facts: [
    { k: 'GPU', v: g.chip, src: g.src }, { k: 'Memory chips', v: `${g.count}`, kind: 'calc' }, { k: 'Host interface', v: `PCI Express ${g.arch.pcie}, ${g.lanes} lanes`, src: 'wiki' },
    { k: 'Peak speed of that interface', v: `${{ 'Gen 4': 2, 'Gen 5': 4 }[g.arch.pcie] * g.lanes} GB/s each way, before overhead`, kind: 'calc' },
  ],
  deeper: [
    { q: 'How many layers does the board have?', a: `<p>NVIDIA does not say. High-end graphics boards commonly have ten or more copper layers. The outer ones carry fast signals, and several inner ones are nearly solid sheets of copper for power and ground.</p>` },
    { q: 'Why do some traces wiggle?', a: `<p>All the wires of a memory channel have to deliver their bits at the same moment. Signals cover about 15 cm per nanosecond in circuit board material, so a wire that is a few millimetres shorter delivers early. The designer adds bends to the short ones until all the lengths match.</p>` },
  ],
});

const dieLayer = (g) => {
  const c = g.full, dead = c.sms - g.sms, [gp, tp] = c.gpc;
  return {
    id: 'die', title: `The ${g.chip} die`, scale: `${c.area} mm²`, diagram: 'die',
    die: { gpcs: gp, tpcs: tp, off: g.off, cols: Math.ceil(gp / 2), l2: g.l2 === c.l2 ? `${g.l2} MB L2 cache` : `${g.l2} MB of ${c.l2} MB L2 cache active`, mem: c.bus / 32, memOff: Array.from({ length: c.bus / 32 - g.channels }, (_, i) => c.bus / 32 - 1 - i), memLabel: `32-bit ${g.type} controller`, top: `PCI Express ${g.arch.pcie}, scheduling front end`, bottom: 'Video encoders and decoders, display engine' },
    lead: dead ? `${g.sms} of its ${c.sms} processors are switched on.` : `All ${c.sms} of its processors are switched on.`,
    body: `<p>A CPU spends its transistors on finishing one task quickly. A GPU spends them on <strong>doing the same thing to many items at once</strong>, because pixels and matrix entries are mostly independent. So the design is one good block, copied over and over.</p>
<p>The full ${g.chip} has <strong>${gp} graphics processing clusters</strong> holding ${c.sms} streaming multiprocessors (SMs) in pairs. Through the middle runs a shared <strong>L2 cache</strong>, and around the edge are the memory controllers and the connections to the outside.</p>
<p>${dead ? `This product uses ${g.sms} SMs and leaves ${dead} disabled. A perfect copy of a chip is never guaranteed, and allowing a few dead blocks means many more can be sold.` : `This product uses all of them. The chip has no spare processors in reserve, so any die with a fault has to be sold as something else.`} ${g.channels * 32 < c.bus ? `It also uses only ${g.channels} of the chip’s ${c.bus / 32} memory channels.` : ''}</p>`,
    facts: [
      { k: 'Active SMs', v: `${g.sms} of ${c.sms}`, src: g.src }, { k: 'Clusters on the full die', v: `${gp}`, src: c.gpcSrc ?? c.src }, { k: 'Active L2', v: g.l2 === c.l2 ? `${g.l2} MB` : `${g.l2} MB of ${c.l2} MB`, src: g.l2Src ?? g.src },
      { k: 'Die area', v: `${c.area} mm²`, src: c.src }, { k: 'Transistors', v: `${c.transistors} billion`, src: c.src }, { k: 'Side length if it were square', v: `${Math.sqrt(c.area).toFixed(1)} mm`, kind: 'calc' },
    ],
    deeper: [
      { q: 'How rare is a perfect die?', a: `<p>A simple model says the share of dies with no defect is e<sup>−A×D</sup>, where A is the area and D the number of defects per cm². With an <em>assumed</em> D of 0.1, this ${(c.area / 100).toFixed(2)} cm² die comes out flawless about ${(100 * Math.exp(-c.area / 1000)).toFixed(0)}% of the time. The real defect rate is a trade secret.</p>` },
      ...(dead ? [{ q: 'Which SMs are switched off?', a: `<p>It varies from chip to chip, because defects land at random. The map shows one arrangement that adds up to the published total. It is a diagram of the count, not a photograph of the layout.</p>` }] : []),
      ...pick('die', 'Who decides'),
    ],
  };
};

const smLayer = (g) => {
  const bw = g.arch.name === 'Blackwell', old = g.arch.name === 'Ampere', base = from4090('sm');
  return {
    ...base,
    sm: { ...base.sm, ...(bw && { aluNote: 'FP32 or INT32' }) },
    lead: 'This is where work happens: 128 CUDA cores march in step, with help from specialists for AI and for light.',
    body: base.body.replace(/So 16,384.*?figure\.<\/p>/s, `So ${n(g.cores)} × 2 × ${(g.mhz / 1000).toFixed(3)} GHz = <strong>${g.tf.toFixed(1)} trillion operations a second</strong>.</p>`)
      + (bw ? `<p>Blackwell keeps the same counts as the Ada generation but doubles the integer rate, so all 128 cores can work on whole numbers at once. NVIDIA describes the design as tuned for small neural networks that run inside shaders.</p>` : ''),
    facts: [...base.facts.map((f) => (f.src ? { ...f, src: g.arch.src } : f)), { k: 'FP32 throughput', v: `${g.tf.toFixed(1)} TFLOPS`, kind: 'calc' }],
    deeper: [
      ...base.deeper.filter((d) => !(bw || old) || !/What did Ada|What does the ray/.test(d.q)),
      ...(old ? [
        { q: 'What does the ray tracing core do?', a: `<p>To find what a ray of light hits, you could test every triangle in the scene, but there may be millions. Instead the scene is wrapped in boxes within boxes. Miss a box and you can skip everything in it, so millions of tests become a few dozen. The RT core does those tests in fixed hardware while the CUDA cores do other work.</p><p>Ampere has the second generation of these cores. NVIDIA doubled the rate of triangle tests over the Turing generation and added a unit for objects that move while the picture is taken, which is how motion blur is drawn.</p>` },
        { q: 'What did Ampere change in the CUDA cores?', a: `<p>In the Turing generation, half of the arithmetic units could do only whole numbers. Ampere lets that half do <strong>either</strong> whole numbers or FP32. That is why the count of CUDA cores doubled for each SM, and why FP32 figures jumped much further than game speed did: whenever a game needs whole-number work, those units are not free for FP32.</p>` },
      ] : []),
      ...(bw ? [
        { q: 'What does the ray tracing core do?', a: `<p>To find what a ray of light hits, you could test every triangle in the scene, but there may be millions. Instead the scene is wrapped in boxes within boxes. Miss a box and you can skip everything in it, so millions of tests become a few dozen. The RT core does those tests in fixed hardware.</p><p>Blackwell adds an engine for clusters of triangles, for very detailed models, and a new shape called a <strong>linear swept sphere</strong>. A strand of hair can be described with a few of these in place of many thin triangles.</p>` },
        { q: 'What is FP4?', a: `<p>A number stored in four bits, so it can have only 16 different values. A neural network can often be converted to use such numbers with little loss of quality. Half the size of FP8 means half the memory traffic, and Blackwell’s tensor cores process it at twice the rate.</p>` },
      ] : []),
    ],
  };
};

const gpcLayer = (g) => {
  const base = from4090('gpc'), tp = g.full.gpc[1];
  return { ...base, diagram: tp === 6 ? 'gpc' : null, facts: [{ k: 'TPCs drawn per full cluster', v: `${tp}`, ...(g.full.gpcCalc ? { kind: 'calc' } : { src: g.full.src }) }, { k: 'Raster engines', v: '1 per cluster', src: g.arch.src }, { k: 'ROPs', v: '16 per cluster, in two groups of 8', src: g.arch.src }] };
};

export function makeCard(group, src, [slug, name, chip, sms, mhz, l2, gb, type, bus, rate, bw, watts, tf, year, form, tagline, why, x = {}]) {
  const full = chips[chip], arch = archs[full.arch], channels = bus / 32, clam = x.clam ?? gb / channels >= 4, laptop = form === 'laptop', source = x.src ?? src, lanes = x.lanes ?? 16;
  const off = deadMap(full.gpc, (full.sms - sms) / 2 + (full.void ?? 0)), phases = Math.max(3, Math.min(30, Math.round(watts / 22)));
  const g = { slug, name, chip, sms, mhz, l2, gb, type, bus, rate, bw, watts, tf, form, why, full, arch, channels, clam, laptop, lanes, off, phases, area: full.area, count: clam ? channels * 2 : channels, cores: sms * 128, src: source, ...x };
  g.src = source;
  const physical = { l2MB: l2, ghz: mhz / 1000, transistors: full.transistors, area: full.area, arch: full.src, ...(arch.older && { process: null, processNote: arch.older, older: true }) };
  return {
    slug, name, chip, group, year, tagline, kind: laptop ? 'Laptop GPU' : group === 'Workstations' ? 'Workstation card' : group === 'Data center' ? 'Data center card' : 'Desktop graphics card',
    cardLine: `${x.gbLabel ?? `${gb} GB`} ${type}, ${x.tgp ?? `${watts} W`}`, check: { cores: g.cores, mhz, tf, bus, rate, bw },
    model: { chip, form, size: x.size ?? [250, 120, 20], scale: x.scale, boardL: x.boardL, fe: x.fe, watts, mem: { type, chips: channels, gb, clam }, area: full.area, transistors: full.transistors, sms, l2, l2Full: full.l2,
      gpc: { n: full.gpc[0], t: full.gpc[1], off }, pkg: Math.max(33, Math.round(Math.sqrt(full.area) * 1.98)), rt: true, smL1: 128, pcie: arch.pcie, lanes, outputs: x.outputs, video: x.video, process: 'this chip', ...(full.void && { voids: full.void }) },
    specs: [
      ['Chip', [['GPU', chip, source], ['Architecture', arch.name, arch.src], ['Process', arch.process, arch.src], ['Transistors', `${full.transistors} billion`, full.src], ['Die size', `${full.area} mm²`, full.src], ['Boost clock', `${n(mhz)} MHz`, source]]],
      ['Units', [['SMs', `${sms} of ${full.sms}`, source], ['CUDA cores', n(g.cores), source], ['RT cores', `${sms} (${arch.rt})`, source], ['Tensor cores', `${sms * 4} (${arch.tensor})`, source], ['Texture units', n(sms * 4), source]]],
      ['Memory', [['Capacity', `${x.gbLabel ?? `${gb} GB`} ${type}`, source], ['Bus', `${bus}-bit`, source], ['Data rate', `${rate} Gbps per pin`, source], ['Bandwidth', `${n(bw)} GB/s`, source], ['L2 cache', `${l2} MB`, x.l2Src ?? source]]],
      ['Throughput and power', [['FP32', `${tf.toFixed(1)} TFLOPS`, source], [laptop ? 'GPU power' : 'Board power', x.tgp ?? `${watts} W`, source], ['Host interface', `PCI Express ${arch.pcie}${laptop ? '' : ` × ${lanes}`}`, 'wiki'], ['Released', `${year}`, 'wiki']]],
    ],
    layers: [boardLayer(g), coolerLayer(g), powerLayer(g), memoryLayer(g),
      { ...from4090('package'), body: from4090('package').body.replace('What you see in the photo is', 'What you would see on the top is').replace('The green square', 'The coloured square'), lead: 'The dark rectangle is bare silicon, mounted upside down. Below it, wiring fans out until it is coarse enough for a circuit board.', facts: [{ k: 'Die orientation', v: 'Face down, back exposed', kind: 'std' }, { k: 'Bump and ball counts', v: 'Not published', kind: null }], deeper: pick('package', 'What is the glue') },
      dieLayer(g), gpcLayer(g), smLayer(g), logicLayer(physical), transistorLayer(physical)],
  };
}
