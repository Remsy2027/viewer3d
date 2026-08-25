export interface ColorOption {
  id: string;
  name: string;
  hex: string;
}

export const colorPalettes: ColorOption[] = [
  { id: 'arctic', name: 'Arctic Blue', hex: '#4fc3f7' },
  { id: 'coral', name: 'Coral Flame', hex: '#ff6b6b' },
  { id: 'emerald', name: 'Emerald', hex: '#26de81' },
  { id: 'violet', name: 'Ultraviolet', hex: '#a55eea' },
  { id: 'gold', name: 'Gold Rush', hex: '#f7b731' },
  { id: 'rose', name: 'Rose Quartz', hex: '#fd79a8' },
  { id: 'cyan', name: 'Electric Cyan', hex: '#00d2d3' },
  { id: 'white', name: 'Pearl White', hex: '#f5f6fa' },
];
