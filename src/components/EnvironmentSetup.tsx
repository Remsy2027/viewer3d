'use client';

import { Environment as DreiEnvironment, ContactShadows, Stars } from '@react-three/drei';

interface EnvironmentSetupProps {
  lightingId: string;
}

export default function EnvironmentSetup({ lightingId }: EnvironmentSetupProps) {
  const envPreset = getEnvPreset(lightingId);

  return (
    <>
      <DreiEnvironment preset={envPreset} background={false} />
      <ContactShadows
        position={[0, -1.8, 0]}
        opacity={0.5}
        scale={12}
        blur={2.5}
        far={4}
        color="#000000"
      />
      {lightingId === 'neon' && (
        <Stars
          radius={80}
          depth={50}
          count={3000}
          factor={4}
          saturation={0.5}
          fade
          speed={1}
        />
      )}
      {/* Subtle floor reflection plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.79, 0]} receiveShadow>
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial
          color="#080810"
          metalness={0.8}
          roughness={0.4}
          transparent
          opacity={0.6}
        />
      </mesh>
    </>
  );
}

function getEnvPreset(lightingId: string): 'studio' | 'sunset' | 'night' | 'warehouse' | 'city' {
  switch (lightingId) {
    case 'studio': return 'studio';
    case 'sunset': return 'sunset';
    case 'neon': return 'night';
    case 'warehouse': return 'warehouse';
    default: return 'studio';
  }
}
