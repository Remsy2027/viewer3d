'use client';

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { LightingPreset } from '@/lib/lightingPresets';

interface LightingProps {
  preset: LightingPreset;
}

export default function Lighting({ preset }: LightingProps) {
  const ambientRef = useRef<THREE.AmbientLight>(null!);
  const directionalRef = useRef<THREE.DirectionalLight>(null!);
  const pointRefs = useRef<(THREE.PointLight | null)[]>([]);

  useFrame((_, delta) => {
    const speed = delta * 3;

    // Smooth ambient transition
    if (ambientRef.current) {
      ambientRef.current.intensity = THREE.MathUtils.lerp(
        ambientRef.current.intensity,
        preset.ambientIntensity,
        speed
      );
      ambientRef.current.color.lerp(new THREE.Color(preset.ambientColor), speed);
    }

    // Smooth directional transition
    if (directionalRef.current) {
      directionalRef.current.intensity = THREE.MathUtils.lerp(
        directionalRef.current.intensity,
        preset.directionalIntensity,
        speed
      );
      directionalRef.current.color.lerp(new THREE.Color(preset.directionalColor), speed);
      directionalRef.current.position.lerp(
        new THREE.Vector3(...preset.directionalPosition),
        speed
      );
    }
  });

  return (
    <>
      <ambientLight
        ref={ambientRef}
        intensity={preset.ambientIntensity}
        color={preset.ambientColor}
      />
      <directionalLight
        ref={directionalRef}
        intensity={preset.directionalIntensity}
        color={preset.directionalColor}
        position={preset.directionalPosition}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-far={50}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
      />
      {preset.pointLights.map((light, i) => (
        <pointLight
          key={`${preset.id}-point-${i}`}
          ref={(el) => {
            pointRefs.current[i] = el;
          }}
          color={light.color}
          intensity={light.intensity}
          position={light.position}
          distance={20}
          decay={2}
        />
      ))}
    </>
  );
}
