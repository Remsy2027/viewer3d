'use client';

import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  Color,
  MathUtils,
  RenderPipeline,
  UnsignedByteType,
  type Node,
  type PerspectiveCamera,
  type Scene,
  type WebGPURenderer,
} from 'three/webgpu';
import type { DirectionalLight } from 'three';
import {
  add,
  colorToDirection,
  diffuseColor,
  directionToColor,
  float,
  luminance,
  mix,
  mrt,
  normalView,
  output,
  pass,
  sample,
  uniform,
  vec3,
  vec4,
} from 'three/tsl';
import { bilateralBlur } from 'three/examples/jsm/tsl/display/BilateralBlurNode.js';
import { bloom } from 'three/examples/jsm/tsl/display/BloomNode.js';
import { denoise } from 'three/examples/jsm/tsl/display/DenoiseNode.js';
import { depthAwareBlend } from 'three/examples/jsm/tsl/display/depthAwareBlend.js';
import { ao as gtao } from 'three/examples/jsm/tsl/display/GTAONode.js';
import { godrays } from 'three/examples/jsm/tsl/display/GodraysNode.js';
import { sharpen } from 'three/examples/jsm/tsl/display/SharpenNode.js';
import { smaa } from 'three/examples/jsm/tsl/display/SMAANode.js';
import { ssgi } from 'three/examples/jsm/tsl/display/SSGINode.js';
import type {
  LightingSettings,
  PostProcessingSettings,
} from '@/lib/sceneSettings';

interface PostProcessingProps {
  settings: PostProcessingSettings;
  lighting: LightingSettings;
  modelRadius: number;
  sunLight: DirectionalLight | null;
}

interface Disposable {
  dispose: () => void;
}

interface ResolutionScaledEffect {
  resolutionScale: number;
}

interface QualityPipeline {
  pipeline: RenderPipeline;
  updateSettings: (
    settings: PostProcessingSettings,
    lighting: LightingSettings,
    modelRadius: number,
  ) => void;
  dispose: () => void;
}

function isDisposable(value: unknown): value is Disposable {
  return (
    typeof value === 'object' &&
    value !== null &&
    'dispose' in value &&
    typeof value.dispose === 'function'
  );
}

function toRcasSharpness(strength: number) {
  return 2 - MathUtils.clamp(strength, 0, 1) * 1.7;
}

function createQualityPipeline(
  renderer: WebGPURenderer,
  scene: Scene,
  camera: PerspectiveCamera,
  settings: PostProcessingSettings,
  lighting: LightingSettings,
  modelRadius: number,
  sunLight: DirectionalLight | null,
): QualityPipeline {
  const scenePass = pass(scene, camera);
  let geometryPass = scenePass;

  if (settings.ssgiEnabled) {
    // Glass remains in the beauty pass, but transparent pixels cannot provide
    // a matching depth, normal and albedo tuple for screen-space GI.
    geometryPass = pass(scene, camera);
    geometryPass.transparent = false;
    geometryPass.setMRT(
      mrt({
        output,
        diffuseColor,
        normal: directionToColor(normalView),
      }),
    );

    // Packed 8-bit diffuse/normal buffers keep the MRT bandwidth manageable
    // on the WebGL2 fallback while the beauty buffer remains HDR.
    geometryPass.getTexture('diffuseColor').type = UnsignedByteType;
    geometryPass.getTexture('normal').type = UnsignedByteType;
  }

  const sceneColor = scenePass.getTextureNode('output');
  const geometryColor = geometryPass.getTextureNode('output');
  const sceneDepth = geometryPass.getTextureNode('depth');
  const resources: unknown[] = [scenePass];

  if (geometryPass !== scenePass) resources.push(geometryPass);
  const ssgiStrength = uniform(settings.ssgiIntensity);
  const ssgiChroma = uniform(lighting.mode === 'night' ? 0.12 : 1);
  const ssaoStrength = uniform(settings.ssaoIntensity);
  const sharpenLevel = uniform(toRcasSharpness(settings.sharpenStrength));

  let compositeNode: Node<'vec4'> = vec4(sceneColor.rgb, sceneColor.a);
  let ssgiPass: ReturnType<typeof ssgi> | null = null;
  let ssgiDenoisePass: ReturnType<typeof denoise> | null = null;
  let ssaoPass: ReturnType<typeof gtao> | null = null;
  let ssaoBlurPass: ReturnType<typeof bilateralBlur> | null = null;
  let bloomPass: ReturnType<typeof bloom> | null = null;
  let godraysPass: ReturnType<typeof godrays> | null = null;
  let godraysBlurPass: ReturnType<typeof bilateralBlur> | null = null;
  let smaaPass: ReturnType<typeof smaa> | null = null;
  let sharpenPass: ReturnType<typeof sharpen> | null = null;

  if (settings.volumetricEnabled && lighting.sunEnabled && sunLight) {
    godraysPass = godrays(sceneDepth, camera, sunLight);
    godraysPass.raymarchSteps.value = 52;
    godraysPass.density.value = 0.7;
    godraysPass.distanceAttenuation.value = 2;
    godraysPass.resolutionScale = 0.5;

    godraysBlurPass = bilateralBlur(
      godraysPass.getTextureNode(),
      undefined,
      3,
      0.14,
    );
    (godraysBlurPass as unknown as ResolutionScaledEffect).resolutionScale =
      0.75;

    compositeNode = depthAwareBlend(
      sceneColor,
      godraysBlurPass.getTextureNode(),
      sceneDepth,
      camera,
      {
        blendColor: new Color(
          lighting.mode === 'night' ? '#91b8ff' : '#ffe19a',
        ),
        edgeRadius: 2,
        edgeStrength: 1.5,
      },
    );

    resources.push(godraysPass, godraysBlurPass);
  }

  if (settings.ssgiEnabled) {
    const sceneDiffuse = geometryPass.getTextureNode('diffuseColor');
    const packedSceneNormal = geometryPass.getTextureNode('normal');
    const sceneNormal = sample((uv) =>
      colorToDirection(packedSceneNormal.sample(uv)),
    );

    ssgiPass = ssgi(geometryColor, sceneDepth, sceneNormal, camera);
    ssgiPass.useTemporalFiltering = false;
    ssgiPass.useScreenSpaceSampling.value = true;
    ssgiPass.expFactor.value = 2;
    ssgiPass.backfaceLighting.value = 0.08;

    // SSGI is stochastic by nature. With temporal filtering disabled, this
    // depth/normal-aware denoiser removes the fixed sampling pattern without
    // introducing TAA ghost trails during orbiting.
    ssgiDenoisePass = denoise(ssgiPass, sceneDepth, sceneNormal, camera);
    ssgiDenoisePass.radius.value = 4;
    ssgiDenoisePass.lumaPhi.value = 5;
    ssgiDenoisePass.depthPhi.value = 2;
    ssgiDenoisePass.normalPhi.value = 32;

    const filteredSSGI = ssgiDenoisePass as unknown as Node<'vec4'>;
    const neutralSSGI = vec3(luminance(filteredSSGI.rgb));
    const balancedSSGI = mix(neutralSSGI, filteredSSGI.rgb, ssgiChroma);
    const indirectDiffuse = sceneDiffuse.rgb
      .mul(balancedSSGI)
      .mul(ssgiStrength);
    compositeNode = vec4(
      add(compositeNode.rgb, indirectDiffuse),
      compositeNode.a,
    );

    resources.push(ssgiPass, ssgiDenoisePass);
  }

  if (settings.ssaoEnabled) {
    const reconstructedNormal = null as unknown as Node<'vec3'>;
    ssaoPass = gtao(sceneDepth, reconstructedNormal, camera);
    ssaoPass.samples.value = 32;
    ssaoPass.resolutionScale = 1;
    ssaoPass.distanceExponent.value = 1.5;
    ssaoPass.distanceFallOff.value = 0.75;
    ssaoPass.useTemporalFiltering = false;

    ssaoBlurPass = bilateralBlur(
      ssaoPass.getTextureNode(),
      undefined,
      3,
      0.1,
    );
    (ssaoBlurPass as unknown as ResolutionScaledEffect).resolutionScale = 1;

    const aoFactor = mix(
      float(1),
      ssaoBlurPass.getTextureNode().r,
      ssaoStrength,
    );
    compositeNode = vec4(
      compositeNode.rgb.mul(aoFactor),
      compositeNode.a,
    );

    resources.push(ssaoPass, ssaoBlurPass);
  }

  if (settings.bloomEnabled) {
    bloomPass = bloom(compositeNode);
    bloomPass.threshold.value = 1.35;
    bloomPass.radius.value = 0.32;
    compositeNode = vec4(
      add(compositeNode.rgb, bloomPass.rgb),
      compositeNode.a,
    );
    resources.push(bloomPass);
  }

  if (settings.antialiasingEnabled) {
    smaaPass = smaa(compositeNode);
    compositeNode = smaaPass.getTextureNode();
    resources.push(smaaPass);
  }

  if (settings.sharpenEnabled) {
    sharpenPass = sharpen(compositeNode, sharpenLevel, true);
    compositeNode = sharpenPass.getTextureNode();
    resources.push(sharpenPass);
  }

  const pipeline = new RenderPipeline(renderer);
  pipeline.outputNode = compositeNode;
  pipeline.needsUpdate = true;
  resources.push(pipeline);

  const updateSettings = (
    nextSettings: PostProcessingSettings,
    nextLighting: LightingSettings,
    nextModelRadius: number,
  ) => {
    const safeRadius = Math.max(nextModelRadius, 0.5);
    const isNight = nextLighting.mode === 'night';
    ssgiStrength.value = MathUtils.clamp(
      nextSettings.ssgiIntensity * (isNight ? 0.42 : 1),
      0,
      1,
    );
    ssgiChroma.value = isNight ? 0.12 : 1;
    ssaoStrength.value = MathUtils.clamp(nextSettings.ssaoIntensity, 0, 1);
    sharpenLevel.value = toRcasSharpness(nextSettings.sharpenStrength);

    if (ssgiPass) {
      const cinematic = nextSettings.qualityPreset === 'cinematic';
      ssgiPass.sliceCount.value = cinematic ? 4 : 3;
      ssgiPass.stepCount.value = cinematic ? 12 : 8;
      ssgiPass.giIntensity.value = isNight ? 2.2 : 4;
      ssgiPass.aoIntensity.value = 0;
      ssgiPass.radius.value = MathUtils.clamp(safeRadius * 1.15, 1, 25);
      ssgiPass.thickness.value = MathUtils.clamp(
        safeRadius * 0.04,
        0.05,
        1.5,
      );
    }

    if (ssaoPass) {
      ssaoPass.radius.value = MathUtils.clamp(safeRadius * 0.18, 0.5, 12);
      ssaoPass.thickness.value = MathUtils.clamp(
        safeRadius * 0.018,
        0.05,
        2,
      );
    }

    if (bloomPass) {
      bloomPass.strength.value = MathUtils.clamp(
        nextSettings.bloomStrength,
        0,
        0.2,
      );
    }

    if (godraysPass) {
      const sunScale = MathUtils.clamp(nextLighting.sunIntensity / 2, 0, 1.5);
      const modeScale = nextLighting.mode === 'night' ? 0.55 : 1;
      godraysPass.maxDensity.value = MathUtils.clamp(
        nextSettings.volumetricIntensity * sunScale * modeScale,
        0,
        0.65,
      );
    }
  };

  updateSettings(settings, lighting, modelRadius);

  let disposed = false;

  return {
    pipeline,
    updateSettings,
    dispose: () => {
      if (disposed) return;
      disposed = true;
      resources.reverse().forEach((resource) => {
        if (isDisposable(resource)) resource.dispose();
      });
    },
  };
}

export default function PostProcessing({
  settings,
  lighting,
  modelRadius,
  sunLight,
}: PostProcessingProps) {
  const renderer = useThree((state) => state.gl) as unknown as WebGPURenderer;
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const qualityPipeline = useRef<QualityPipeline>(null);
  const pipelineFailed = useRef(false);
  const latestConfig = useRef({ settings, lighting, modelRadius });

  const {
    enabled,
    ssgiEnabled,
    ssaoEnabled,
    bloomEnabled,
    volumetricEnabled,
    antialiasingEnabled,
    sharpenEnabled,
  } = settings;

  useEffect(() => {
    latestConfig.current = { settings, lighting, modelRadius };
  }, [lighting, modelRadius, settings]);

  useEffect(() => {
    let nextPipeline: QualityPipeline | null = null;

    if (enabled) {
      try {
        const current = latestConfig.current;
        nextPipeline = createQualityPipeline(
          renderer,
          scene,
          camera,
          current.settings,
          current.lighting,
          current.modelRadius,
          sunLight,
        );
        qualityPipeline.current = nextPipeline;
        pipelineFailed.current = false;
      } catch (error) {
        qualityPipeline.current = null;
        pipelineFailed.current = true;
        console.error(
          'The quality post-processing pipeline could not be created. Falling back to direct rendering.',
          error,
        );
      }
    } else {
      qualityPipeline.current = null;
      pipelineFailed.current = false;
    }

    return () => {
      if (nextPipeline && qualityPipeline.current === nextPipeline) {
        qualityPipeline.current = null;
      }
      nextPipeline?.dispose();
    };
  }, [
    antialiasingEnabled,
    bloomEnabled,
    camera,
    enabled,
    lighting.mode,
    lighting.sunEnabled,
    renderer,
    scene,
    sharpenEnabled,
    ssgiEnabled,
    ssaoEnabled,
    sunLight,
    volumetricEnabled,
  ]);

  useEffect(() => {
    qualityPipeline.current?.updateSettings(settings, lighting, modelRadius);
  }, [lighting, modelRadius, settings]);

  useEffect(() => {
    const backend = renderer.backend as typeof renderer.backend & {
      device?: EventTarget;
    };
    const device = backend.device;

    if (!device) return;

    const handleGPUError = (event: Event) => {
      const activePipeline = qualityPipeline.current;
      if (!activePipeline) return;

      qualityPipeline.current = null;
      activePipeline.dispose();

      if (!pipelineFailed.current) {
        pipelineFailed.current = true;
        console.error(
          'The GPU rejected the quality post-processing pipeline. Falling back to direct rendering.',
          event,
        );
      }
    };

    device.addEventListener('uncapturederror', handleGPUError);
    return () => device.removeEventListener('uncapturederror', handleGPUError);
  }, [renderer]);

  useFrame(() => {
    const activePipeline = qualityPipeline.current;

    if (activePipeline) {
      try {
        activePipeline.pipeline.render();
        return;
      } catch (error) {
        qualityPipeline.current = null;
        activePipeline.dispose();

        if (!pipelineFailed.current) {
          pipelineFailed.current = true;
          console.error(
            'The quality post-processing pipeline failed while rendering. Falling back to direct rendering.',
            error,
          );
        }
      }
    }

    renderer.setRenderTarget(null);
    renderer.setMRT(null);
    renderer.render(scene, camera);
  }, 1);

  return null;
}
