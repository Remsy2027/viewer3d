'use client';

import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { MaterialPreset } from '@/lib/materials';

interface ProductModelProps {
  materialPreset: MaterialPreset;
  color: string;
  shape: string;
  autoRotate: boolean;
}

export default function ProductModel({
  materialPreset,
  color,
  shape,
  autoRotate,
}: ProductModelProps) {
  const meshRef = useRef<THREE.Mesh>(null!);
  const materialRef = useRef<THREE.MeshPhysicalMaterial>(null!);

  const targetColor = useMemo(() => new THREE.Color(color), [color]);
  const currentColor = useRef(new THREE.Color(color));

  useFrame((_, delta) => {
    if (meshRef.current && autoRotate) {
      meshRef.current.rotation.y += delta * 0.4;
    }

    // Smooth color transition
    if (materialRef.current) {
      currentColor.current.lerp(targetColor, delta * 4);
      materialRef.current.color.copy(currentColor.current);

      if (materialPreset.emissiveIntensity > 0) {
        materialRef.current.emissive.copy(currentColor.current);
      }
    }
  });

  const geometry = useMemo(() => {
    switch (shape) {
      case 'torusKnot':
        return <torusKnotGeometry args={[1, 0.35, 256, 64]} />;
      case 'sphere':
        return <sphereGeometry args={[1.3, 128, 128]} />;
      case 'cube':
        return <boxGeometry args={[1.8, 1.8, 1.8, 8, 8, 8]} />;
      case 'torus':
        return <torusGeometry args={[1, 0.45, 128, 128]} />;
      case 'octahedron':
        return <octahedronGeometry args={[1.4, 2]} />;
      case 'icosahedron':
        return <icosahedronGeometry args={[1.4, 4]} />;
      default:
        return <torusKnotGeometry args={[1, 0.35, 256, 64]} />;
    }
  }, [shape]);

  return (
    <mesh ref={meshRef} castShadow receiveShadow>
      {geometry}
      <meshPhysicalMaterial
        ref={materialRef}
        color={color}
        metalness={materialPreset.metalness}
        roughness={materialPreset.roughness}
        clearcoat={materialPreset.clearcoat}
        clearcoatRoughness={materialPreset.clearcoatRoughness}
        transmission={materialPreset.transmission}
        thickness={materialPreset.thickness}
        ior={materialPreset.ior}
        wireframe={materialPreset.wireframe}
        emissive={materialPreset.emissiveIntensity > 0 ? color : '#000000'}
        emissiveIntensity={materialPreset.emissiveIntensity}
        envMapIntensity={materialPreset.envMapIntensity}
        transparent={materialPreset.opacity < 1 || materialPreset.transmission > 0}
        opacity={materialPreset.opacity}
        side={THREE.DoubleSide}
        toneMapped={true}
      />
    </mesh>
  );
}
