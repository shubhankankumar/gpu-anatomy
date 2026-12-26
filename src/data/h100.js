import { logicLayer, transistorLayer } from './shared-layers.js';
const chip = { l2MB: 50, ghz: 1.98, transistors: 80, area: 814, arch: 'hopper' };
export default {
  slug: 'h100', name: 'H100 Tensor Core GPU', chip: 'GH100', group: 'Data center',
  model: { chip: 'GH100', form: 'sxm', watts: 700, phases: 32, vin: 48, area: 814, transistors: 80, sms: 132, l2: 50, l2Full: 60, gpc: { n: 8, t: 9, off: { 0: [8], 1: [8], 2: [8], 5: [8], 6: [8], 7: [8] } }, hbm: { type: 'HBM3', stacks: 5, dead: 1, per: 16, layers: 8, bus: 5120 }, pkg: 66, fp64: 64, smL1: 256, nvlink: '18 NVLink connections', nvlinkText: 'Together they carry 900 GB/s.', process: 'this chip', system: { kind: 'hgx', name: 'DGX H100', switches: 4, psus: 6, height: 8 } }, kind: 'Data center', year: 2022,
  tagline: 'The chip behind a wave of AI, followed from a full rack to one transistor.',
  cardLine: 'Hopper, 80 GB, up to 700 W',
  photoNote: 'Photos show the PCIe card version. The teardown follows the faster SXM5 module, for which we found no openly licensed photos, so it is drawn as diagrams.',
  gallery: [
    { img: 'h100-front', label: 'Front', cap: 'The H100 PCIe card. It has no fans: the server blows air through it.' },
    { img: 'h100-bracket', label: 'Bracket', cap: 'The bracket is one large vent, with no display outputs at all.' },
    { img: 'h100-power', label: 'Rear and power', cap: 'The far end: heatsink fins on the left and the 16-pin power socket at the top.' },
    { img: 'h100-edge', label: 'Top edge', cap: 'The top edge. The covers along the black strip hide the bridge connectors that link two cards.' },
    { img: 'h100-hands', label: 'In hand', cap: 'Looking into the air intake.' },
    { img: 'h100-stack', label: 'Four cards', cap: 'Four cards stacked: 320 GB of memory between them.' },
    { img: 'h100-ducts', label: 'Improvised cooling', cap: 'Four cards on a desktop test bench. The red ducts replace the airflow a server would supply.' },
    { img: 'h100-server', label: 'In a rack', cap: 'The back of a rack server from the same shoot. This is not a DGX H100.' },
  ],
  specs: [
    ['Chip', [
      ['GPU', 'GH100', 'hopper'], ['Architecture', 'Hopper', 'hopper'], ['Process', 'TSMC 4N (NVIDIA custom)', 'hopper'], ['Transistors', '80 billion', 'hopper'],
      ['Die size', '814 mm²', 'hopper'], ['Boost clock', '1,980 MHz', 'tpuh100']]],
    ['Units, SXM5', [
      ['GPCs', '8', 'hopper'], ['TPCs', '66 of 72', 'hopper'], ['SMs', '132 of 144', 'hopper'], ['CUDA cores', '16,896', 'hopper'],
      ['Tensor cores', '528 (4th generation)', 'hopper'], ['PCIe version', '57 TPCs, 114 SMs', 'hopper']]],
    ['Memory, SXM5', [
      ['Capacity', '80 GB HBM3', 'h100'], ['Bus', '5,120-bit, 5 stacks', 'hopper'], ['Bandwidth', '3.35 TB/s', 'h100'], ['L2 cache', '50 MB', 'hopper'], ['L1 / shared memory', '256 KB per SM', 'hopper']]],
    ['Throughput, SXM5', [
      ['FP64', '34 TFLOPS', 'h100'], ['FP32', '67 TFLOPS', 'h100'], ['FP64 tensor', '67 TFLOPS', 'h100'], ['FP16 tensor, with sparsity', '1,979 TFLOPS', 'h100'], ['FP8 tensor, with sparsity', '3,958 TFLOPS', 'h100']]],
    ['Module, SXM5', [
      ['Maximum power', 'Up to 700 W', 'h100'], ['NVLink', '900 GB/s', 'h100'], ['PCI Express', 'Gen 5, 128 GB/s', 'h100'], ['Multi-Instance GPU', 'Up to 7 instances of 10 GB', 'h100'], ['Decoders', '7 video, 7 JPEG', 'h100']]],
  ],
  layers: [
    {
      id: 'rack', title: 'The rack', diagram: 'rack',
      lead: 'Large AI models do not fit on one GPU, so the real product is a room. Start with one rack.',
      body: `
<p>Training a large model means repeating the same matrix arithmetic an enormous number of times, then having every GPU agree on the result. NVIDIA's reference design, the <strong>DGX SuperPOD</strong>, is built from repeating blocks: 8 GPUs in a server, 4 servers in a rack, 32 servers in a <strong>scalable unit</strong>, and up to four units joined together.</p>
<p>A rack of four holds 32 GPUs. Each server may draw up to 10.2 kW, so the rack must be ready for about <strong>41 kW</strong>, comparable to more than a dozen electric ovens in the space of a wardrobe. All of it becomes heat. In practice the number of servers per rack is often set by power and cooling, not by floor space, and NVIDIA's guide allows for one, two or four.</p>
<p>Racks are joined by <strong>InfiniBand</strong> in a leaf-and-spine pattern. Every server connects to several leaf switches, and every leaf to every spine, so any two servers are only a few hops apart and there are many paths between them.</p>`,
      facts: [
        { k: 'Recommended density', v: '4 DGX H100 per rack', src: 'superpod' },
        { k: 'GPUs per rack', v: '32', kind: 'calc' },
        { k: 'Maximum power per rack', v: '40.8 kW', kind: 'calc' },
        { k: 'Scalable unit', v: '32 servers, 256 GPUs', src: 'superpod' },
        { k: 'Largest reference layout', v: '4 scalable units', src: 'superpod' },
      ],
      deeper: [
        { q: 'What does “rail optimized” mean?', a: `<p>Each server has eight GPUs, each with its own network card. In a rail-optimized network, GPU 1 of every server connects to the same leaf switch, GPU 2 to another, and so on. During training, matching GPUs in different servers exchange data most often, so this wiring keeps their traffic to a single hop.</p>` },
        { q: 'Why does the network matter so much?', a: `<p>In a common form of training, every GPU works out its own adjustments to the model and they must all be averaged before the next step. If the model has 70 billion parameters at 2 bytes each, that is 140 GB for every GPU to combine at each step. Any time spent waiting on the network is time when very expensive chips do nothing.</p>` },
      ],
    },
    {
      id: 'server', title: 'The DGX H100 server', scale: '897 mm deep', diagram: 'dgx',
      lead: 'Eight GPUs, two CPUs, ten network cards and six power supplies, in a box that weighs as much as two adults.',
      body: `
<p>The GPUs do the arithmetic, but they need feeding. Two <strong>56-core Intel Xeon</strong> processors run the operating system, prepare data and issue work. Eight fast drives act as a local cache so training data does not have to cross the network repeatedly.</p>
<p>Each GPU is matched with its own <strong>400 Gb/s network card</strong>, so data can move between a GPU and the network without first being copied through the CPU's memory.</p>
<p>Six power supplies of 3.3 kW give 19.8 kW in total, almost twice the 10.2 kW maximum. This is redundancy: NVIDIA calls it 4+2, meaning four are enough and two may fail.</p>
<p>The eight GPUs alone may use 5.6 kW, 55% of the total. The rest goes to the CPUs, memory, switches, network cards, conversion losses and the fans needed to push air through it all.</p>`,
      facts: [
        { k: 'GPUs', v: '8 × H100, 640 GB total', src: 'dgx' },
        { k: 'CPUs', v: '2 × Intel Xeon 8480C, 56 cores each', src: 'dgx' },
        { k: 'System memory', v: '2 TB in 32 modules', src: 'dgx' },
        { k: 'GPU network', v: '8 × ConnectX-7 at 400 Gb/s', src: 'dgx' },
        { k: 'Storage and management network', v: '2 × dual-port ConnectX-7', src: 'dgx' },
        { k: 'Storage', v: '2 × 1.92 TB for the system, 8 × 3.84 TB cache', src: 'dgx' },
        { k: 'Power supplies', v: '6 × 3.3 kW, 4+2 redundant', src: 'dgx' },
        { k: 'Maximum power', v: '10.2 kW', src: 'dgx' },
        { k: 'Airflow', v: '1,105 CFM at 80% fan speed', src: 'dgx' },
        { k: 'Size', v: '8U, 356 × 482 × 897 mm', src: 'dgx' },
        { k: 'Weight', v: '130.45 kg', src: 'dgx' },
      ],
      deeper: [
        { q: 'Is that airflow enough? Check it.', a: `<p>1,105 cubic feet per minute is 0.52 m³ per second, or about 0.63 kg of air. Carrying away 10.2 kW warms that air by 10,200 ÷ (0.63 × 1,005) = 16 °C. If it enters at the 30 °C limit, it leaves at around 46 °C. The numbers are consistent.</p>` },
        { q: 'What is the difference between DGX and HGX?', a: `<p>HGX is the GPU baseboard: eight modules and their switches, which NVIDIA sells to server makers. DGX is NVIDIA's own finished server built around one. The GPUs are the same.</p>` },
      ],
    },
    {
      id: 'nvlink', title: 'NVLink and NVSwitch', diagram: 'nvlink',
      lead: 'Four switch chips let any GPU in the box read any other GPU’s memory at 900 GB/s.',
      body: `
<p>PCI Express connects a GPU to the rest of the computer, but at 128 GB/s it is about 26 times slower than the GPU's own memory. When a model is split over eight GPUs, that becomes the bottleneck.</p>
<p><strong>NVLink</strong> is NVIDIA's direct GPU-to-GPU connection. Each H100 has 18 links of 50 GB/s, for 900 GB/s in total, counting both directions.</p>
<p>Wiring every GPU to every other directly would split those links seven ways, leaving any single pair with a small share. Instead all links go to four <strong>NVSwitch</strong> chips on the same board. Each GPU connects to all four, so its full bandwidth can go to whichever neighbour needs it.</p>`,
      facts: [
        { k: 'Links per GPU', v: '18', src: 'hopper' },
        { k: 'Total bandwidth per GPU', v: '900 GB/s', src: 'h100' },
        { k: 'Per link, both directions', v: '50 GB/s', kind: 'calc' },
        { k: 'NVSwitch chips', v: '4', src: 'basepod' },
        { k: 'Topology', v: 'Every GPU connects to every switch', src: 'hgx' },
        { k: 'Ports per switch', v: '64', src: 'hopper' },
        { k: 'Compared with PCIe Gen 5 × 16', v: '7 times faster', kind: 'calc' },
      ],
      deeper: [
        { q: 'What is inside a switch chip?', a: `<p>At its heart is a crossbar: picture a grid with inputs along one side and outputs along the other, and a switch at each crossing. Many pairs can talk at once as long as no two want the same output. Around it sit buffers for when they do, plus the high-speed circuits that drive each link.</p>` },
        { q: 'Can the switch do maths?', a: `<p>Yes. NVIDIA's switches include SHARP, which adds up numbers as they pass through. To sum a value held by eight GPUs, each sends its copy once and the switch returns the total, so far less data moves than if the GPUs passed it around themselves.</p>` },
      ],
    },
    {
      id: 'module', title: 'The SXM5 module', diagram: 'sxm',
      lead: 'Not a card but a tile. It presses flat onto the baseboard, with power and data entering from below.',
      body: `
<p>A PCIe card stands on a narrow edge connector, which limits both its power and its links. An <strong>SXM module</strong> lies flat and connects through dense connectors on its underside. That allows 700 W instead of 350 W, and room for all 18 NVLinks. A tall heatsink bolts on top.</p>
<p>Press photos show the processor package in the middle with power parts packed around it. Tom's Hardware counted <strong>29 inductors served by two power stages each</strong>, and three more served by one: 61 power stages for a single chip.</p>
<p>The diagram shows how the parts relate. It is not a scale drawing of the board, and the number of blocks drawn is reduced.</p>`,
      facts: [
        { k: 'Maximum power', v: 'Up to 700 W', src: 'h100' },
        { k: 'PCIe version', v: '350 W', src: 'hopper' },
        { k: 'Inductors', v: '29 + 3', src: 'tomsh100' },
        { k: 'Power stages', v: '61', kind: 'calc' },
        { k: 'Component part numbers', v: 'Not found in a source we could read', kind: null },
      ],
      deeper: [
        { q: 'How is the PCIe card in the photos different?', a: `<p>It uses the same GH100 chip with fewer parts switched on: 114 SMs instead of 132. It runs at half the power, fits an ordinary slot and takes extra power through a 16-pin plug, visible in the rear photo. The connectors along its top edge take NVLink bridges that join two cards.</p>` },
        { q: 'Why does neither version have a fan?', a: `<p>Fans in the server do it better. One wall of large fans is more efficient than many small ones, can be replaced while running, and keeps air moving in one direction from front to back. The four-card photo shows what happens without a server: somebody has to build ducts.</p>` },
      ],
    },
    {
      id: 'power', title: 'Power delivery', diagram: 'buck', calc: { vin: 48, phases: 32, watts: 600, max: 700, volts: 0.9 },
      lead: 'At 700 W and under one volt, the chip can draw more current than several arc welders.',
      body: `
<p>Divide 700 W by 0.9 V and you get nearly <strong>780 amps</strong>. No sensible cable carries that. Power has to travel at a high voltage and be converted right beside the chip.</p>
<p>The circuit that does it is a <strong>buck converter</strong>: a pair of transistors rapidly connects and disconnects the supply, an inductor smooths the pulses into steady current, and capacitors hold the voltage level. Many copies share the load and switch in rotation, so their ripples cancel.</p>
<p>Data center modules are widely reported to take in <strong>about 48 V</strong> instead of the 12 V of a gaming card. Four times the voltage needs a quarter of the current for the same power, and since loss in a wire goes as I²R, the same copper wastes one sixteenth as much. We could not confirm the H100's exact input voltage in a source we could read, so the calculator treats it as an assumption.</p>`,
      facts: [
        { k: 'Current at 700 W and 0.9 V', v: '778 A', kind: 'calc' },
        { k: 'Shared over 32 inductors', v: 'About 24 A each', kind: 'calc' },
        { k: 'Input voltage', v: 'About 48 V', kind: 'est' },
        { k: 'Core voltage', v: 'About 0.7 to 1.1 V', kind: 'est' },
      ],
      deeper: [
        { q: 'How can one transistor pair turn 48 V into 0.9 V?', a: `<p>With difficulty. A plain buck converter would need its upper switch on for under 2% of each cycle, which is hard to control and inefficient. Designs of this kind usually convert in two steps, first to a middle voltage and then to the core voltage. How the H100 divides the job has not been published.</p>` },
        { q: 'Does all 700 W go to the processor cores?', a: `<p>No. It covers the entire module: the cores, caches, HBM memory, NVLink circuits and the losses in the converters themselves. The memory and link circuits have separate supplies at other voltages, so the 778 A figure is an upper bound for the cores.</p>` },
      ],
    },
    {
      id: 'package', title: 'The CoWoS package', diagram: 'cowos',
      lead: 'Seven pieces of silicon sit side by side on an eighth, which exists only to hold wires.',
      body: `
<p>The memory has to connect through 5,120 data wires. A circuit board, or even an ordinary chip package, cannot fit that many in the space. Silicon can, because the machines that make chips can draw wires far finer than any circuit board process.</p>
<p>So NVIDIA uses TSMC's <strong>CoWoS</strong>, for chip on wafer on substrate. The GPU and memory stacks are bonded face down with copper microbumps to a <strong>silicon interposer</strong>: a slab with wiring but no transistors. Vertical copper plugs called <strong>through-silicon vias</strong> take power and outside signals down through it, larger bumps join it to an organic substrate, and that connects to the module.</p>
<p>There are six memory positions, but only <strong>five are live</strong>. The sixth holds a dummy piece of silicon that keeps the package mechanically even.</p>`,
      facts: [
        { k: 'Packaging', v: 'TSMC CoWoS-S', src: 'cowos' },
        { k: 'Active memory stacks', v: '5 of 6 positions', src: 'cowos' },
        { k: 'Sixth position', v: 'Dummy die', src: 'cowos' },
        { k: 'Interposer', v: 'Passive silicon with vias', src: 'cowos' },
        { k: 'Substrate', v: 'Organic (ABF)', src: 'cowos' },
      ],
      deeper: [
        { q: 'Why leave one memory position unused?', a: `<p>The package cannot be repaired. If one stack fails after assembly, a complete GPU and five good stacks would be scrap. Selling every H100 with five means a failure in any one position need not be fatal. NVIDIA has not explained the choice, though, and early press reports disagree on the reason, so take this as the likely explanation.</p>` },
        { q: 'Why not put the memory on the GPU die itself?', a: `<p>Logic and DRAM are made by different processes. DRAM wants deep capacitors that barely leak; logic wants fast transistors and many layers of wire. Combining them makes both worse. The die is also already close to the largest size a lithography machine can print, about 858 mm².</p>` },
        { q: 'Why did packaging become a shortage?', a: `<p>An interposer has to be larger than everything it carries, so few fit on a wafer, and the assembly steps are exacting. In 2023, analysts named CoWoS capacity and HBM supply, not the GPU wafers, as main limits on how many of these could be made.</p>` },
      ],
    },
    {
      id: 'hbm', title: 'High Bandwidth Memory', diagram: 'hbm',
      lead: 'Gaming memory sends bits very fast down a few wires. HBM sends them more slowly down thousands.',
      body: `
<p>Bandwidth is wires times speed. The RTX 4090 uses 384 wires at 21 Gb/s each. The H100 uses <strong>5,120 wires at about 5.2 Gb/s</strong>, a quarter of the speed but thirteen times as many. The result is 3.35 TB/s, more than three times as much.</p>
<p>The slower wires are a benefit. They are only millimetres long, so they have little capacitance to charge, and simple two-level signals are enough. Each bit costs much less energy to move.</p>
<p>Each stack is a tower of thin DRAM dies on a base layer that handles communication. <strong>Through-silicon vias</strong> run up the tower like lift shafts. A stack holds 16 GB and offers a 1,024-bit interface; five give 80 GB and 5,120 bits.</p>`,
      facts: [
        { k: 'Capacity', v: '5 × 16 GB = 80 GB', src: 'cowos' },
        { k: 'Interface', v: '5,120-bit', src: 'hopper' },
        { k: 'Interface per stack', v: '1,024-bit', kind: 'calc' },
        { k: 'Bandwidth', v: '3.35 TB/s', src: 'h100' },
        { k: 'Speed per wire', v: '5.2 Gb/s', kind: 'calc' },
        { k: 'DRAM layers per stack', v: '8', src: 'cowos' },
      ],
      deeper: [
        { q: 'How do you drill a hole through a chip?', a: `<p>Etch a deep, narrow hole into the silicon, line it with an insulator and fill it with copper. Then grind the wafer down from behind until the copper shows. The dies end up only tens of micrometres thick, thinner than a sheet of paper, which is how a stack of eight still sits level with the GPU beside it.</p>` },
        { q: 'What is the drawback?', a: `<p>Cost and heat. Stacks are difficult to make, one bad layer spoils the tower, and capacity is fixed at assembly. Heat from lower layers must escape through those above, and DRAM leaks charge faster as it warms, so it needs refreshing more often.</p>` },
        { q: 'How long does it take to read the whole memory?', a: `<p>80 GB ÷ 3.35 TB/s = 24 milliseconds. This sets a real limit on chatbots. Producing one word-piece for one user means reading every weight in the model once, so if the weights fill the memory, a single GPU can manage only about 42 per second, however fast its arithmetic. Serving many users together shares each read among all of them.</p>` },
      ],
    },
    {
      id: 'die', title: 'The GH100 die', scale: '814 mm²', diagram: 'die',
      die: { gpcs: 8, tpcs: 9, off: { 0: [8], 1: [8], 2: [8], 5: [8], 6: [8], 7: [8] }, cols: 4, l2: '50 MB of 60 MB L2 cache active', mem: 6, memOff: [5], memLabel: 'HBM3 stack interface', top: 'PCI Express Gen 5, scheduling front end', bottom: '18 NVLink connections, video and JPEG decoders' },
      lead: 'At 814 mm² this is about as big as a single chip can be. It holds 144 processors, and 132 are used.',
      body: `
<p>Lithography machines expose a wafer one rectangle at a time, and the largest rectangle is 26 by 33 mm, or 858 mm². GH100 fills about <strong>95%</strong> of that limit. To go further, NVIDIA would need more than one die, which is what came with later generations.</p>
<p>The arrangement resembles its gaming cousin: 8 GPCs of 9 TPCs, each with 2 SMs, for 144 in all. The H100 SXM5 ships with <strong>132 enabled</strong>, so that dies with a few faulty blocks can still be used.</p>
<p>What differs is the purpose. There are <strong>no ray tracing cores</strong>, and only two TPCs can do graphics work at all. The space goes to double-precision units for science, larger tensor cores, bigger L1 caches and NVLink.</p>`,
      facts: [
        { k: 'Active SMs', v: '132 of 144', src: 'hopper' },
        { k: 'Active TPCs', v: '66 of 72', src: 'hopper' },
        { k: 'Active L2', v: '50 MB of 60 MB', src: 'hopper' },
        { k: 'Largest printable die', v: '858 mm²', kind: 'std' },
        { k: 'Share of that limit', v: '95%', kind: 'calc' },
        { k: 'Side length if it were square', v: '28.5 mm', kind: 'calc' },
      ],
      deeper: [
        { q: 'How rare is a perfect one?', a: `<p>With the simple model e<sup>−A×D</sup> and an <em>assumed</em> 0.1 defects per cm², an 8.14 cm² die is flawless about 44% of the time. Accepting up to 12 dead SMs rescues many of the others. The true defect rate is not public.</p>` },
        { q: 'What is Multi-Instance GPU?', a: `<p>One H100 can be split into as many as seven separate GPUs, each with its own SMs, its own share of L2 and its own path to memory. Because the split is enforced in hardware, one user's heavy job cannot slow another's. It suits clouds that rent to customers who need only a slice.</p>` },
        { q: 'What is confidential computing?', a: `<p>Normally data is encrypted in storage and in transit, but not while it is being processed. The H100 can form a protected environment together with the CPU, in which data moving between them is encrypted and the machine's owner cannot look inside. It lets a hospital, for example, use a rented GPU without trusting the landlord.</p>` },
        { q: 'Is the map accurate?', a: `<p>The totals are official. The positions are not: which TPCs are disabled varies between chips, and NVIDIA does not publish a floor plan with exact coordinates. The map spreads six disabled TPCs over the clusters as one possible example.</p>` },
      ],
    },
    {
      id: 'sm', title: 'The streaming multiprocessor', diagram: 'sm',
      sm: { alu: '32 CUDA cores', aluNote: '32 FP32, 16 INT32', extra: '16 FP64 units', l1: '256 KB L1 cache and shared memory', rt: null, tex: '4 texture units', ls: 'Load/store units' },
      lead: 'The same basic engine as a gaming chip, rebuilt for matrices and for scientific precision.',
      body: `
<p>An SM runs threads in groups of 32 called <strong>warps</strong>. All 32 carry out the same instruction on different data, so a single scheduler can feed a wide row of calculators. When a warp must wait for memory, another takes its turn.</p>
<p>There are four partitions, each with its own scheduler, register file, 32 CUDA cores and a tensor core. Hopper adds <strong>64 double-precision units</strong> per SM. A gaming Ada SM has two. Weather models, simulations and engineering codes need that precision, because small rounding errors build up over billions of steps.</p>
<p>You can check NVIDIA's numbers. 16,896 cores × 2 operations × 1.98 GHz = <strong>67 TFLOPS</strong>. Half as many FP64 units gives half: 33.5, listed as 34.</p>`,
      facts: [
        { k: 'CUDA cores', v: '128 per SM', src: 'hopper' },
        { k: 'FP64 units', v: '64 per SM', src: 'hopper' },
        { k: 'Tensor cores', v: '4 per SM', src: 'hopper' },
        { k: 'Register file', v: '256 KB per SM', src: 'hopper' },
        { k: 'L1 cache / shared memory', v: '256 KB per SM', src: 'hopper' },
        { k: 'Warp size', v: '32 threads', kind: 'std' },
      ],
      deeper: [
        { q: 'What are DPX instructions?', a: `<p>Many problems, such as aligning DNA, are solved by filling in a table where each cell depends on its neighbours: add a score, then keep the best. DPX does that add-and-compare in one step. NVIDIA quotes up to 7 times the speed of the previous generation for these algorithms.</p>` },
        { q: 'What are thread block clusters?', a: `<p>Before Hopper, threads could share fast memory only within one SM. Clusters let a group of SMs work together and read each other's shared memory directly, without a detour through L2.</p>` },
      ],
    },
    {
      id: 'tensor', title: 'The tensor core', diagram: 'matmul',
      lead: 'Nearly all the work in a neural network is one operation: multiply two grids of numbers.',
      body: `
<p>To multiply matrices, take a row from the first and a column from the second, multiply them pair by pair, and add up the results. That gives one number of the answer. Repeat for every row and column.</p>
<p>Notice that each input is used many times. A CUDA core would fetch the same numbers again and again. A <strong>tensor core</strong> loads a block of each matrix once and sends the values across a grid of small multipliers, so one read supports many calculations. As moving data costs more energy than arithmetic, that reuse is where the advantage comes from.</p>
<p>The second advantage is smaller numbers. Neural networks tolerate rounding, so Hopper added <strong>FP8</strong>, which stores a number in a single byte. Half the size of FP16 means twice the throughput and half the traffic. The <strong>Transformer Engine</strong> is NVIDIA's name for the hardware and software that choose, layer by layer, where 8 bits are enough.</p>`,
      facts: [
        { k: 'FP8, with sparsity', v: '3,958 TFLOPS', src: 'h100' },
        { k: 'FP8, dense', v: 'About 1,979 TFLOPS', kind: 'calc' },
        { k: 'FP16, with sparsity', v: '1,979 TFLOPS', src: 'h100' },
        { k: 'FP64', v: '67 TFLOPS', src: 'h100' },
        { k: 'Tensor cores on the module', v: '528', src: 'hopper' },
      ],
      deeper: [
        { q: 'What does “with sparsity” mean?', a: `<p>Many weights in a trained network are close to zero. If, in each group of four, two are forced to exactly zero, the hardware skips them and doubles its rate. It only helps when a model has been prepared that way, so the honest everyday figure is the dense one: half the headline number.</p>` },
        { q: 'What are the two kinds of FP8?', a: `<p>Eight bits must be shared between range and precision. One format (E4M3) uses 4 exponent bits and 3 mantissa bits, for more precision. The other (E5M2) uses 5 and 2, for more range. Typically, activations and weights use the first and gradients, which vary widely in size, use the second. Results are added up in FP16 or FP32 so that errors do not pile up.</p>` },
      ],
    },
    logicLayer(chip),
    transistorLayer(chip),
    {
      id: 'token', title: 'Follow one word', diagram: null,
      lead: 'Now put it back together. Here is what happens when a chatbot writes one more word.',
      body: `
<ol>
<li>Your message arrives over the network. A CPU splits it into <strong>tokens</strong>, which are pieces of words, and passes their numbers to the GPUs over PCI Express.</li>
<li>Each token becomes a list of thousands of numbers, looked up from a table in <strong>HBM</strong>.</li>
<li>For each layer of the model, weights stream from HBM across the <strong>interposer</strong> into L2 and L1.</li>
<li><strong>Tensor cores</strong> multiply the token's numbers by those weights, mostly in 8 or 16 bits. CUDA cores handle the steps between.</li>
<li>If the model is split across GPUs, partial results cross <strong>NVLink</strong> through the switches and are added together.</li>
<li>After the last layer there is a score for every token the model knows. One is chosen and sent back.</li>
<li>The whole process starts again for the next token, now with one more in its history.</li>
</ol>
<p>Each step ends as heat, carried off by the heatsink, the server's fans and finally the building's cooling system.</p>`,
      facts: [
        { k: 'Time to read all 80 GB once', v: '24 ms', kind: 'calc' },
        { k: 'Time to send 1 GB over NVLink, one direction', v: '2.2 ms', kind: 'calc' },
        { k: 'Time to send 1 GB over PCIe Gen 5, one direction', v: '16 ms', kind: 'calc' },
      ],
      deeper: [],
    },
  ],
};
