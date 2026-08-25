export interface MaterialPreset {
  id: string;
  name: string;
  icon: string;
  metalness: number;
  roughness: number;
  clearcoat: number;
  clearcoatRoughness: number;
  transmission: number;
  thickness: number;
  ior: number;
  wireframe: boolean;
  emissiveIntensity: number;
  envMapIntensity: number;
  opacity: number;
}

export const materialPresets: MaterialPreset[] = [
  {
    id: 'metallic',
    name: 'Metallic',
    icon: '⚙️',
    metalness: 1,
    roughness: 0.1,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    transmission: 0,
    thickness: 0,
    ior: 1.5,
    wireframe: false,
    emissiveIntensity: 0,
    envMapIntensity: 1.5,
    opacity: 1,
  },
  {
    id: 'glass',
    name: 'Glass',
    icon: '💎',
    metalness: 0,
    roughness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0,
    transmission: 0.95,
    thickness: 1.5,
    ior: 2.33,
    wireframe: false,
    emissiveIntensity: 0,
    envMapIntensity: 1,
    opacity: 1,
  },
  {
    id: 'matte',
    name: 'Matte',
    icon: '🎨',
    metalness: 0,
    roughness: 0.9,
    clearcoat: 0,
    clearcoatRoughness: 0.5,
    transmission: 0,
    thickness: 0,
    ior: 1.5,
    wireframe: false,
    emissiveIntensity: 0,
    envMapIntensity: 0.3,
    opacity: 1,
  },
  {
    id: 'wireframe',
    name: 'Wireframe',
    icon: '🔲',
    metalness: 0.5,
    roughness: 0.3,
    clearcoat: 0,
    clearcoatRoughness: 0,
    transmission: 0,
    thickness: 0,
    ior: 1.5,
    wireframe: true,
    emissiveIntensity: 0.8,
    envMapIntensity: 0.5,
    opacity: 1,
  },
  {
    id: 'holographic',
    name: 'Holographic',
    icon: '🌈',
    metalness: 0.8,
    roughness: 0.15,
    clearcoat: 1,
    clearcoatRoughness: 0.1,
    transmission: 0.3,
    thickness: 0.5,
    ior: 2.0,
    wireframe: false,
    emissiveIntensity: 0.4,
    envMapIntensity: 2,
    opacity: 0.9,
  },
];
