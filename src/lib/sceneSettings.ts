export type LightingMode = 'day' | 'night';

export interface LightingSettings {
  mode: LightingMode;
  sunEnabled: boolean;
  sunIntensity: number;
  sunAzimuth: number;
  sunElevation: number;
}

export type QualityPreset =
  | 'performance'
  | 'smooth'
  | 'cinematic'
  | 'custom';

export interface PostProcessingSettings {
  enabled: boolean;
  ssaoEnabled: boolean;
  ssaoIntensity: number;
  bloomEnabled: boolean;
  bloomStrength: number;
  volumetricEnabled: boolean;
  volumetricIntensity: number;
  antialiasingEnabled: boolean;
  sharpenEnabled: boolean;
  sharpenStrength: number;
  exposure: number;
  qualityPreset: QualityPreset;
}

export const DEFAULT_LIGHTING_SETTINGS: LightingSettings = {
  mode: 'day',
  sunEnabled: true,
  sunIntensity: 2,
  sunAzimuth: 218,
  sunElevation: 21.37,
};

export const POST_PROCESSING_PRESETS: Record<
  Exclude<QualityPreset, 'custom'>,
  PostProcessingSettings
> = {
  performance: {
    enabled: true,
    ssaoEnabled: false,
    ssaoIntensity: 0.35,
    bloomEnabled: true,
    bloomStrength: 0.04,
    volumetricEnabled: false,
    volumetricIntensity: 0.18,
    antialiasingEnabled: true,
    sharpenEnabled: false,
    sharpenStrength: 0.35,
    exposure: 0.82,
    qualityPreset: 'performance',
  },
  smooth: {
    enabled: true,
    ssaoEnabled: true,
    ssaoIntensity: 0.42,
    bloomEnabled: true,
    bloomStrength: 0.055,
    volumetricEnabled: false,
    volumetricIntensity: 0.22,
    antialiasingEnabled: true,
    sharpenEnabled: true,
    sharpenStrength: 0.52,
    exposure: 0.82,
    qualityPreset: 'smooth',
  },
  cinematic: {
    enabled: true,
    ssaoEnabled: true,
    ssaoIntensity: 0.55,
    bloomEnabled: true,
    bloomStrength: 0.085,
    volumetricEnabled: true,
    volumetricIntensity: 0.28,
    antialiasingEnabled: true,
    sharpenEnabled: true,
    sharpenStrength: 0.44,
    exposure: 0.86,
    qualityPreset: 'cinematic',
  },
};

export const DEFAULT_POST_PROCESSING_SETTINGS =
  POST_PROCESSING_PRESETS.smooth;

export function withCustomPreset(
  settings: PostProcessingSettings,
  patch: Partial<PostProcessingSettings>,
): PostProcessingSettings {
  return {
    ...settings,
    ...patch,
    qualityPreset: 'custom',
  };
}
