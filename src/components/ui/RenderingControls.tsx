'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { type ReactNode, useEffect, useRef, useState } from 'react';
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
  isApplying?: boolean;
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

type SceneIconName =
  | 'sun'
  | 'moon'
  | 'sunlight'
  | 'sparkles'
  | 'sliders'
  | 'quality'
  | 'lighting'
  | 'image'
  | 'bolt'
  | 'smooth'
  | 'cinema'
  | 'reset'
  | 'close';

const QUALITY_PRESETS: Array<{
  id: Exclude<QualityPreset, 'custom'>;
  label: string;
  icon: SceneIconName;
}> = [
  { id: 'performance', label: 'Fast', icon: 'bolt' },
  { id: 'smooth', label: 'Smooth', icon: 'smooth' },
  { id: 'cinematic', label: 'Cinema', icon: 'cinema' },
];

function SceneIcon({ name }: { name: SceneIconName }) {
  const content = (() => {
    switch (name) {
      case 'sun':
        return (
          <>
            <circle cx="12" cy="12" r="3.7" />
            <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4" />
          </>
        );
      case 'moon':
        return <path d="M20.2 15.2A8.4 8.4 0 0 1 8.8 3.8a8.5 8.5 0 1 0 11.4 11.4Z" />;
      case 'sunlight':
        return (
          <>
            <path d="M4 20V6.5A2.5 2.5 0 0 1 6.5 4H20v16H4Z" />
            <path d="M12 4v16M4 12h8" />
            <circle cx="16.5" cy="8.5" r="2" />
            <path d="m15 12-4.5 4.5M18.3 11.7l-3.8 5.8" />
          </>
        );
      case 'sparkles':
        return (
          <>
            <path d="m12 2 1.25 3.25L16.5 6.5l-3.25 1.25L12 11l-1.25-3.25L7.5 6.5l3.25-1.25L12 2Z" />
            <path d="m18.5 12.5.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2ZM6 12l1.1 2.9L10 16l-2.9 1.1L6 20l-1.1-2.9L2 16l2.9-1.1L6 12Z" />
          </>
        );
      case 'sliders':
        return (
          <>
            <path d="M4 6h5M13 6h7M4 12h9M17 12h3M4 18h3M11 18h9" />
            <circle cx="11" cy="6" r="2" />
            <circle cx="15" cy="12" r="2" />
            <circle cx="9" cy="18" r="2" />
          </>
        );
      case 'quality':
        return (
          <>
            <path d="M4 15.5 12 20l8-4.5M4 11.5l8 4.5 8-4.5" />
            <path d="m4 7.5 8-4 8 4-8 4-8-4Z" />
          </>
        );
      case 'lighting':
        return (
          <>
            <path d="M8.5 15.5h7M9.5 19h5" />
            <path d="M8.7 13.3a5.5 5.5 0 1 1 6.6 0c-1 .7-1.3 1.2-1.3 2.2h-4c0-1-.3-1.5-1.3-2.2Z" />
          </>
        );
      case 'image':
        return (
          <>
            <rect x="3" y="4" width="18" height="16" rx="2.5" />
            <circle cx="9" cy="9" r="1.6" />
            <path d="m5.5 17 4.2-4.2 3 3 2.1-2.1 3.7 3.3" />
          </>
        );
      case 'bolt':
        return <path d="m13.5 2-8 11h6l-1 9 8-12h-6l1-8Z" />;
      case 'smooth':
        return (
          <>
            <path d="M3 8.5c2.2-3.3 4.4-3.3 6.6 0s4.4 3.3 6.6 0 3.7-2.7 4.8-.8" />
            <path d="M3 15.5c2.2-3.3 4.4-3.3 6.6 0s4.4 3.3 6.6 0 3.7-2.7 4.8-.8" />
          </>
        );
      case 'cinema':
        return (
          <>
            <rect x="3" y="5" width="18" height="14" rx="2.5" />
            <path d="m9.5 9 6 3-6 3V9Z" />
          </>
        );
      case 'reset':
        return <path d="M4 8V3m0 0h5M4 3l3.4 3.4A8 8 0 1 1 4.2 14" />;
      case 'close':
        return <path d="m6 6 12 12M18 6 6 18" />;
    }
  })();

  return (
    <svg className="scene-control-icon" viewBox="0 0 24 24" aria-hidden="true">
      {content}
    </svg>
  );
}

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

function SectionHeading({
  icon,
  kicker,
  title,
  trailing,
}: {
  icon: SceneIconName;
  kicker: string;
  title: string;
  trailing?: ReactNode;
}) {
  return (
    <div className="render-section-heading">
      <div className="render-section-title">
        <span className="render-section-icon" aria-hidden="true">
          <SceneIcon name={icon} />
        </span>
        <div>
          <span className="render-section-kicker">{kicker}</span>
          <h3>{title}</h3>
        </div>
      </div>
      {trailing}
    </div>
  );
}

export default function RenderingControls({
  lighting,
  postProcessing,
  isApplying = false,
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

  const nextMode: LightingMode = lighting.mode === 'day' ? 'night' : 'day';

  return (
    <div
      ref={shellRef}
      className="render-settings-shell"
      aria-busy={isApplying}
    >
      <nav className="render-quick-dock" aria-label="Quick visual controls">
        <button
          type="button"
          className={`render-quick-button is-${lighting.mode}`}
          aria-label={`Switch to ${nextMode} mode`}
          onClick={() => setMode(nextMode)}
        >
          <SceneIcon name={lighting.mode === 'day' ? 'sun' : 'moon'} />
          <span className="render-quick-caption">
            {lighting.mode === 'day' ? 'Day' : 'Night'}
          </span>
          <span className="render-quick-tooltip" aria-hidden="true">
            <strong>{lighting.mode === 'day' ? 'Day mode' : 'Night mode'}</strong>
            <small>Switch to {nextMode} lighting</small>
          </span>
        </button>

        <button
          type="button"
          className={`render-quick-button ${lighting.sunEnabled ? 'active is-sun' : ''}`}
          role="switch"
          aria-checked={lighting.sunEnabled}
          aria-label={`${lighting.sunEnabled ? 'Turn off' : 'Turn on'} direct sunlight`}
          onClick={() => updateLighting({ sunEnabled: !lighting.sunEnabled })}
        >
          <SceneIcon name="sunlight" />
          <span className="render-quick-caption">
            {lighting.sunEnabled ? 'Sun on' : 'Sun off'}
          </span>
          <span className="render-quick-tooltip" aria-hidden="true">
            <strong>Direct sunlight</strong>
            <small>{lighting.sunEnabled ? 'On · click to hide' : 'Off · click to show'}</small>
          </span>
        </button>

        <button
          type="button"
          className={`render-quick-button ${postProcessing.enabled ? 'active is-effects' : ''}`}
          role="switch"
          aria-checked={postProcessing.enabled}
          aria-label={`${postProcessing.enabled ? 'Disable' : 'Enable'} visual effects`}
          onClick={() => updatePostProcessing({ enabled: !postProcessing.enabled })}
        >
          <SceneIcon name="sparkles" />
          <span className="render-quick-caption">
            {postProcessing.enabled ? 'FX on' : 'FX off'}
          </span>
          <span className="render-quick-tooltip" aria-hidden="true">
            <strong>Visual effects</strong>
            <small>{postProcessing.enabled ? 'On · click to bypass' : 'Off · click to enable'}</small>
          </span>
        </button>

        <span className="render-quick-divider" aria-hidden="true" />

        <button
          ref={triggerRef}
          type="button"
          className={`render-quick-button render-settings-button ${isOpen ? 'active' : ''}`}
          aria-label="Open detailed visual settings"
          aria-expanded={isOpen}
          aria-controls="render-settings-panel"
          onClick={() => setIsOpen((open) => !open)}
        >
          <SceneIcon name="sliders" />
          <span className="render-quick-caption">Tune</span>
          <span className="render-quick-tooltip" aria-hidden="true">
            <strong>Detailed tuning</strong>
            <small>Lighting, effects and image</small>
          </span>
        </button>
      </nav>

      <AnimatePresence>
        {isOpen && (
          <motion.aside
            id="render-settings-panel"
            className="render-settings-panel"
            aria-label="Detailed visual settings"
            initial={{ opacity: 0, x: 10, scale: 0.985 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 8, scale: 0.985 }}
            transition={{ duration: 0.18 }}
          >
            <header className="render-settings-header">
              <div className="render-settings-heading">
                <span className="render-settings-heading-icon" aria-hidden="true">
                  <SceneIcon name="sliders" />
                </span>
                <div>
                  <span className="render-settings-eyebrow">Real-time scene</span>
                  <h2>Look &amp; lighting</h2>
                  <p>Fine-tune the image without leaving the viewer.</p>
                </div>
              </div>
              <div className="render-settings-header-actions">
                <span className="render-live-badge">Live</span>
                <button
                  type="button"
                  className="render-panel-close"
                  aria-label="Close detailed visual settings"
                  onClick={() => {
                    setIsOpen(false);
                    triggerRef.current?.focus();
                  }}
                >
                  <SceneIcon name="close" />
                </button>
              </div>
            </header>

            <div className="render-settings-scroll">
              <section className="render-section">
                <SectionHeading
                  icon="quality"
                  kicker="Quality"
                  title="Rendering preset"
                  trailing={
                    postProcessing.qualityPreset === 'custom' ? (
                      <span className="render-custom-badge">Custom</span>
                    ) : undefined
                  }
                />
                <div className="render-segmented render-presets" role="group" aria-label="Quality preset">
                  {QUALITY_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      className={postProcessing.qualityPreset === preset.id ? 'active' : ''}
                      aria-pressed={postProcessing.qualityPreset === preset.id}
                      onClick={() => applyPreset(preset.id)}
                    >
                      <SceneIcon name={preset.icon} />
                      <span>{preset.label}</span>
                    </button>
                  ))}
                </div>
              </section>

              <section className="render-section">
                <SectionHeading
                  icon="lighting"
                  kicker="Lighting"
                  title="Time and sunlight"
                  trailing={<span className={`render-mode-dot ${lighting.mode}`} aria-hidden="true" />}
                />

                <div className="render-segmented" role="group" aria-label="Time of day">
                  <button
                    type="button"
                    className={lighting.mode === 'day' ? 'active' : ''}
                    aria-pressed={lighting.mode === 'day'}
                    onClick={() => setMode('day')}
                  >
                    <SceneIcon name="sun" />
                    <span>Day</span>
                  </button>
                  <button
                    type="button"
                    className={lighting.mode === 'night' ? 'active' : ''}
                    aria-pressed={lighting.mode === 'night'}
                    onClick={() => setMode('night')}
                  >
                    <SceneIcon name="moon" />
                    <span>Night</span>
                  </button>
                </div>

                <ToggleControl
                  label="Direct sunlight"
                  description="Window light, directional shadows and warm highlights."
                  checked={lighting.sunEnabled}
                  onChange={(sunEnabled) => updateLighting({ sunEnabled })}
                />
                <RangeControl
                  label="Sun brightness"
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
                    label="Direction"
                    value={lighting.sunAzimuth}
                    min={0}
                    max={360}
                    step={1}
                    disabled={!lighting.sunEnabled}
                    formatValue={(value) => `${Math.round(value)}°`}
                    onChange={(sunAzimuth) => updateLighting({ sunAzimuth })}
                  />
                  <RangeControl
                    label="Height"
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
                <SectionHeading icon="sparkles" kicker="Effects" title="Post processing" />

                <ToggleControl
                  label="All effects"
                  description="One-click bypass for every finishing effect."
                  checked={postProcessing.enabled}
                  onChange={(enabled) => updatePostProcessing({ enabled })}
                />
                <ToggleControl
                  label="Realtime bounce light (SSGI)"
                  description="Adds diffuse color and light reflected by visible surfaces."
                  checked={postProcessing.ssgiEnabled}
                  disabled={!postProcessing.enabled}
                  onChange={(ssgiEnabled) => updatePostProcessing({ ssgiEnabled })}
                />
                <RangeControl
                  label="Bounce-light strength"
                  value={postProcessing.ssgiIntensity}
                  min={0}
                  max={0.75}
                  step={0.01}
                  disabled={!postProcessing.enabled || !postProcessing.ssgiEnabled}
                  formatValue={(value) => `${Math.round(value * 100)}%`}
                  onChange={(ssgiIntensity) => updatePostProcessing({ ssgiIntensity })}
                />
                <ToggleControl
                  label="Ambient shadow (SSAO)"
                  description="Soft, denoised contact shading around edges and corners."
                  checked={postProcessing.ssaoEnabled}
                  disabled={!postProcessing.enabled}
                  onChange={(ssaoEnabled) => updatePostProcessing({ ssaoEnabled })}
                />
                <RangeControl
                  label="Ambient shadow strength"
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
                  description="A restrained glow around only the brightest highlights."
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
                      ? 'Soft, depth-aware light shafts from the sun.'
                      : 'Turn direct sunlight on to render light shafts.'
                  }
                  checked={postProcessing.volumetricEnabled}
                  disabled={!postProcessing.enabled || !lighting.sunEnabled}
                  onChange={(volumetricEnabled) => updatePostProcessing({ volumetricEnabled })}
                />
                <RangeControl
                  label="Ray strength"
                  value={postProcessing.volumetricIntensity}
                  min={0.05}
                  max={0.6}
                  step={0.01}
                  disabled={!postProcessing.enabled || !postProcessing.volumetricEnabled || !lighting.sunEnabled}
                  formatValue={(value) => `${Math.round(value * 100)}%`}
                  onChange={(volumetricIntensity) => updatePostProcessing({ volumetricIntensity })}
                />
                <ToggleControl
                  label="Edge smoothing"
                  description="Stable SMAA over native multisample antialiasing."
                  checked={postProcessing.antialiasingEnabled}
                  disabled={!postProcessing.enabled}
                  onChange={(antialiasingEnabled) => updatePostProcessing({ antialiasingEnabled })}
                />
                <ToggleControl
                  label="Sharpening"
                  description="Contrast-adaptive detail recovery without adding grain."
                  checked={postProcessing.sharpenEnabled}
                  disabled={!postProcessing.enabled}
                  onChange={(sharpenEnabled) => updatePostProcessing({ sharpenEnabled })}
                />
                <RangeControl
                  label="Sharpness"
                  value={postProcessing.sharpenStrength}
                  min={0}
                  max={1}
                  step={0.01}
                  disabled={!postProcessing.enabled || !postProcessing.sharpenEnabled}
                  formatValue={(value) => `${Math.round(value * 100)}%`}
                  onChange={(sharpenStrength) => updatePostProcessing({ sharpenStrength })}
                />
              </section>

              <section className="render-section render-image-section">
                <SectionHeading icon="image" kicker="Image" title="Final output" />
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
                <SceneIcon name="reset" />
                <span>Reset defaults</span>
              </button>
              <span className={isApplying ? 'render-applying' : undefined}>
                {isApplying && <span className="render-inline-spinner" aria-hidden="true" />}
                {isApplying ? 'Applying…' : 'Updates instantly'}
              </span>
            </footer>
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
}
