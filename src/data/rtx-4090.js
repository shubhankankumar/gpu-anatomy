import { logicLayer, transistorLayer } from './shared-layers.js';
const chip = { l2MB: 72, ghz: 2.52, transistors: 76.3, area: 608.5, arch: 'ada' };
export default {
  slug: 'rtx-4090', name: 'GeForce RTX 4090', chip: 'AD102', group: 'GeForce RTX 40',
  model: { chip: 'AD102', form: 'photo4090', size: [305, 136, 61], watts: 450, phases: 20, mem: { type: 'GDDR6X', chips: 12, gb: 24 }, area: 608.5, transistors: 76.3, sms: 128, l2: 72, l2Full: 96, gpc: { n: 12, t: 6, off: { 11: [0, 1, 2, 3, 4, 5], 4: [5], 8: [5] } }, pkg: 49, rt: true, smL1: 128, pcie: 'Gen 4', process: 'this chip', video: 'It has two video encoders and one decoder.' }, kind: 'Gaming', year: 2022,
  tagline: 'A 450 W gaming card, opened from its fans down to a single transistor.',
  cardLine: 'Ada Lovelace, 24 GB, 450 W',
  photoNote: 'Photos show the Founders Edition. The bare board carries a pre-production chip marked “qual sample”.',
  gallery: [
    { img: '4090-front', label: 'Front', cap: 'The front face. One fan is visible here; the second is on the other side.' },
    { img: '4090-angle', label: 'Top edge', cap: 'The top edge, with the fins and the recessed power socket.' },
    { img: '4090-box', label: 'In its box', cap: 'The card on its presentation stand.' },
    { img: '4090-closeup', label: 'Shroud', cap: 'The metal frame that crosses in an X and doubles as structure.' },
    { img: '4090-bracket', label: 'Bracket', cap: 'RTX 3090 on the left, RTX 4090 on the right. The bracket vents warm air out of the case.' },
    { img: '4090-connector', label: 'Power socket', cap: 'RTX 4090 above, RTX 3090 below. The 16-pin power socket sits in the notch.' },
    { img: '4090-board-back', label: 'Board, back', cap: 'Backplate off. The board stops short so the right-hand fan can blow straight through.' },
    { img: '4090-cooler', label: 'Cooler off', cap: 'The cooler lifted away from the board, thermal paste still on the chip.' },
    { img: '4090-coldplate', label: 'Cold plate', cap: 'The underside of both coolers: RTX 3090 above, RTX 4090 below.' },
    { img: '4090-board', label: 'Board, front', cap: 'The bare circuit board. Every visible part is labelled in the teardown.' },
    { img: '4090-die', label: 'The chip', cap: 'The AD102 die, ringed by its metal stiffener, memory chips and inductors.' },
  ],
  specs: [
    ['Chip', [
      ['GPU', 'AD102', 'ada'], ['Architecture', 'Ada Lovelace', 'ada'], ['Process', 'TSMC 4N (NVIDIA custom)', 'ada'],
      ['Transistors', '76.3 billion', 'ada'], ['Die size', '608.5 mm²', 'ada'], ['Boost clock', '2,520 MHz', 'ada']]],
    ['Units', [
      ['GPCs', '11 of 12', 'ada'], ['TPCs', '64 of 72', 'ada'], ['SMs', '128 of 144', 'ada'], ['CUDA cores', '16,384', 'ada'],
      ['RT cores', '128 (3rd generation)', 'ada'], ['Tensor cores', '512 (4th generation)', 'ada'], ['Texture units', '512', 'ada'], ['ROPs', '176', 'ada']]],
    ['Memory', [
      ['Capacity', '24 GB GDDR6X', 'ada'], ['Bus', '384-bit', 'ada'], ['Data rate', '21 Gbps per pin', 'ada'], ['Bandwidth', '1,008 GB/s', 'ada'],
      ['L2 cache', '72 MB (73,728 KB)', 'ada'], ['L1 / shared memory', '16,384 KB', 'ada'], ['Register files', '32,768 KB', 'ada']]],
    ['Throughput', [
      ['FP32 and FP16', '82.6 TFLOPS', 'ada'], ['FP8 tensor', '660.6 TFLOPS, 1,321.2 with sparsity', 'ada'], ['FP16 tensor', '330.3 TFLOPS, 660.6 with sparsity', 'ada'],
      ['Ray tracing', '191 RT-TFLOPS', 'ada'], ['Pixel fill', '443.5 Gpixel/s', 'ada'], ['Texture fill', '1,290.2 Gtexel/s', 'ada']]],
    ['Card', [
      ['Graphics power', '450 W', 'ada'], ['Host interface', 'PCI Express Gen 4', 'ada'], ['Video engines', '2 × NVENC (8th gen), 1 × NVDEC (5th gen)', 'ada'],
      ['Size, measured', '305 × 136 × 61 mm', 'tomsbox'], ['Weight, measured', '2.181 kg', 'tpu'], ['Display outputs', '3 × DisplayPort, 1 × HDMI', 'photo']]],
  ],
  layers: [
    {
      id: 'cooler', title: 'The cooler', scale: '305 mm', diagram: 'cooler',
      lead: 'Most of what you hold is not electronics. It is a machine for moving 450 watts of heat into the air.',
      body: `
<p>Every watt the card draws ends up as heat; a computer does no mechanical work to carry the energy away. If all 450 W left through the chip, each square centimetre of silicon would shed about 74 W. A kitchen hob ring manages something like 7. Without help, the chip would overheat in moments.</p>
<p>So the cooler's job is to <strong>spread</strong>, then <strong>carry</strong>, then <strong>release</strong>. Directly on the chip sits a <strong>vapor chamber</strong>: a flat, sealed metal box holding a little water at very low pressure, so it boils at modest temperatures. Water boils off the hot spot, the vapor rushes to cooler areas, condenses, and a porous wick draws the liquid back. Boiling absorbs a huge amount of energy, so removing 450 W takes only about 0.2 grams of water per second.</p>
<p><strong>Heatpipes</strong> are the same idea drawn out into tubes. They carry heat from the chamber into thin metal <strong>fins</strong>, whose job is surface area. Air is a poor conductor, so you need a great deal of metal touching a great deal of air.</p>
<p>The two fans work on opposite faces. One blows into the fins over the board and out through the bracket. The other has no board behind it at all, so air passes straight through the card.</p>`,
      facts: [
        { k: 'Heat to remove', v: '450 W', src: 'ada' },
        { k: 'Heat per cm² of die, upper bound', v: '74 W', kind: 'calc' },
        { k: 'Heatpipes', v: '6', src: 'tpu' },
        { k: 'Chip and memory cooling', v: 'Both touch the vapor chamber', src: 'igor' },
        { k: 'Power stage cooling', v: 'Through the metal support frame', src: 'igor' },
        { k: 'Thickness', v: '3 slots', src: 'tpu' },
      ],
      deeper: [
        { q: 'How much air does 450 W need?', a: `<p>Heat carried by air = mass flow × specific heat × temperature rise. Air holds about 1,005 J per kilogram per degree. If it may warm by 15 °C, you need 450 ÷ (1,005 × 15) = 0.030 kg every second, or roughly 25 litres. That is about 53 cubic feet per minute actually passing through the fins, which is why both the fans and the fin stack are so big.</p>` },
        { q: 'Why the paste between chip and cooler?', a: `<p>Two polished metal faces touch only at their high points; the rest is air, a very good insulator. Thermal paste fills those microscopic gaps. It conducts far worse than copper, so the ideal layer is as thin as possible. The memory and power stages sit at different heights, so they use soft thermal pads instead.</p>` },
        { q: 'How do you open one?', a: `<p>In order: the backplate comes off, exposing the rear of the board; the fan and lighting cables unplug; the screws that clamp the cooler around the chip are released; then the board lifts out of the cooler. The gallery shows each stage. Exact screw types and torque are not in the sources used here, so treat this as an outline, not a repair guide.</p>` },
      ],
    },
    {
      id: 'board', title: 'The circuit board', diagram: 'hotspots',
      lead: 'Everything on the board serves the chip in the middle: feed it, remember for it, or connect it.',
      body: `
<p>A printed circuit board is a sandwich of copper sheets and glass-fibre, etched into wires. Some layers carry signals. Others are nearly solid copper, used to deliver power and return it with as little resistance as possible.</p>
<p>The placement follows from physics. Memory hugs the chip because its signals change every 95 picoseconds and cannot travel far. Power parts form walls on both sides because hundreds of amps should not travel far either. The deep V cut at the right is the space left for the flow-through fan.</p>`,
      facts: [
        { k: 'GPU inductors', v: '20 (12 left, 8 right)', kind: 'photo' },
        { k: 'Memory inductors', v: '3, turned on their side', kind: 'photo' },
        { k: 'Memory chips', v: '12, all on the front', kind: 'photo' },
        { k: 'Board layer count', v: 'Not found in a source we could read', kind: null },
      ],
      deeper: [
        { q: 'Why are some spots empty?', a: `<p>Four inductor-sized positions beside the right-hand column have bare solder pads. Leaving unused positions is common: one board design can serve several power levels, and the maker fits only as many phases as the product needs. NVIDIA has not said what these were for.</p>` },
        { q: 'What are the hundreds of tiny specks?', a: `<p>Mostly ceramic capacitors and resistors. A capacitor next to a chip is a tiny local reservoir. When millions of transistors switch at once, demand for current jumps in nanoseconds, much faster than the main power circuits can react. The nearby capacitors cover the gap. The closer they are the better, because every millimetre of wire adds inductance, which resists sudden change.</p>` },
        { q: 'Where is the BIOS chip?', a: `<p>There will be a small flash memory holding the startup firmware (the VBIOS), which sets clocks, voltages and power limits before any driver loads. It cannot be confidently picked out in this photo, so it is not labelled. The same goes for the voltage controller.</p>` },
      ],
    },
    {
      id: 'power', title: 'Power delivery', diagram: 'buck', calc: { vin: 12, phases: 20, watts: 350, max: 450, volts: 1.0 },
      lead: 'The cable brings 12 volts. The chip wants about one volt, and hundreds of amps of it.',
      body: `
<p>Power is voltage times current. At 12 V, 450 W is 37.5 A, which a thick connector can manage. At around 1 V, the same power means hundreds of amps, more than a car's starter motor may draw. Wires waste power as I²R, so doubling the current quadruples the loss. The answer is to carry power at 12 V and convert it at the last possible centimetre.</p>
<p>The converter is called a <strong>buck converter</strong>, and it is built from three ideas:</p>
<ol>
<li><strong>Chop.</strong> A pair of transistors connects the output to 12 V for a sliver of time, then to ground, hundreds of thousands of times a second. On for one twelfth of the time averages out to 1 V.</li>
<li><strong>Smooth.</strong> An inductor resists changes in current, so the violent chopping becomes a gentle ripple.</li>
<li><strong>Store.</strong> Capacitors hold the output steady while the current rises and falls.</li>
</ol>
<p>One such circuit cannot carry the whole load, so the card runs many side by side. They take turns, evenly spaced, so one's ripple peak fills another's trough. NVIDIA describes <strong>20 phases for the GPU and 3 for the memory</strong>, and you can count exactly that many inductors in the board photo.</p>`,
      facts: [
        { k: 'Phases', v: '20 GPU + 3 memory', src: 'toms4090' },
        { k: 'Voltage controller', v: 'Monolithic Power MP2891', src: 'igor' },
        { k: 'Phase inductors', v: 'Marked R22, read as 0.22 µH', kind: 'photo' },
        { k: 'Bulk capacitors', v: '13 cans marked 180 µF, 16 V', kind: 'photo' },
        { k: 'Input current at 450 W', v: '37.5 A at 12 V', kind: 'calc' },
        { k: 'Slot power limit', v: '75 W', kind: 'std' },
        { k: '16-pin connector limit', v: '600 W', kind: 'std' },
      ],
      deeper: [
        { q: 'Is it 20 phases or 10?', a: `<p>Sources count differently. NVIDIA's own figure, reported by Tom's Hardware, is 20 + 3. igor'sLAB describes the GPU side as 10 control phases, each driving two converters. Both agree on 20 physical converter circuits. The difference is whether two that switch together count as one phase or two.</p>` },
        { q: 'What does the 0.22 µH inductor do, in numbers?', a: `<p>The ripple in each phase is ΔI = V<sub>out</sub> × (1 − D) ÷ (L × f). For 1 V out, a duty cycle D of 1/12, L = 0.22 µH and an <em>assumed</em> 500 kHz switching rate, the current swings by about 8.3 A. A larger inductor would ripple less but would respond more slowly when a game suddenly demands full power. 0.22 µH is a compromise.</p>` },
        { q: 'Why did some 16-pin connectors melt?', a: `<p>Six pins carry the 12 V supply. At 600 W the current is 50 A, or 8.3 A per pin if it is shared equally. Nothing in a simple parallel connection forces it to be equal. If the plug is not fully seated, some contacts have higher resistance, the rest take more current, and heat at a contact rises with the square of the current. The four small extra pins are sense lines that tell the card how much power the cable may supply.</p>` },
        { q: 'What is a power stage?', a: `<p>The small black square beside each inductor. It packs both switching transistors and their driver into one package, and usually reports its own current and temperature. The upper transistor is on only a twelfth of the time while the lower one carries current the rest, so the two are sized differently. The exact part used on the Founders Edition was not confirmed by the sources we could read.</p>` },
        { q: 'How does it react to sudden load?', a: `<p>The controller continuously compares the real output voltage with the target and adjusts the on-time of each phase. NVIDIA said it added a PID feedback loop on this card to manage power spikes. PID means correcting for the present error, the accumulated error and how fast the error is changing.</p>` },
      ],
    },
    {
      id: 'memory', title: 'Graphics memory', scale: '12 chips', diagram: 'pam4',
      lead: 'Twelve chips hold 24 GB and move a terabyte every second by sending four voltage levels instead of two.',
      body: `
<p>A DRAM bit is the simplest memory there is: <strong>one capacitor and one transistor</strong>. A charged capacitor is a 1, an empty one a 0. It is tiny, which is why you can have 24 GB of it. The price is that the charge leaks, so every cell has to be read and rewritten many times a second, and reading a cell empties it, so it must be restored afterwards.</p>
<p>Each of the twelve chips stores 2 GB and connects through 32 data wires: 12 × 32 = 384 bits. Each wire carries 21 billion bits per second, so 384 × 21 ÷ 8 = <strong>1,008 GB/s</strong>.</p>
<p>An ordinary wire signals with two levels, high or low. <strong>GDDR6X uses four</strong>, a scheme called PAM4, so each symbol carries two bits. The wire therefore changes 10.5 billion times a second, not 21. The catch is that the four levels sit three times closer together, so noise that a normal signal would shrug off can cause an error. That is one reason the chips crowd so close to the GPU.</p>`,
      facts: [
        { k: 'Chips', v: '12 × 2 GB', kind: 'photo' },
        { k: 'Marking', v: 'D8BZC', kind: 'photo' },
        { k: 'Decodes to', v: 'Micron MT61K512M32KPA-21:U', src: 'tpumatrix' },
        { k: 'Bandwidth', v: '1,008 GB/s', src: 'ada' },
        { k: 'Time per symbol', v: '95 picoseconds', kind: 'calc' },
        { k: 'Storage capacitors', v: 'About 206 billion', kind: 'calc' },
      ],
      deeper: [
        { q: 'How far does a signal get in 95 picoseconds?', a: `<p>In circuit board material, signals travel at roughly half the speed of light, around 15 cm per nanosecond. In 95 ps that is about 14 mm. So on a trace a few centimetres long, several symbols are in flight at the same moment, one behind another. If two wires of a group differ by even a millimetre or two, their bits drift apart in time. That is why you often see traces that wiggle: the shorter ones are padded to match.</p>` },
        { q: 'What happens inside a memory chip on a read?', a: `<p>Cells are arranged in rows and columns. The chip raises one row's wire, and thousands of cells at once share their charge with the column wires. Each nudges its column by a small voltage. Sense amplifiers, which are cross-coupled inverters much like an SRAM cell, tip fully towards 1 or 0, which both reads the value and refills the capacitor. Then the requested columns are sent out.</p><p>Opening a row is slow; reading more from an open row is quick. GPUs reorder their requests to exploit this.</p>` },
        { q: 'Why were 24 chips needed on the RTX 3090?', a: `<p>Its chips held 1 GB each, so 24 GB needed 24 of them, half on the back of the board. The RTX 4090 uses 2 GB chips, so all twelve fit on the front, under the vapor chamber where they are easier to cool.</p>` },
      ],
    },
    {
      id: 'package', title: 'The chip package', diagram: 'flipchip',
      lead: 'The dark rectangle is bare silicon, mounted upside down. Below it, wiring fans out until it is coarse enough for a circuit board.',
      body: `
<p>The chip's contacts are far too fine for a circuit board to meet. The <strong>package</strong> bridges the two scales.</p>
<p>The die is a <strong>flip chip</strong>: transistors face down, and thousands of microscopic solder bumps cover its face. Using the whole face, not only the edges, gives short, plentiful paths for power, which matters when you are supplying hundreds of amps. What you see in the photo is the polished back of the silicon, which conveniently faces the cooler.</p>
<p>The green square is the <strong>substrate</strong>, a miniature circuit board that spreads the bumps out to larger solder balls underneath. The bright metal frame is a <strong>stiffener</strong>. Silicon and substrate expand at different rates when hot, and the frame stops the package from bowing and cracking its joints.</p>`,
      facts: [
        { k: 'Marking in the photo', v: 'AD102-300-A1, qual sample', kind: 'photo' },
        { k: 'Die orientation', v: 'Face down, back exposed', kind: 'photo' },
        { k: 'Stiffener', v: 'Metal frame around the substrate', kind: 'photo' },
        { k: 'Bump and ball counts', v: 'Not published', kind: null },
      ],
      deeper: [
        { q: 'What does “TW 2224A1” mean?', a: `<p>By common convention, TW is the country (Taiwan) and 2224 a date code: year 22, week 24, so June 2022. That fits a qualification sample made a few months before launch. NVIDIA does not document the code, so treat this as an informed reading.</p>` },
        { q: 'What is the glue around the edge?', a: `<p>Underfill: a resin drawn in between the bumps after soldering. Without it, the bumps alone would take all the stress each time the chip heats and cools, and would crack from fatigue. The resin spreads that stress across the whole area.</p>` },
        { q: 'What is on the other side of the board?', a: `<p>The back photo shows a dense block of capacitors directly beneath the chip, inside the mounting plate. That is the closest place on the board to the chip's power pins, so it is where local charge storage does the most good.</p>` },
      ],
    },
    {
      id: 'die', title: 'The AD102 die', scale: '608.5 mm²', diagram: 'die',
      die: { gpcs: 12, tpcs: 6, off: { 11: [0, 1, 2, 3, 4, 5], 4: [5], 8: [5] }, cols: 6, l2: '72 MB of 96 MB L2 cache active', mem: 12, memLabel: '32-bit GDDR6X controller', top: 'PCI Express Gen 4, scheduling front end', bottom: '2 × NVENC, NVDEC, optical flow, display engine' },
      lead: 'A chip this size is a city of identical districts. The RTX 4090 has 128 of its 144 processors switched on.',
      body: `
<p>A CPU spends its transistors on finishing one task quickly. A GPU spends them on <strong>doing the same thing to many items at once</strong>, because pixels and matrix entries are mostly independent. So the design is one good block, copied over and over.</p>
<p>The full die has <strong>12 graphics processing clusters</strong> (GPCs). Each holds 6 texture processing clusters (TPCs), and each of those holds 2 streaming multiprocessors (SMs). That makes 144 SMs. Through the middle runs the shared <strong>L2 cache</strong>, and around the edge are the memory controllers and connections to the outside.</p>
<p>The RTX 4090 uses 11 GPCs, 64 TPCs and 128 SMs. The remainder is on the silicon but disabled. This is deliberate: on a die this large, a perfect copy is rare, and allowing a few dead blocks means many more chips can be sold.</p>
<p>The L2 cache is the big change of this generation: 72 MB, against 6 MB on the RTX 3090 Ti. Data found in cache does not have to cross the memory bus, which saves both time and energy.</p>`,
      facts: [
        { k: 'Active SMs', v: '128 of 144', src: 'ada' },
        { k: 'Active GPCs', v: '11 of 12', src: 'ada' },
        { k: 'Active L2', v: '72 MB of 96 MB', src: 'ada' },
        { k: 'Memory controllers', v: '12 × 32-bit', src: 'ada' },
        { k: 'Side length if it were square', v: '24.7 mm', kind: 'calc' },
        { k: 'FP64 units on the full die', v: '288 (2 per SM)', src: 'ada' },
      ],
      deeper: [
        { q: 'How rare is a perfect die?', a: `<p>A simple model says the share of dies with no defect is e<sup>−A×D</sup>, where A is the area and D the number of defects per cm². With an <em>assumed</em> D of 0.1, a 6.085 cm² die comes out flawless about 54% of the time, while a 1 cm² die manages 90%. The real defect rate is a trade secret, but the shape of the curve explains why big chips ship with spare parts.</p>` },
        { q: 'Which SMs are switched off?', a: `<p>It varies from chip to chip, because defects land at random. The map here shows one arrangement that adds up to the official totals: one whole GPC and two more TPCs. It is a diagram of the count, not a photograph of the layout.</p>` },
        { q: 'What are the video and optical flow blocks?', a: `<p>Fixed-function hardware. Encoding video on general cores works but wastes power, so a small dedicated circuit does it instead. The two NVENC blocks encode, NVDEC decodes, and the optical flow accelerator estimates how each patch of an image moved between two frames. DLSS Frame Generation uses that motion to help build in-between frames.</p>` },
        { q: 'Who decides what runs where?', a: `<p>A front end reads commands from the driver and hands out work to the GPCs. There is no per-pixel plan made in advance: work is broken into small batches and given to whichever units have room, which keeps the chip busy even when some parts of an image are much harder than others.</p>` },
      ],
    },
    {
      id: 'gpc', title: 'One graphics cluster', diagram: 'gpc',
      lead: 'Each GPC is close to a complete small GPU. It takes in triangles and sends out pixels.',
      body: `
<p>Games describe the world as triangles. A GPC contains the hardware that turns them into pixels.</p>
<ol>
<li>The <strong>PolyMorph engine</strong>, one in each TPC, fetches corner points and handles geometry.</li>
<li>The SMs run small programs, called shaders, that work out where each corner lands on screen.</li>
<li>The <strong>raster engine</strong> finds which pixels each triangle covers. For each edge it evaluates a simple equation whose sign says which side a pixel is on; inside means inside all three.</li>
<li>The SMs run again, once per covered pixel, to work out colour.</li>
<li>The <strong>ROPs</strong> finish the job: check whether something nearer is already there, blend transparency and write the result.</li>
</ol>`,
      facts: [
        { k: 'TPCs per full GPC', v: '6', src: 'ada' },
        { k: 'SMs per full GPC', v: '12', src: 'ada' },
        { k: 'Raster engines', v: '1 per GPC', src: 'ada' },
        { k: 'ROPs', v: '16 per GPC, in two groups of 8', src: 'ada' },
        { k: 'Total ROPs', v: '11 × 16 = 176', kind: 'calc' },
        { k: 'Peak pixel rate', v: '176 × 2.52 GHz = 443.5 Gpixel/s', kind: 'calc' },
      ],
      deeper: [
        { q: 'Why shade pixels in groups of four?', a: `<p>Textures are stored at several sizes, and the GPU must choose one. To know how quickly a texture is changing across the screen, it compares neighbouring pixels, so pixels are always shaded in 2 × 2 blocks. Very small triangles waste some of that work, because pixels outside the triangle are still computed as helpers.</p>` },
        { q: 'How does it avoid drawing hidden surfaces?', a: `<p>Every pixel keeps a depth value. If a new fragment is farther away than what is stored, it can be thrown out. Doing this check <em>before</em> running the shader saves the most, so hardware also keeps coarse depth for whole tiles and can reject large areas at once.</p>` },
      ],
    },
    {
      id: 'sm', title: 'The streaming multiprocessor', diagram: 'sm',
      sm: { alu: '32 CUDA cores', aluNote: '16 FP32, 16 FP32 or INT32', extra: null, l1: '128 KB L1 cache and shared memory', rt: 'Ray tracing core', tex: '4 texture units', ls: '4 load/store' },
      lead: 'This is where work happens. 128 CUDA cores march in step, with help from specialists for AI and for light.',
      body: `
<p>A <strong>CUDA core</strong> is much simpler than a CPU core. It is a calculator lane that takes instructions from a shared scheduler. Threads travel in groups of 32 called <strong>warps</strong>, all executing the same instruction on different data. One instruction decoder can then feed many calculators.</p>
<p>The SM is split into four partitions. Each has its own scheduler, a 64 KB <strong>register file</strong>, 32 CUDA cores, a tensor core and a special function unit for things like sines and square roots.</p>
<p>Memory is slow: a trip to it takes hundreds of cycles. A CPU tries to avoid the wait. A GPU <strong>expects it</strong>, keeping many warps ready and switching to another whenever one stalls. That is why the register file is so big. It holds the live state of every waiting thread.</p>
<p>Each core can do a multiply and an add in one step, which counts as two operations. So 16,384 × 2 × 2.52 GHz = <strong>82.6 trillion operations a second</strong>, exactly NVIDIA's figure.</p>`,
      facts: [
        { k: 'CUDA cores', v: '128 per SM', src: 'ada' },
        { k: 'Register file', v: '256 KB per SM', src: 'ada' },
        { k: 'L1 cache / shared memory', v: '128 KB per SM', src: 'ada' },
        { k: 'RT cores', v: '1 per SM', src: 'ada' },
        { k: 'Tensor cores', v: '4 per SM', src: 'ada' },
        { k: 'Texture units', v: '4 per SM', src: 'ada' },
        { k: 'Warp size', v: '32 threads', kind: 'std' },
      ],
      deeper: [
        { q: 'What does the ray tracing core do?', a: `<p>To find what a ray of light hits, you could test every triangle in the scene, but there may be millions. Instead the scene is wrapped in boxes within boxes, called a bounding volume hierarchy. Miss a box and you can skip everything in it, so millions of tests become a few dozen.</p><p>The RT core performs those box and triangle tests in fixed hardware while the CUDA cores do other work. Ada doubles the triangle test rate over the previous generation.</p>` },
        { q: 'What did Ada add to ray tracing?', a: `<p>Two units. The <strong>Opacity Micromap Engine</strong> handles leaves and fences: it marks tiny sub-triangles as solid, clear or unknown, so a shader only has to run for the unknown ones. The <strong>Displaced Micro-Mesh Engine</strong> stores fine surface detail as one base triangle plus small offsets, which NVIDIA says makes the hierarchy up to 20 times smaller.</p>` },
        { q: 'What does a tensor core do?', a: `<p>It multiplies small blocks of matrices in one go, which is most of what a neural network does. Rather than fetching two numbers and storing one result for each multiply, it reuses each number across a whole row or column, so far less data moves for each result. DLSS runs here.</p>` },
        { q: 'What happens when threads disagree?', a: `<p>If a program has an <em>if</em>, some of a warp's 32 threads may go one way and some the other. The hardware runs both paths in turn, with the inactive lanes switched off each time. The result is correct but slower. This is divergence, and avoiding it is a large part of writing fast GPU code.</p>` },
        { q: 'What does a texture unit do?', a: `<p>It fetches an image at a fractional position. It works out the address, reads the four nearest texels and blends them by distance, all in dedicated hardware. Doing the same on CUDA cores would cost many instructions for each pixel.</p>` },
      ],
    },
    logicLayer(chip),
    transistorLayer(chip),
    {
      id: 'frame', title: 'Follow one frame', diagram: null,
      lead: 'Now put it back together. Here is what each part does to draw a single image.',
      body: `
<ol>
<li>The game, running on the CPU, records a list of draw commands. They cross <strong>PCI Express</strong> into the card.</li>
<li>The power stages feel demand jump. Capacitors cover the first instant while the controller lengthens each phase's on-time.</li>
<li>The front end hands triangles to the <strong>GPCs</strong>. Warps of corner points run on the SMs.</li>
<li>Raster engines turn triangles into covered pixels. More warps start, now one thread per pixel.</li>
<li>Shaders ask for textures. Some are in <strong>L1</strong>, more in <strong>L2</strong>, and the rest come from <strong>GDDR6X</strong> while other warps fill the wait.</li>
<li>Rays leave for the <strong>RT cores</strong>, which walk the box hierarchy and return what they hit.</li>
<li><strong>Tensor cores</strong> clean up and upscale the image.</li>
<li><strong>ROPs</strong> write the final colours to memory. The display engine reads them and sends them down the cable.</li>
<li>Every joule used on the way becomes heat, boils a little water in the <strong>vapor chamber</strong>, and leaves with the air.</li>
</ol>
<p>At 120 frames a second, all of it has to finish within 8.3 milliseconds. In that time the card can carry out about 690 billion multiply and add operations.</p>`,
      facts: [
        { k: 'Time per frame at 120 fps', v: '8.3 ms', kind: 'calc' },
        { k: 'Peak operations in that time', v: 'About 690 billion', kind: 'calc' },
        { k: 'Peak data moved in that time', v: '8.4 GB', kind: 'calc' },
      ],
      deeper: [],
    },
  ],
  // Pin positions are in main.css, in this order
  hotspots: [
    { t: 'AD102 GPU', d: 'The processor. The dark mirror is the back of the silicon, the green square is its substrate and the silver frame keeps it flat.', to: 'package' },
    { t: 'GDDR6X memory', d: 'One of twelve 2 GB chips: four on each side, three above and one below. Each has 32 data wires to the GPU.', to: 'memory' },
    { t: 'GPU phase inductors', d: 'A coil inside a moulded magnetic block. Twelve on this side and eight on the other smooth the current for the GPU.', to: 'power' },
    { t: 'Power stages', d: 'One small black square per phase. Each holds the two switching transistors that chop 12 V into short pulses.', to: 'power' },
    { t: 'Memory phase inductors', d: 'Three stand apart from the main columns: here, top left and top right. Three matches the three memory phases NVIDIA describes, so that is our reading.', to: 'power' },
    { t: 'Unused positions', d: 'Bare solder pads where more inductors could go. This version of the card does not need them.', to: 'board' },
    { t: '16-pin power connector', d: 'Six 12 V pins, six ground pins and four small sense pins. It can carry up to 600 W; the card is rated for 450 W.', to: 'power' },
    { t: 'Input inductors', d: 'Two more coils right beside the connector. Their position suggests an input filter that keeps switching noise from travelling back up the cable.', to: 'power' },
    { t: 'Bulk capacitors', d: 'Metal cans marked 180 µF and 16 V. They steady the 12 V supply. Ten are here and three more sit nearer the connector.', to: 'power' },
    { t: 'DisplayPort outputs', d: 'Three identical sockets. The fourth one below them, with a different shape, is HDMI.', to: 'frame' },
    { t: 'PCI Express edge', d: 'Gold-plated contacts that slide into the motherboard. The fan of fine lines above carries sixteen lanes in each direction, plus up to 75 W of power.', to: 'frame' },
    { t: 'Cooler mounting holes', d: 'Four holes around the chip. Screws here press the cooler onto the bare silicon with even pressure.', to: 'cooler' },
    { t: 'The V cut', d: 'The board ends here so that the second fan can push air right through the fins, with nothing behind them.', to: 'cooler' },
  ],
};
