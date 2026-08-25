'use client';

import {
  Component,
  type ReactNode,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  Bounds,
  Environment,
  OrbitControls,
  Preload,
  useBounds,
} from '@react-three/drei';
import * as THREE from 'three';
import { WebGPURenderer } from 'three/webgpu';
import type {
  LightingSettings,
  PostProcessingSettings,
} from '@/lib/sceneSettings';
import { VIEWER_ENVIRONMENT } from '@/lib/renderingConfig';
import ModelViewer, { type ModelBounds } from './ModelViewer';
import PostProcessing from './PostProcessing';

interface SceneProps {
  modelUrl: string;
  modelVersion: number;
  renderRevision: number;
  lightingSettings: LightingSettings;
  postProcessingSettings: PostProcessingSettings;
  wireframe: boolean;
  autoRotate: boolean;
  resetVersion: number;
  onModelReady: (url: string) => void;
  onModelError: (url: string) => void;
  onEnvironmentError: () => void;
  onInteractionStart: () => void;
  onContextLost: () => void;
  onContextRestored: () => void;
  onRenderSettled: (revision: number) => void;
}

interface AssetBoundaryProps {
  children: ReactNode;
  onError: (error: unknown) => void;
}

interface AssetBoundaryState {
  failed: boolean;
}

const DEFAULT_MODEL_BOUNDS: ModelBounds = {
  center: [0, 0, 0],
  radius: 5,
};

const SHOWROOM_SUN_SHADOW_SIZE = 3072;

type RendererFactoryProps = Omit<
  THREE.WebGLRendererParameters,
  'canvas'
> & {
  canvas: HTMLCanvasElement | EventTarget;
};

async function createRenderer({ canvas }: RendererFactoryProps) {
  const renderer = new WebGPURenderer({
    canvas: canvas as HTMLCanvasElement,
    antialias: true,
    alpha: false,
    // Keep the TSL pipeline, but use the mature WebGL2 backend so browser
    // WebGPU drivers and extensions cannot leave an otherwise valid scene black.
    forceWebGL: true,
    powerPreference: 'high-performance',
  });

  await renderer.init();
  return renderer;
}

class AssetBoundary extends Component<AssetBoundaryProps, AssetBoundaryState> {
  state: AssetBoundaryState = { failed: false };

  static getDerivedStateFromError(): AssetBoundaryState {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    this.props.onError(error);
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function CameraFitter({
  modelUrl,
  resetVersion,
  onReady,
}: {
  modelUrl: string;
  resetVersion: number;
  onReady: (url: string) => void;
}) {
  const bounds = useBounds();

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      bounds.refresh().clip().fit();
      onReady(modelUrl);
    });

    return () => window.cancelAnimationFrame(frame);
  }, [bounds, modelUrl, onReady, resetVersion]);

  return null;
}

function ContextMonitor({
  onLost,
  onRestored,
}: {
  onLost: () => void;
  onRestored: () => void;
}) {
  const renderer = useThree((state) => state.gl);

  useEffect(() => {
    const canvas = renderer.domElement;
    const handleLost = () => onLost();
    const handleRestored = () => onRestored();

    canvas.addEventListener('webglcontextlost', handleLost);
    canvas.addEventListener('webglcontextrestored', handleRestored);

    return () => {
      canvas.removeEventListener('webglcontextlost', handleLost);
      canvas.removeEventListener('webglcontextrestored', handleRestored);
    };
  }, [onLost, onRestored, renderer]);

  return null;
}

function LightingRig({
  bounds,
  settings,
  onSunLightChange,
}: {
  bounds: ModelBounds;
  settings: LightingSettings;
  onSunLightChange: (light: THREE.DirectionalLight | null) => void;
}) {
  const sunLight = useRef<THREE.DirectionalLight>(null);
  const fillLight = useRef<THREE.DirectionalLight>(null);
  const rimLight = useRef<THREE.DirectionalLight>(null);
  const target = useMemo(() => new THREE.Object3D(), []);
  const radius = Math.max(bounds.radius, 0.5);
  const [centerX, centerY, centerZ] = bounds.center;
  const shadowExtent = radius * 1.15;
  const sunDistance = Math.max(radius * 2.25, 4);
  const isNight = settings.mode === 'night';
  const sunDirection = useMemo(() => {
    const azimuth = THREE.MathUtils.degToRad(settings.sunAzimuth);
    const elevation = THREE.MathUtils.degToRad(settings.sunElevation);
    const horizontal = Math.cos(elevation);

    return new THREE.Vector3(
      Math.cos(azimuth) * horizontal,
      Math.sin(elevation),
      Math.sin(azimuth) * horizontal,
    ).normalize();
  }, [settings.sunAzimuth, settings.sunElevation]);
  const sunPosition: [number, number, number] = [
    centerX + sunDirection.x * sunDistance,
    centerY + sunDirection.y * sunDistance,
    centerZ + sunDirection.z * sunDistance,
  ];
  const handleSunRef = useCallback(
    (light: THREE.DirectionalLight | null) => {
      sunLight.current = light;
      onSunLightChange(light);
    },
    [onSunLightChange],
  );

  useLayoutEffect(() => {
    target.position.set(centerX, centerY, centerZ);
    target.updateMatrixWorld();

    [sunLight.current, fillLight.current, rimLight.current].forEach((light) => {
      if (light) light.target = target;
    });

    if (sunLight.current) {
      sunLight.current.shadow.camera.updateProjectionMatrix();
      sunLight.current.shadow.needsUpdate = true;
    }
  }, [
    centerX,
    centerY,
    centerZ,
    radius,
    settings.sunAzimuth,
    settings.sunElevation,
    settings.sunEnabled,
    target,
  ]);

  return (
    <>
      <ambientLight
        intensity={isNight ? 0.055 : 0.1}
        color={isNight ? '#b8c6dc' : '#fff7ea'}
      />
      <hemisphereLight
        args={[
          isNight ? '#aebed8' : '#eef7ff',
          isNight ? '#0b1019' : '#b8a58d',
          isNight ? 0.13 : 0.28,
        ]}
      />

      <directionalLight
        ref={handleSunRef}
        name="SunLight"
        userData={{ is_light: true }}
        position={sunPosition}
        intensity={
          settings.sunEnabled
            ? settings.sunIntensity * (isNight ? 0.22 : 1)
            : 0
        }
        color={isNight ? '#c5d7e3' : '#fff0cf'}
        castShadow={settings.sunEnabled}
        shadow-intensity={1}
        shadow-mapSize-width={SHOWROOM_SUN_SHADOW_SIZE}
        shadow-mapSize-height={SHOWROOM_SUN_SHADOW_SIZE}
        shadow-camera-near={Math.max(radius * 0.01, 0.01)}
        shadow-camera-far={sunDistance + radius * 2.5}
        shadow-camera-left={-shadowExtent}
        shadow-camera-right={shadowExtent}
        shadow-camera-top={shadowExtent}
        shadow-camera-bottom={-shadowExtent}
        shadow-bias={-0.0001}
        shadow-normalBias={0.005}
      />

      <directionalLight
        ref={fillLight}
        position={[
          centerX - radius * 1.8,
          centerY + radius * 0.85,
          centerZ - radius * 1.35,
        ]}
        intensity={isNight ? 0.16 : 0.22}
        color={isNight ? '#aebedb' : '#d9edff'}
      />

      <directionalLight
        ref={rimLight}
        position={[
          centerX + radius * 0.25,
          centerY + radius * 0.45,
          centerZ - radius * 2,
        ]}
        intensity={isNight ? 0.1 : 0.14}
        color={isNight ? '#9baed0' : '#fffaf2'}
      />

      <primitive object={target} />
    </>
  );
}

function RendererSettings({ exposure }: { exposure: number }) {
  useFrame((state) => {
    if (state.gl.toneMappingExposure !== exposure) {
      state.gl.toneMappingExposure = exposure;
    }
  }, -100);

  return null;
}

function RenderSettler({
  revision,
  onSettled,
}: {
  revision: number;
  onSettled: (revision: number) => void;
}) {
  const lastSettledRevision = useRef(revision);

  useFrame(() => {
    if (revision === lastSettledRevision.current) return;

    lastSettledRevision.current = revision;
    const settledRevision = revision;

    // Notify outside the render loop so React state work never interrupts a frame.
    queueMicrotask(() => onSettled(settledRevision));
  });

  return null;
}

function SceneContent({
  modelUrl,
  modelVersion,
  renderRevision,
  lightingSettings,
  postProcessingSettings,
  wireframe,
  autoRotate,
  resetVersion,
  onModelReady,
  onModelError,
  onEnvironmentError,
  onInteractionStart,
  onContextLost,
  onContextRestored,
  onRenderSettled,
}: SceneProps) {
  const [modelBounds, setModelBounds] = useState(DEFAULT_MODEL_BOUNDS);
  const [sunLight, setSunLight] = useState<THREE.DirectionalLight | null>(null);
  const environment = VIEWER_ENVIRONMENT;
  const isNight = lightingSettings.mode === 'night';
  const environmentIntensity = isNight
    ? environment.nightIntensity
    : environment.dayIntensity;
  const handleBoundsChange = useCallback((bounds: ModelBounds) => {
    setModelBounds(bounds);
  }, []);
  const handleSunLightChange = useCallback(
    (light: THREE.DirectionalLight | null) => setSunLight(light),
    [],
  );

  return (
    <>
      <LightingRig
        bounds={modelBounds}
        settings={lightingSettings}
        onSunLightChange={handleSunLightChange}
      />
      <RendererSettings exposure={postProcessingSettings.exposure} />

      <AssetBoundary
        key={environment.file}
        onError={onEnvironmentError}
      >
        <Suspense fallback={null}>
          <Environment
            files={environment.file}
            background={false}
            environmentIntensity={environmentIntensity}
            environmentRotation={environment.rotation}
          />
        </Suspense>
      </AssetBoundary>

      <AssetBoundary
        key={`${modelUrl}:${modelVersion}`}
        onError={() => onModelError(modelUrl)}
      >
        <Suspense fallback={null}>
          <Bounds observe margin={1.25}>
            <ModelViewer
              url={modelUrl}
              wireframe={wireframe}
              onBoundsChange={handleBoundsChange}
            />
            <CameraFitter
              modelUrl={modelUrl}
              resetVersion={resetVersion}
              onReady={onModelReady}
            />
          </Bounds>
        </Suspense>
      </AssetBoundary>

      <OrbitControls
        makeDefault
        autoRotate={autoRotate}
        autoRotateSpeed={0.75}
        enablePan
        enableZoom
        enableDamping
        dampingFactor={0.06}
        regress
        minDistance={0.1}
        maxDistance={1000}
        onStart={onInteractionStart}
      />

      <ContextMonitor onLost={onContextLost} onRestored={onContextRestored} />
      <PostProcessing
        settings={postProcessingSettings}
        lighting={lightingSettings}
        modelRadius={modelBounds.radius}
        sunLight={sunLight}
      />
      <RenderSettler revision={renderRevision} onSettled={onRenderSettled} />
      <Preload all />
    </>
  );
}

export default function Scene(props: SceneProps) {
  return (
    <Canvas
      className="viewer-canvas"
      shadows
      dpr={[1, 2]}
      camera={{ position: [5, 3, 5], fov: 40, near: 0.05, far: 2000 }}
      gl={createRenderer}
      fallback={
        <div className="webgl-fallback" role="alert">
          <strong>3D rendering is unavailable</strong>
          <span>Enable hardware acceleration or try a current browser.</span>
        </div>
      }
      onCreated={({ gl }) => {
        gl.setClearColor('#07090d', 1);
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = props.postProcessingSettings.exposure;
        gl.outputColorSpace = THREE.SRGBColorSpace;
        gl.shadowMap.enabled = true;
        gl.shadowMap.type = THREE.PCFSoftShadowMap;
      }}
    >
      <color
        attach="background"
        args={[props.lightingSettings.mode === 'night' ? '#04060a' : '#11151a']}
      />
      <SceneContent {...props} />
    </Canvas>
  );
}
