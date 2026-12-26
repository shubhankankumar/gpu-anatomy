// Photos for generated pages, by slug. modelCover: use the 3D model as the catalog picture, because no photo shows this product alone. Every image has its author and licence in photos.json.
const partner = 'NVIDIA made no card of its own here, so the photos show one partner’s design. The 3D model is a typical layout, not this exact card.';
const typical = 'The 3D model below is built from published figures and is not a scan of the card in the photos.';
export const galleries = {
  'rtx-5080': { note: typical, photos: [
    ['5080-front', 'Front', 'The RTX 5080 Founders Edition. Both fans blow straight through the card.'], ['5080-parts', 'Every part', 'Taken apart: frame, clamp, PCI Express board, covers, cooler and main board.'],
    ['5080-board', 'Main board', 'The main board is almost square. The PCI Express connector and display sockets are on separate boards.'], ['5080-open', 'Opened', 'The back of the board, with the clamp around the GPU removed.'],
    ['5080-chamber', 'Cooler', 'The copper area is where the chip touches the cooler. It is coated for liquid metal.'], ['5080-board-hand', 'In hand', 'White thermal pads still cover the memory and power parts.'],
    ['5080-power', 'Power socket', 'The power socket is angled so the cable lies flat.'], ['5080-edge', 'Top edge', 'Curved fins and the lettering along the top edge.'], ['5080-bracket', 'Bracket end', 'The bracket end with its four screws. The display sockets run along the middle.'], ['5080-rear', 'Beside a 3080', 'With an RTX 3080 in front for comparison.'] ] },
  'rtx-5070-ti': { note: partner, modelCover: true, photos: [['5070ti-front', 'PNY card', 'A PNY RTX 5070 Ti in a display case at Computex 2025.']] },
  'rtx-4080-super': { note: typical, modelCover: true, photos: [
    ['4080-trio', 'Founders Edition', 'The black card in the middle is the RTX 4080 SUPER, between the RTX 4090 and the RTX 4080.'], ['4080-edge', 'Top edge', 'The RTX 4080 SUPER is the black card in the middle.'],
    ['4080-boards', 'Board', 'The RTX 4080 SUPER board is on the left, with the RTX 4080 on the right. The V-shaped cut makes room for the second fan.'], ['4080-chips', 'Chip', 'The complete AD103 chip of the RTX 4080 SUPER is on the left, marked as a press sample.'] ] },
  'rtx-4080': { note: typical, modelCover: true, photos: [
    ['4080-trio', 'Founders Edition', 'The RTX 4080 is on the right, beside the black RTX 4080 SUPER and the RTX 4090.'], ['4080-boards', 'Board', 'The RTX 4080 board is on the right, with the RTX 4080 SUPER on the left.'], ['4080-chips', 'Chip', 'The AD103 chip of the RTX 4080 is on the right.'] ] },
  'rtx-4070-ti-super': { note: partner, photos: [
    ['4070tis-front', 'Front', 'An ASUS TUF Gaming RTX 4070 Ti SUPER.'], ['4070tis-bracket', 'Bracket end', 'The ASUS card is on the right, beside a Founders Edition card.'], ['4070tis-cooler', 'Opened', 'The heatsink, with its cold plate facing up, above the bare board.'],
    ['4070tis-chip', 'Chip', 'The AD103 chip with its eight memory chips. The green marking was added by the photographer.'], ['4070tis-boards', 'Compared', 'Boards of the RTX 4070 SUPER, left, and the RTX 4070 Ti SUPER, right, both from ASUS.'], ['4070tis-rog', 'Another design', 'The ASUS ROG Strix version, with a different cooler.'] ] },
  'dgx-spark': { note: 'Photographed at CES 2025, when NVIDIA called it Project DIGITS. The 3D model shows a typical board, not a scan of this one.', photos: [
    ['spark-front', 'Front', 'The DGX Spark, shown under its first name, Project DIGITS. The metal foam on the front lets air in.'], ['spark-rear', 'Rear', 'The rear has USB-C, wired Ethernet, HDMI and two fast network ports.'] ] },
  'rtx-4070-super': { note: typical, photos: [
    ['4070s-front', 'Front', 'The RTX 4070 SUPER Founders Edition.'], ['4070s-angle', 'Angle', 'One fan is on this side and the other is on the reverse.'], ['4070s-open', 'Opened', 'The backplate is off. The board ends where the fan begins.'],
    ['4070s-board', 'Board', 'The curved cut on the right makes room for the fan.'], ['4070-boards', 'Compared', 'Boards of the RTX 4070 and the RTX 4070 SUPER side by side.'], ['4070-chips', 'Three chips', 'Three products from one AD104 design: 4070, 4070 SUPER and 4070 Ti.'], ['4070-pair', 'With the 4070', 'The grey card is the RTX 4070 and the black one is the SUPER.'] ] },
  'rtx-4070': { note: typical, photos: [['4070-pair', 'Founders Edition', 'The RTX 4070 in grey, beside the black RTX 4070 SUPER.'], ['4070-boards', 'Board', 'The RTX 4070 board is on the left, with the SUPER on the right.'], ['4070-chips', 'Chip', 'The RTX 4070 chip is on the left.'], ['4070-gigabyte', 'Partner card', 'A Gigabyte RTX 4070 Aero, a larger partner design with three fans.']] },
  'rtx-4070-ti': { note: partner, modelCover: true, photos: [['4070ti-pair', 'Partner card', 'The ASUS ROG Strix RTX 4070 Ti is on the left. The RTX 4070 Ti SUPER version beside it uses the same cooler.'], ['4070-chips', 'Chip', 'The RTX 4070 Ti chip is on the right, beside two other versions of AD104.']] },
  'rtx-4060-ti': { note: typical, photos: [['4060ti-trio', 'Founders Edition', 'Three Founders Edition cards, with the RTX 4060 Ti on the left.']] },
  'rtx-4060': { note: partner, photos: [['4060-front', 'Front', 'An ASUS Dual RTX 4060.'], ['4060-angle', 'Bracket end', 'Three DisplayPort sockets and one HDMI.'], ['4060-back', 'Back', 'The opening on the right lets air through where the board has already ended.'], ['4060-board', 'Board', 'The bare board, with the GPU to the right of centre.'], ['4060-chip', 'Chip', 'The AD107 chip. Metal brackets support the corners of the package.']] },
  'rtx-3090': { note: typical, photos: [
    ['3090-front', 'Front', 'The RTX 3090 Founders Edition. One fan is on this side and the other is on the reverse.'], ['3090-side', 'Three slots', 'Standing on its end. The card is three slots thick, and most of that is heatsink.'],
    ['3090-chip', 'Chip', 'The GA102 chip, marked GA102-300-A1, with memory chips around it.'], ['3090-size', 'Beside a 4090', 'A Gigabyte RTX 3090 above an ASUS RTX 4090. Both are partner designs.'] ] },
  'rtx-3070': { note: 'The photo shows an MSI card, a larger design than NVIDIA’s own. The 3D model is a typical layout, not this exact card.', photos: [['3070-msi', 'Partner card', 'An MSI RTX 3070 Ventus 3X with three fans.']] },
};
