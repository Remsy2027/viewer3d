export interface LightingPreset {
  id: string;
  name: string;
  icon: string;
  ambientIntensity: number;
  ambientColor: string;
  directionalIntensity: number;
  directionalColor: string;
  directionalPosition: [number, number, number];
  pointLights: {
    color: string;
    intensity: number;
    position: [number, number, number];
  }[];
  backgroundColor: string;
  fogColor?: string;
}

export const lightingPresets: LightingPreset[] = [
  {
    id: 'studio',
    name: 'Studio',
    icon: '💡',
    ambientIntensity: 0.4,
    ambientColor: '#ffffff',
    directionalIntensity: 1.5,
    directionalColor: '#ffffff',
    directionalPosition: [5, 8, 5],
    pointLights: [
      { color: '#e0e0ff', intensity: 0.8, position: [-5, 3, -3] },
      { color: '#ffe0e0', intensity: 0.5, position: [3, -2, 4] },
    ],
    backgroundColor: '#0a0a0f',
  },
  {
    id: 'sunset',
    name: 'Sunset',
    icon: '🌅',
    ambientIntensity: 0.3,
    ambientColor: '#ff8866',
    directionalIntensity: 2,
    directionalColor: '#ff6633',
    directionalPosition: [-3, 4, 5],
    pointLights: [
      { color: '#ff4400', intensity: 1, position: [5, 2, -3] },
      { color: '#ff8844', intensity: 0.6, position: [-4, -1, 3] },
    ],
    backgroundColor: '#1a0a05',
  },
  {
    id: 'neon',
    name: 'Neon',
    icon: '🌃',
    ambientIntensity: 0.15,
    ambientColor: '#220033',
    directionalIntensity: 0.5,
    directionalColor: '#8844ff',
    directionalPosition: [0, 5, 3],
    pointLights: [
      { color: '#ff00ff', intensity: 1.5, position: [-4, 2, -2] },
      { color: '#00ffff', intensity: 1.5, position: [4, -1, 3] },
      { color: '#ff4488', intensity: 0.8, position: [0, 4, -4] },
    ],
    backgroundColor: '#05000a',
  },
  {
    id: 'warehouse',
    name: 'Warehouse',
    icon: '🏭',
    ambientIntensity: 0.6,
    ambientColor: '#ffeedd',
    directionalIntensity: 1,
    directionalColor: '#ffddbb',
    directionalPosition: [0, 10, 0],
    pointLights: [
      { color: '#ffcc88', intensity: 0.4, position: [-6, 5, -4] },
      { color: '#ffcc88', intensity: 0.4, position: [6, 5, 4] },
    ],
    backgroundColor: '#0f0d0a',
  },
];
