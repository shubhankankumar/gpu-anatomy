// Full chips. sms = SMs on the complete die, gpc = clusters × TPC pairs drawn on the die map (void: positions that do not exist).
export const chips = {
  AD102: { arch: 'ada', area: 608.5, transistors: 76.3, sms: 144, l2: 96, bus: 384, gpc: [12, 6], src: 'ada' },
  AD103: { arch: 'ada', area: 378.6, transistors: 45.9, sms: 80, l2: 64, bus: 256, gpc: [7, 6], void: 2, src: 'ada' },
  AD104: { arch: 'ada', area: 294.5, transistors: 35.8, sms: 60, l2: 48, bus: 192, gpc: [5, 6], src: 'ada' },
  AD106: { arch: 'ada', area: 187.8, transistors: 22.9, sms: 36, l2: 32, bus: 128, gpc: [3, 6], src: 'wiki' },
  AD107: { arch: 'ada', area: 158.7, transistors: 18.9, sms: 24, l2: 32, bus: 128, gpc: [2, 6], src: 'wiki' },
  GB202: { arch: 'blackwell', area: 750, transistors: 92.2, sms: 192, l2: 128, bus: 512, gpc: [12, 8], src: 'bw' },
  GB203: { arch: 'blackwell', area: 378, transistors: 45.6, sms: 84, l2: 64, bus: 256, gpc: [7, 6], src: 'bw' },
  GB205: { arch: 'blackwell', area: 263, transistors: 31, sms: 50, l2: 48, bus: 192, gpc: [5, 5], src: 'bw' },
  GB206: { arch: 'blackwell', area: 181, transistors: 21.9, sms: 36, l2: 32, bus: 128, gpc: [3, 6], src: 'wiki' },
  GB207: { arch: 'blackwell', area: 149, transistors: 16.9, sms: 20, l2: 32, bus: 128, gpc: [2, 5], src: 'wiki' },
};
export const archs = {
  ada: { name: 'Ada Lovelace', process: 'TSMC 4N (NVIDIA custom)', rt: '3rd generation', tensor: '4th generation', pcie: 'Gen 4', src: 'ada' },
  blackwell: { name: 'Blackwell', process: 'TSMC 4N (NVIDIA custom)', rt: '4th generation', tensor: '5th generation', pcie: 'Gen 5', src: 'bw' },
};
