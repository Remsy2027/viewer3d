import type { EnvironmentPreset } from './viewerConfig';

export interface EnvironmentRenderingConfig {
  file: string;
  intensity: number;
  rotation: [number, number, number];
}

const HALF_TURN = Math.PI / 2;

/**
 * Local, production-safe HDR lighting profiles derived from the reference
 * visualizer. Keeping them local avoids a third-party request in the critical
 * rendering path while preserving the existing environment choices.
 */
export const ENVIRONMENT_RENDERING_CONFIG: Record<
  EnvironmentPreset,
  EnvironmentRenderingConfig
> = {
  studio: {
    file: '/environments/neutral.hdr',
    intensity: 0.78,
    rotation: [0, HALF_TURN, 0],
  },
  city: {
    file: '/environments/pillars.hdr',
    intensity: 0.8,
    rotation: [0, HALF_TURN, 0],
  },
  sunset: {
    file: '/environments/venice-sunset.hdr',
    intensity: 0.78,
    rotation: [0, -HALF_TURN, 0],
  },
  dawn: {
    file: '/environments/spruit-sunrise.hdr',
    intensity: 0.82,
    rotation: [0, HALF_TURN, 0],
  },
  night: {
    file: '/environments/music-hall.hdr',
    intensity: 0.52,
    rotation: [0, Math.PI, 0],
  },
  warehouse: {
    file: '/environments/aircraft-workshop.hdr',
    intensity: 0.8,
    rotation: [0, HALF_TURN, 0],
  },
  forest: {
    file: '/environments/whipple-creek.hdr',
    intensity: 0.82,
    rotation: [0, HALF_TURN, 0],
  },
  lobby: {
    file: '/environments/music-hall.hdr',
    intensity: 0.8,
    rotation: [0, HALF_TURN, 0],
  },
};

export const MAX_TEXTURE_ANISOTROPY = 8;
