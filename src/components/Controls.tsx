'use client';

import { OrbitControls as DreiOrbitControls } from '@react-three/drei';

interface ControlsProps {
  autoRotate: boolean;
}

export default function Controls({ autoRotate }: ControlsProps) {
  return (
    <DreiOrbitControls
      makeDefault
      autoRotate={autoRotate}
      autoRotateSpeed={1.5}
      enablePan={true}
      enableZoom={true}
      enableDamping={true}
      dampingFactor={0.05}
      minDistance={2}
      maxDistance={10}
      minPolarAngle={Math.PI / 6}
      maxPolarAngle={Math.PI / 1.5}
      target={[0, 0, 0]}
    />
  );
}
