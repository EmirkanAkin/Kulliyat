export const colors = {
  background: '#0B0A08',
  panel: '#14110D',
  raised: '#1F1A13',
  border: '#322B20',
  text: '#E6DAB9',
  muted: '#A89B7C',
  gold: '#D4AF37',
  onGold: '#0B0A08',
  slain: '#9CC08A',
  slainPanel: '#1D2719',
  death: '#E58080',
  deathPanel: '#2E1A1A',
};

/** "Ateşi harlat": metinler ve çizgiler açılır, zemin aydınlanır. */
export const kindled: typeof colors = {
  ...colors,
  background: '#1B1712',
  panel: '#26201A',
  raised: '#332B21',
  border: '#5A4D38',
  text: '#FFF6DC',
  muted: '#D6C8A6',
  gold: '#F0CB55',
  slain: '#BCE3A8',
  slainPanel: '#2B3A25',
  death: '#FFA3A3',
  deathPanel: '#472727',
};

export type Colors = typeof colors;
export const SERIF = 'serif';
/** Parmakla rahat basılan en küçük ölçü. */
export const TOUCH = 48;
