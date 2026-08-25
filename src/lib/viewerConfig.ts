export const DEFAULT_MODEL = '/living-room.glb';
export const DEFAULT_MODEL_NAME = 'living-room.glb';

export const ENVIRONMENTS = [
  { id: 'studio', label: 'Studio', color: '#dbeafe' },
  { id: 'city', label: 'City', color: '#bfdbfe' },
  { id: 'sunset', label: 'Sunset', color: '#fdba74' },
  { id: 'dawn', label: 'Dawn', color: '#fbcfe8' },
  { id: 'night', label: 'Night', color: '#818cf8' },
  { id: 'warehouse', label: 'Warehouse', color: '#d6d3d1' },
  { id: 'forest', label: 'Forest', color: '#86efac' },
  { id: 'lobby', label: 'Lobby', color: '#fde68a' },
] as const;

export type EnvironmentPreset = (typeof ENVIRONMENTS)[number]['id'];
