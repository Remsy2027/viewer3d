'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import {
  DEFAULT_LIGHTING_SETTINGS,
  DEFAULT_POST_PROCESSING_SETTINGS,
  POST_PROCESSING_PRESETS,
  type LightingMode,
  type LightingSettings,
  type PostProcessingSettings,
  type QualityPreset,
  withCustomPreset,
} from '@/lib/sceneSettings';

interface RenderingControlsProps {
  lighting: LightingSettings;
  postProcessing: PostProcessingSettings;
  onLightingChange: (settings: LightingSettings) => void;
  onPostProcessingChange: (settings: PostProcessingSettings) => void;
}

interface ToggleControlProps {
  label: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}

interface RangeControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  disabled?: boolean;
  formatValue: (value: number) => string;
  onChange: (value: number) => void;
}

const QUALITY_PRESETS: Array<{
  id: Exclude<QualityPreset, 'custom'>;
  label: string;
}> = [
  { id: 'performance', label: 'Fast' },
  { id: 'smooth', label: 'Smooth' },
  { id: 'cinematic', label: 'Cinema' },
];

function ToggleControl({
  label,
  description,
  checked,
  disabled = false,
  onChange,
}: ToggleControlProps) {
  return (
    <div className={`render-toggle-row ${disabled ? 'disabled' : ''}`}>
      <div className="render-control-copy">
        <span>{label}</span>
        <small>{description}</small>
      </div>
      <button
        type="button"
        className={`render-switch ${checked ? 'active' : ''}`}
        role="switch"
        aria-checked={checked}
        aria-label={`${checked ? 'Disable' : 'Enable'} ${label}`}
        disabled={disabled}
        onClick={() => onChange(!checked)}
      >
        <span aria-hidden="true" />
      </button>
    </div>
  );
}

function RangeControl({
  label,
  value,
  min,
  max,
  step,
  disabled = false,
  formatValue,
  onChange,
}: RangeControlProps) {
  return (
    <label className={`render-range ${disabled ? 'disabled' : ''}`}>
      <span className="render-range-heading">
        <span>{label}</span>
        <output>{formatValue(value)}</output>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}

export default function RenderingControls({
  lighting,
  postProcessing,
  onLightingChange,
  onPostProcessingChange,
}: RenderingControlsProps) {
  const [isOpen, setIsOpen] = useState(false);
  const shellRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!shellRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setIsOpen(false);
      triggerRef.current?.focus();
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const updateLighting = (patch: Partial<LightingSettings>) => {
    onLightingChange({ ...lighting, ...patch });
  };

  const updatePostProcessing = (patch: Partial<PostProcessingSettings>) => {
    onPostProcessingChange(withCustomPreset(postProcessing, patch));
  };

  const setMode = (mode: LightingMode) => updateLighting({ mode });

  const applyPreset = (preset: Exclude<QualityPreset, 'custom'>) => {
    onPostProcessingChange({ ...POST_PROCESSING_PRESETS[preset] });
  };

  const resetAll = () => {
    onLightingChange({ ...DEFAULT_LIGHTING_SETTINGS });
    onPostProcessingChange({ ...DEFAULT_POST_PROCESSING_SETTINGS });
  };

  return (
    <div ref={shellRef} className="render-settings-shell">
      <button
        ref={triggerRef}
        type="button"
        className={`ctrl-btn render-settings-button ${isOpen ? 'active' : ''}`}
        aria-label="Open visual controls"
        aria-expanded={isOpen}
        aria-controls="render-settings-panel"
        onClick={() => setIsOpen((open) => !open)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <line x1="4" y1="6" x2="20" y2="6" />
          <circle cx="9" cy="6" r="2" />
          <line x1="4" y1="12" x2="20" y2="12" />
          <circle cx="15" cy="12" r="2" />
          <line x1="4" y1="18" x2="20" y2="18" />
          <circle cx="11" cy="18" r="2" />
        </svg>
        <span className="ctrl-btn-label">Visual controls</span>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.aside
            id="render-settings-panel"
            className="render-settings-panel"
            aria-label="Visual controls"
            initial={{ opacity: 0, x: 10, scale: 0.985 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 8, scale: 0.985 }}
            transition={{ duration: 0.18 }}
          >
            <header className="render-settings-header">
              <div>
                <span className="render-settings-eyebrow">Scene tuning</span>
                <h2>Visual controls</h2>
              </div>
              <div className="render-settings-header-actions">
                <span className="render-live-badge">Live</span>
                <button
                  type="button"
                  className="render-panel-close"
                  aria-label="Close visual controls"
                  onClick={() => {
                    setIsOpen(false);
                    triggerRef.current?.focus();
                  }}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <line x1="6" y1="6" x2="18" y2="18" />
                    <line x1="18" y1="6" x2="6" y2="18" />
                  </svg>
                </button>
              </div>
            </header>

            <div className="render-settings-scroll">
              <section className="render-section">
                <div className="render-section-heading">
                  <div>
                    <span className="render-section-kicker">Quality</span>
                    <h3>Rendering preset</h3>
                  </div>
                  {postProcessing.qualityPreset === 'custom' && (
                    <span className="render-custom-badge">Custom</span>
                  )}
                </div>
                <div className="render-segmented render-presets" role="group" aria-label="Quality preset">
                  {QUALITY_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      className={postProcessing.qualityPreset === preset.id ? 'active' : ''}
                      aria-pressed={postProcessing.qualityPreset === preset.id}
                      onClick={() => applyPreset(preset.id)}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </section>

              <section className="render-section">
                <div className="render-section-heading">
                  <div>
                    <span className="render-section-kicker">Lighting</span>
                    <h3>Time and sunlight</h3>
                  </div>
                  <span className={`render-mode-dot ${lighting.mode}`} aria-hidden="true" />
                </div>

                <div className="render-segmented" role="group" aria-label="Time of day">
                  <button
                    type="button"
                    className={lighting.mode === 'day' ? 'active' : ''}
                    aria-pressed={lighting.mode === 'day'}
                    onClick={() => setMode('day')}
                  >
                    Day
                  </button>
                  <button
                    type="button"
                    className={lighting.mode === 'night' ? 'active' : ''}
                    aria-pressed={lighting.mode === 'night'}
                    onClick={() => setMode('night')}
                  >
                    Night
                  </button>
                </div>

                <ToggleControl
                  label="Sunlight"
                  description="Directional showroom sun and shadows."
                  checked={lighting.sunEnabled}
                  onChange={(sunEnabled) => updateLighting({ sunEnabled })}
                />
                <RangeControl
                  label="Sun intensity"
                  value={lighting.sunIntensity}
                  min={0}
                  max={5}
                  step={0.05}
                  disabled={!lighting.sunEnabled}
                  formatValue={(value) => value.toFixed(2)}
                  onChange={(sunIntensity) => updateLighting({ sunIntensity })}
                />
                <div className="render-range-grid">
                  <RangeControl
                    label="Azimuth"
                    value={lighting.sunAzimuth}
                    min={0}
                    max={360}
                    step={1}
                    disabled={!lighting.sunEnabled}
                    formatValue={(value) => `${Math.round(value)}°`}
                    onChange={(sunAzimuth) => updateLighting({ sunAzimuth })}
                  />
                  <RangeControl
                    label="Elevation"
                    value={lighting.sunElevation}
                    min={5}
                    max={85}
                    step={1}
                    disabled={!lighting.sunEnabled}
                    formatValue={(value) => `${Math.round(value)}°`}
                    onChange={(sunElevation) => updateLighting({ sunElevation })}
                  />
                </div>
              </section>

              <section className="render-section">
                <div className="render-section-heading">
                  <div>
                    <span className="render-section-kicker">Effects</span>
                    <h3>Post processing</h3>
                  </div>
                </div>

                <ToggleControl
                  label="Master effects"
                  description="Bypass every post-processing pass."
                  checked={postProcessing.enabled}
                  onChange={(enabled) => updatePostProcessing({ enabled })}
                />
                <ToggleControl
                  label="SSAO"
                  description="Spatially denoised contact and corner shading."
                  checked={postProcessing.ssaoEnabled}
                  disabled={!postProcessing.enabled}
                  onChange={(ssaoEnabled) => updatePostProcessing({ ssaoEnabled })}
                />
                <RangeControl
                  label="SSAO strength"
                  value={postProcessing.ssaoIntensity}
                  min={0}
                  max={1}
                  step={0.01}
                  disabled={!postProcessing.enabled || !postProcessing.ssaoEnabled}
                  formatValue={(value) => `${Math.round(value * 100)}%`}
                  onChange={(ssaoIntensity) => updatePostProcessing({ ssaoIntensity })}
                />
                <ToggleControl
                  label="Bloom"
                  description="Soft highlight glow without washing the image."
                  checked={postProcessing.bloomEnabled}
                  disabled={!postProcessing.enabled}
                  onChange={(bloomEnabled) => updatePostProcessing({ bloomEnabled })}
                />
                <RangeControl
                  label="Bloom strength"
                  value={postProcessing.bloomStrength}
                  min={0}
                  max={0.2}
                  step={0.005}
                  disabled={!postProcessing.enabled || !postProcessing.bloomEnabled}
                  formatValue={(value) => value.toFixed(3)}
                  onChange={(bloomStrength) => updatePostProcessing({ bloomStrength })}
                />
                <ToggleControl
                  label="Volumetric rays"
                  description={
                    lighting.sunEnabled
                      ? 'Blurred, depth-aware light shafts from the sun.'
                      : 'Turn sunlight on to render light shafts.'
                  }
                  checked={postProcessing.volumetricEnabled}
                  disabled={!postProcessing.enabled || !lighting.sunEnabled}
                  onChange={(volumetricEnabled) =>
                    updatePostProcessing({ volumetricEnabled })
                  }
                />
                <RangeControl
                  label="Ray intensity"
                  value={postProcessing.volumetricIntensity}
                  min={0.05}
                  max={0.6}
                  step={0.01}
                  disabled={
                    !postProcessing.enabled ||
                    !postProcessing.volumetricEnabled ||
                    !lighting.sunEnabled
                  }
                  formatValue={(value) => `${Math.round(value * 100)}%`}
                  onChange={(volumetricIntensity) =>
                    updatePostProcessing({ volumetricIntensity })
                  }
                />
                <ToggleControl
                  label="Edge smoothing"
                  description="Stable SMAA over native 4× MSAA."
                  checked={postProcessing.antialiasingEnabled}
                  disabled={!postProcessing.enabled}
                  onChange={(antialiasingEnabled) =>
                    updatePostProcessing({ antialiasingEnabled })
                  }
                />
                <ToggleControl
                  label="Sharpening"
                  description="Contrast-adaptive detail recovery with denoise protection."
                  checked={postProcessing.sharpenEnabled}
                  disabled={!postProcessing.enabled}
                  onChange={(sharpenEnabled) =>
                    updatePostProcessing({ sharpenEnabled })
                  }
                />
                <RangeControl
                  label="Sharpness"
                  value={postProcessing.sharpenStrength}
                  min={0}
                  max={1}
                  step={0.01}
                  disabled={!postProcessing.enabled || !postProcessing.sharpenEnabled}
                  formatValue={(value) => `${Math.round(value * 100)}%`}
                  onChange={(sharpenStrength) =>
                    updatePostProcessing({ sharpenStrength })
                  }
                />
              </section>

              <section className="render-section render-image-section">
                <div className="render-section-heading">
                  <div>
                    <span className="render-section-kicker">Image</span>
                    <h3>Final output</h3>
                  </div>
                </div>
                <RangeControl
                  label="Exposure"
                  value={postProcessing.exposure}
                  min={0.4}
                  max={1.4}
                  step={0.01}
                  formatValue={(value) => value.toFixed(2)}
                  onChange={(exposure) => updatePostProcessing({ exposure })}
                />
              </section>
            </div>

            <footer className="render-settings-footer">
              <button type="button" onClick={resetAll}>
                Reset visual settings
              </button>
              <span>Changes apply instantly</span>
            </footer>
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
}
