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
  ssgiEnabled: boolean;
  ssgiIntensity: number;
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
  sunIntensity: 2.15,
  sunAzimuth: 218,
  sunElevation: 21.37,
};

export const POST_PROCESSING_PRESETS: Record<
  Exclude<QualityPreset, 'custom'>,
  PostProcessingSettings
> = {
  performance: {
    enabled: true,
    ssgiEnabled: false,
    ssgiIntensity: 0.18,
    ssaoEnabled: false,
    ssaoIntensity: 0.22,
    bloomEnabled: true,
    bloomStrength: 0.025,
    volumetricEnabled: false,
    volumetricIntensity: 0.14,
    antialiasingEnabled: true,
    sharpenEnabled: false,
    sharpenStrength: 0.3,
    exposure: 0.92,
    qualityPreset: 'performance',
  },
  smooth: {
    enabled: true,
    ssgiEnabled: true,
    ssgiIntensity: 0.22,
    ssaoEnabled: true,
    ssaoIntensity: 0.18,
    bloomEnabled: true,
    bloomStrength: 0.03,
    volumetricEnabled: false,
    volumetricIntensity: 0.16,
    antialiasingEnabled: true,
    sharpenEnabled: true,
    sharpenStrength: 0.34,
    exposure: 0.88,
    qualityPreset: 'smooth',
  },
  cinematic: {
    enabled: true,
    ssgiEnabled: true,
    ssgiIntensity: 0.3,
    ssaoEnabled: true,
    ssaoIntensity: 0.22,
    bloomEnabled: true,
    bloomStrength: 0.05,
    volumetricEnabled: true,
    volumetricIntensity: 0.2,
    antialiasingEnabled: true,
    sharpenEnabled: true,
    sharpenStrength: 0.3,
    exposure: 0.9,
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
