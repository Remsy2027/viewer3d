export interface EnvironmentRenderingConfig {
  file: string;
  dayIntensity: number;
  nightIntensity: number;
  rotation: [number, number, number];
}

const HALF_TURN = Math.PI / 2;

/**
 * A single local image-based-lighting source keeps reflections and exposure
 * deterministic across sessions. Day/night mode changes its contribution,
 * but never swaps the underlying EXR.
 */
export const VIEWER_ENVIRONMENT: EnvironmentRenderingConfig = {
  file: '/environments/brown_photostudio_02_4k.hdr',
  dayIntensity: 1.05,
  nightIntensity: 0.035,
  rotation: [0, HALF_TURN, 0],
};

export const MAX_TEXTURE_ANISOTROPY = 8;
