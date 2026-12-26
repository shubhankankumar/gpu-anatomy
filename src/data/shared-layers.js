// Layers that are the same physics on every chip. One definition, filled in per GPU.
export const logicLayer = (c) => ({
  id: 'logic', title: 'Gates and memory cells', diagram: 'gates',
  lead: `Zoom into any core and the machinery dissolves into two repeating patterns: switches that decide, and loops that remember.`,
  body: `
<p>A transistor is a switch opened and closed by voltage. Pair two opposite kinds, one that conducts when its input is high (NMOS) and one when its input is low (PMOS), and you get an <strong>inverter</strong>: whichever way the input goes, exactly one switch is on, so the output is tied firmly to power or to ground. Because the other switch is off, almost no current flows while nothing is changing. That trick, called CMOS, is the reason billions of switches can share one chip without melting it.</p>
<p>Four transistors make a <strong>NAND</strong> gate, and any logic at all can be built from NANDs. Add gates together and you get an adder; stack shifted adders and you get a multiplier; follow it with one more adder and you have the fused multiply-add unit that a CUDA core is built around.</p>
<p>Now connect two inverters in a ring. Each holds the other in place, so the pair remembers one bit for as long as it has power. Two more transistors act as doors to read and write it. That six-transistor loop is <strong>SRAM</strong>, and it is what registers and caches are made of.</p>`,
  facts: [
    { k: 'Transistors in a NAND gate', v: '4', kind: 'std' },
    { k: 'Transistors in a classic one-bit full adder', v: '28', kind: 'std' },
    { k: 'Transistors in an SRAM bit', v: '6', kind: 'std' },
    ...(c.l2MB ? [{ k: `Transistors just to store the active ${c.l2MB} MB of L2`, v: `at least ${(c.l2MB * 8 * 1024 ** 2 * 6 / 1e9).toFixed(1)} billion`, kind: 'calc' }] : []),
  ],
  deeper: [
    { q: 'How does a chip multiply two numbers?', a: `<p>The same way you do on paper. To multiply 1011 by 110, write 1011 once for each 1 in the second number, shifted into position, then add the rows. In binary each row is either a copy or zero, so an AND gate per bit makes the rows. The hard part is adding them quickly.</p><p>A naive adder waits for carries to ripple from right to left. Hardware multipliers use a tree of <em>carry-save</em> adders, which turn three rows into two without waiting for any carry, repeat until two rows remain, then do one fast final addition. A 32-bit float has a 24-bit significand, so the unit multiplies 24 by 24 bits, adds the exponents, lines up the third operand, adds, then rounds.</p>` },
    { q: 'Why are small number formats so much cheaper?', a: `<p>The rows-and-columns grid of a multiplier grows with the <em>square</em> of the number of bits. FP32 has a 24-bit significand (24 × 24 = 576 cells), FP16 has 11 bits (121 cells) and BF16 has 8 bits (64 cells). Halving the format shrinks the multiplier by roughly four or more, and halves the data that must be moved. That is why AI hardware keeps chasing smaller formats.</p>` },
    { q: 'What does the clock do?', a: `<p>Signals take time to pass through gates. The clock is a shared drumbeat: on each beat, small memory elements called flip-flops capture the results of the last step and launch the next. At ${c.ghz} GHz a beat lasts ${(1000 / c.ghz).toFixed(0)} picoseconds. Light in a vacuum covers about ${(299.792 / c.ghz).toFixed(0)} mm in that time, and signals in real on-chip wires are far slower, so work is cut into many short pipeline stages.</p>` },
  ],
});

export const transistorLayer = (c) => ({
  id: 'transistor', title: 'The transistor', scale: c.process === null ? undefined : '51 nm gate pitch', diagram: 'finfet',
  lead: `At the bottom is a fin of silicon with a gate wrapped around three sides. ${c.transistors ? `There are ${c.transistors} billion of them here.` : 'Every part of this chip is built from them.'}`,
  body: `
<p>Pure silicon barely conducts. Add a trace of other atoms and it gains mobile charge: phosphorus or arsenic brings spare electrons, boron leaves gaps that act as positive charge. A transistor has two such regions, the <strong>source</strong> and the <strong>drain</strong>, separated by a channel that normally blocks current.</p>
<p>Above the channel sits the <strong>gate</strong>, separated by an insulator only nanometres thick. Put a voltage on the gate and its electric field pulls charge into the channel, joining source to drain. Remove it and the path disappears. No current needs to flow through the gate itself; the field does the work.</p>
<p>When transistors were flat, shrinking them let current sneak underneath the gate. The fix was to stand the channel up as a <strong>fin</strong> and drape the gate over three sides, giving it a much better grip. That is a FinFET${c.process === null ? ', the type drawn here' : ', and this chip is made of them'}.</p>
${c.process === null ? `<p>${c.processNote}</p>` : `<p>The name <strong>${c.process ?? 'TSMC 4N'}</strong> is a brand, not a measurement: it is NVIDIA's customised process in TSMC's 5 nm family. The nearest published dimensions are for N5, listed here. NVIDIA has not published ${(c.process ?? 'TSMC 4N').replace('TSMC ', '')}'s own.</p>`}`,
  facts: [
    ...(c.transistors ? [{ k: c.dies ? `Transistors on ${c.dies} dies` : 'Transistors on the full die', v: `${c.transistors} billion`, src: c.arch }] : []),
    ...(c.area ? [{ k: 'Die area', v: `${c.area} mm²`, src: c.arch }, { k: 'Average density', v: `${(c.transistors * 1000 / c.area).toFixed(0)} million per mm²`, kind: 'calc' }] : []),
    ...(c.process === null ? [] : [    { k: 'N5 contacted gate pitch', v: '51 nm', src: 'n5' },
    { k: 'N5 fin pitch', v: '28 nm', src: 'n5' },
    { k: 'N5 minimum metal pitch', v: '28 nm', src: 'n5' }]),
    ...(c.older ? [] : [{ k: 'EUV light wavelength', v: '13.5 nm', kind: 'std' }]),
  ],
  deeper: [
    { q: 'Where does the heat come from?', a: `<p>Every wire and gate is a tiny capacitor. Switching it on fills it with charge; switching it off dumps that charge to ground. The energy is lost as heat, following <strong>P = α C V² f</strong>: activity, times capacitance, times voltage squared, times frequency.</p><p>The voltage term is squared, so it matters most. Dropping from 1.0 V to 0.9 V at the same clock cuts switching power by 19%. This is why chips lower their voltage whenever they can, and why the last few percent of clock speed is so expensive: it needs extra voltage as well as extra frequency.</p>` },
    { q: 'How do you draw something this small?', a: `<p>With light, one layer at a time. A wafer is coated with a light-sensitive film, a pattern is projected onto it, and the exposed areas are etched, filled or implanted. That is repeated for dozens of layers. The finest layers ${c.older ? 'of newer chips ' : ''}use extreme ultraviolet light, made by hitting droplets of molten tin with a laser until they become plasma. Air and glass absorb that light, so the machine works in vacuum and focuses with mirrors.</p>` },
    { q: 'What sits above the transistors?', a: `<p>Wiring, and lots of it. More than ten layers of metal are stacked above the silicon: the thinnest at the bottom join neighbouring gates, thicker ones higher up carry signals across the chip, and the thickest at the top spread out power. Small vertical plugs called vias join the layers. Moving data along these wires often costs more energy than the arithmetic at the end of them.</p>` },
    { q: 'What if a transistor is faulty?', a: `<p>A stray particle can ruin one. Rather than throw the whole chip away, designers include spare units and switch off any that fail. ${c.area ? 'The die layer above shows how many were given up on this GPU.' : ''}</p>` },
  ],
});
