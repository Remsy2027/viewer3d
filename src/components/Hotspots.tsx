'use client';

import { useRef, useState } from 'react';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface Hotspot {
  id: string;
  position: [number, number, number];
  title: string;
  description: string;
  badge?: string;
}

interface HotspotsProps {
  shape: string;
}

const hotspotConfigs: Record<string, Hotspot[]> = {
  torusKnot: [
    {
      id: 'geometry',
      position: [1.2, 0.8, 0.5],
      title: 'Parametric Geometry',
      description: 'Mathematically defined torus knot with 256 tubular segments for ultra-smooth curves.',
      badge: 'Procedural',
    },
    {
      id: 'material',
      position: [-0.8, -0.3, 1],
      title: 'Physical Material',
      description: 'PBR material with real-time metalness, roughness, and clearcoat properties.',
      badge: 'PBR',
    },
    {
      id: 'realtime',
      position: [0.3, -1, -0.8],
      title: 'Real-time Rendering',
      description: 'GPU-accelerated rendering at 60fps with dynamic lighting and post-processing.',
      badge: '60 FPS',
    },
  ],
  sphere: [
    {
      id: 'surface',
      position: [0.9, 0.9, 0.4],
      title: 'High-res Surface',
      description: '128×128 segments for perfectly smooth sphere rendering at any zoom level.',
      badge: '16K Polys',
    },
    {
      id: 'reflection',
      position: [-0.5, 0, 1.2],
      title: 'Environment Mapping',
      description: 'HDR environment reflections for photorealistic material appearance.',
      badge: 'HDR',
    },
  ],
  cube: [
    {
      id: 'edges',
      position: [0.9, 0.9, 0.9],
      title: 'Sharp Edges',
      description: 'Clean geometric edges with optional subdivided smoothing.',
      badge: 'Geometry',
    },
    {
      id: 'shadow',
      position: [-0.9, -0.9, 0.9],
      title: 'Contact Shadows',
      description: 'Soft ground shadows for realistic scene grounding.',
      badge: 'Shadow',
    },
  ],
  torus: [
    {
      id: 'ring',
      position: [1, 0.3, 0.3],
      title: 'Ring Geometry',
      description: 'Smooth torus with 128 radial and tubular segments.',
      badge: 'Smooth',
    },
  ],
  octahedron: [
    {
      id: 'facets',
      position: [0.8, 0.8, 0.3],
      title: 'Faceted Surface',
      description: 'Subdivided octahedron with crystalline aesthetics.',
      badge: 'Crystal',
    },
  ],
  icosahedron: [
    {
      id: 'geo',
      position: [0.9, 0.6, 0.6],
      title: 'Geodesic Form',
      description: 'Subdivision level 4 icosahedron approaching a perfect sphere.',
      badge: 'Geodesic',
    },
  ],
};

function HotspotPoint({ hotspot }: { hotspot: Hotspot }) {
  const [hovered, setHovered] = useState(false);
  const ref = useRef<THREE.Group>(null!);

  useFrame((state) => {
    if (ref.current) {
      ref.current.position.y =
        hotspot.position[1] + Math.sin(state.clock.elapsedTime * 2 + hotspot.position[0]) * 0.05;
    }
  });

  return (
    <group ref={ref} position={hotspot.position}>
      <Html
        center
        distanceFactor={8}
        style={{ pointerEvents: 'auto' }}
        zIndexRange={[50, 0]}
      >
        <div
          className="hotspot-marker"
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
        />
        {hovered && (
          <div
            className="tooltip-overlay"
            style={{
              position: 'absolute',
              top: '-10px',
              left: '24px',
              opacity: hovered ? 1 : 0,
            }}
          >
            <div className="tooltip-card">
              <div className="tooltip-title">{hotspot.title}</div>
              <div className="tooltip-description">{hotspot.description}</div>
              {hotspot.badge && (
                <div className="tooltip-badge">{hotspot.badge}</div>
              )}
            </div>
          </div>
        )}
      </Html>
    </group>
  );
}

export default function Hotspots({ shape }: HotspotsProps) {
  const hotspots = hotspotConfigs[shape] || hotspotConfigs.torusKnot;

  return (
    <group>
      {hotspots.map((hotspot) => (
        <HotspotPoint key={hotspot.id} hotspot={hotspot} />
      ))}
    </group>
  );
}
