'use client';

import { useEffect, useLayoutEffect, useMemo } from 'react';
import { useAnimations, useGLTF } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { MAX_TEXTURE_ANISOTROPY } from '@/lib/renderingConfig';

export interface ModelBounds {
  center: [number, number, number];
  radius: number;
}

interface ModelViewerProps {
  url: string;
  wireframe: boolean;
  onBoundsChange: (bounds: ModelBounds) => void;
}

interface PreparedModel {
  object: THREE.Group;
  materials: Set<THREE.Material>;
  textures: Set<THREE.Texture>;
  bounds: ModelBounds;
}

const LIGHT_TRANSMITTING_MATERIAL_NAME = /glass|window|pane/i;

function getTransmission(material: THREE.Material): number {
  return 'transmission' in material && typeof material.transmission === 'number'
    ? material.transmission
    : 0;
}

function isGlassMaterial(material: THREE.Material): boolean {
  return (
    getTransmission(material) > 0.04 ||
    LIGHT_TRANSMITTING_MATERIAL_NAME.test(material.name)
  );
}

function isLightTransmittingMaterial(material: THREE.Material) {
  return (
    isGlassMaterial(material) ||
    (material.transparent && material.opacity < 0.95)
  );
}

function prepareModel(source: THREE.Group): PreparedModel {
  const object = clone(source) as THREE.Group;
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  const prepareMaterial = (material: THREE.Material) => {
    const copy = material.clone();

    if (isLightTransmittingMaterial(copy)) {
      copy.depthWrite = false;
    }

    if (isGlassMaterial(copy) && copy instanceof THREE.MeshStandardMaterial) {
      const luminance =
        copy.color.r * 0.2126 + copy.color.g * 0.7152 + copy.color.b * 0.0722;

      copy.color.lerp(new THREE.Color(luminance, luminance, luminance), 0.85);
      copy.metalness = 0;
      copy.metalnessMap = null;
      copy.roughness = Math.max(copy.roughness, 0.08);
      copy.roughnessMap = null;
      copy.envMapIntensity = Math.min(copy.envMapIntensity, 0.6);
      copy.forceSinglePass = true;
      copy.premultipliedAlpha = false;

      if (copy instanceof THREE.MeshPhysicalMaterial) {
        copy.attenuationColor.set(0xffffff);
        copy.attenuationDistance = Infinity;
      }
    }

    materials.add(copy);

    Object.values(copy).forEach((value) => {
      if (value instanceof THREE.Texture) textures.add(value);
    });

    return copy;
  };

  object.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;

    if (!node.geometry.getAttribute('normal')) {
      node.geometry.computeVertexNormals();
    }

    if (Array.isArray(node.material)) {
      node.material = node.material.map(prepareMaterial);
    } else if (node.material) {
      node.material = prepareMaterial(node.material);
    }

    const nodeMaterials = Array.isArray(node.material)
      ? node.material
      : [node.material];
    const transmitsLight = nodeMaterials.some(isLightTransmittingMaterial);

    node.castShadow = !transmitsLight;
    node.receiveShadow = !transmitsLight;
  });

  object.updateWorldMatrix(true, true);

  const box = new THREE.Box3().setFromObject(object);
  const center = new THREE.Vector3();
  const sphere = new THREE.Sphere();

  if (box.isEmpty()) {
    center.set(0, 0, 0);
    sphere.radius = 1;
  } else {
    box.getCenter(center);
    box.getBoundingSphere(sphere);
  }

  return {
    object,
    materials,
    textures,
    bounds: {
      center: [center.x, center.y, center.z],
      radius: Math.max(sphere.radius, 0.5),
    },
  };
}

export default function ModelViewer({
  url,
  wireframe,
  onBoundsChange,
}: ModelViewerProps) {
  const { scene, animations } = useGLTF(url, '/draco/');
  const renderer = useThree((state) => state.gl);
  const prepared = useMemo(() => prepareModel(scene), [scene]);
  const { actions, mixer } = useAnimations(animations, prepared.object);

  useLayoutEffect(() => {
    onBoundsChange(prepared.bounds);
  }, [onBoundsChange, prepared]);

  useEffect(() => {
    const adaptiveRenderer = renderer as typeof renderer & {
      getMaxAnisotropy?: () => number;
    };
    const anisotropy = Math.min(
      adaptiveRenderer.getMaxAnisotropy?.() ??
        renderer.capabilities.getMaxAnisotropy(),
      MAX_TEXTURE_ANISOTROPY,
    );

    prepared.textures.forEach((texture) => {
      if (texture.anisotropy >= anisotropy) return;
      texture.anisotropy = anisotropy;
      texture.needsUpdate = true;
    });
  }, [prepared, renderer]);

  useEffect(() => {
    prepared.materials.forEach((material) => {
      if ('wireframe' in material) {
        (material as THREE.MeshStandardMaterial).wireframe = wireframe;
        material.needsUpdate = true;
      }
    });
  }, [prepared, wireframe]);

  useEffect(() => {
    const firstAction = Object.values(actions).find(Boolean);
    firstAction?.reset().fadeIn(0.2).play();

    return () => {
      firstAction?.fadeOut(0.1);
      mixer.stopAllAction();
    };
  }, [actions, mixer]);

  useEffect(() => {
    const materials = prepared.materials;
    return () => materials.forEach((material) => material.dispose());
  }, [prepared]);

  return <primitive object={prepared.object} dispose={null} />;
}

useGLTF.preload('/living-room.glb', '/draco/');
