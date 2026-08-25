'use client';

import { type CSSProperties, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { EnvironmentPreset } from '@/lib/viewerConfig';

interface EnvironmentOption {
  id: EnvironmentPreset;
  label: string;
  color: string;
}

interface ViewerControlsProps {
  envPreset: EnvironmentPreset;
  envOptions: readonly EnvironmentOption[];
  wireframe: boolean;
  autoRotate: boolean;
  showEnvSelector: boolean;
  isFullscreen: boolean;
  fullscreenSupported: boolean;
  isDefaultModel: boolean;
  isModelReady: boolean;
  isPreparing: boolean;
  onEnvChange: (preset: EnvironmentPreset) => void;
  onToggleEnvSelector: () => void;
  onCloseEnvSelector: () => void;
  onToggleWireframe: () => void;
  onToggleAutoRotate: () => void;
  onResetCamera: () => void;
  onUploadNew: () => void;
  onUseSample: () => void;
  onToggleFullscreen: () => void;
  fileName: string;
  fileSize: string;
}

export default function ViewerControls({
  envPreset,
  envOptions,
  wireframe,
  autoRotate,
  showEnvSelector,
  isFullscreen,
  fullscreenSupported,
  isDefaultModel,
  isModelReady,
  isPreparing,
  onEnvChange,
  onToggleEnvSelector,
  onCloseEnvSelector,
  onToggleWireframe,
  onToggleAutoRotate,
  onResetCamera,
  onUploadNew,
  onUseSample,
  onToggleFullscreen,
  fileName,
  fileSize,
}: ViewerControlsProps) {
  const environmentPanelRef = useRef<HTMLDivElement>(null);
  const environmentButtonRef = useRef<HTMLButtonElement>(null);
  const activeEnvironment = envOptions.find((option) => option.id === envPreset);

  useEffect(() => {
    if (!showEnvSelector) return;

    const frame = window.requestAnimationFrame(() => {
      environmentPanelRef.current
        ?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')
        ?.focus();
    });

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (
        !environmentPanelRef.current?.contains(target) &&
        !environmentButtonRef.current?.contains(target)
      ) {
        onCloseEnvSelector();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      onCloseEnvSelector();
      environmentButtonRef.current?.focus();
    };

    document.addEventListener('pointerdown', handlePointerDown, true);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener('pointerdown', handlePointerDown, true);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onCloseEnvSelector, showEnvSelector]);

  return (
    <div className="viewer-overlay">
      <motion.header
        className="viewer-top-bar"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.15 }}
      >
        <div className="viewer-brand" aria-label="Viewport 3D model viewer">
          <div className="viewer-brand-mark" aria-hidden="true">
            V
          </div>
          <div className="viewer-brand-copy">
            <span className="viewer-brand-text">Viewport</span>
            <span className="viewer-model-name" title={fileName}>
              {fileName}
            </span>
          </div>
        </div>

        <div className="viewer-top-actions" aria-label="File and display controls">
          {!isDefaultModel && (
            <button
              type="button"
              className="text-btn"
              onClick={onUseSample}
              disabled={isPreparing}
            >
              Sample model
            </button>
          )}

          <button
            type="button"
            className="ctrl-btn"
            onClick={onUploadNew}
            disabled={isPreparing}
            aria-label={isPreparing ? 'Checking selected model' : 'Upload a new model'}
            aria-keyshortcuts="U"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
            <span className="ctrl-btn-label">Upload · U</span>
          </button>

          <button
            type="button"
            className={`ctrl-btn ${isFullscreen ? 'active' : ''}`}
            onClick={onToggleFullscreen}
            disabled={!fullscreenSupported}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            aria-pressed={isFullscreen}
            aria-keyshortcuts="F"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <polyline points="15 3 21 3 21 9" />
              <polyline points="9 21 3 21 3 15" />
              <line x1="21" y1="3" x2="14" y2="10" />
              <line x1="3" y1="21" x2="10" y2="14" />
            </svg>
            <span className="ctrl-btn-label">
              {isFullscreen ? 'Exit fullscreen' : 'Fullscreen · F'}
            </span>
          </button>
        </div>
      </motion.header>

      <AnimatePresence>
        {showEnvSelector && (
          <motion.section
            id="environment-panel"
            ref={environmentPanelRef}
            className="env-selector"
            aria-label="Lighting environment"
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.18 }}
          >
            <div className="env-selector-header">
              <div>
                <span className="env-selector-title">Environment</span>
                <span className="env-selector-current">{activeEnvironment?.label}</span>
              </div>
              <button
                type="button"
                className="env-close"
                onClick={() => {
                  onCloseEnvSelector();
                  environmentButtonRef.current?.focus();
                }}
              >
                Close
              </button>
            </div>

            <div className="env-options" role="group" aria-label="Environment presets">
              {envOptions.map((environment) => (
                <button
                  type="button"
                  key={environment.id}
                  className={`env-option ${envPreset === environment.id ? 'active' : ''}`}
                  onClick={() => onEnvChange(environment.id)}
                  aria-pressed={envPreset === environment.id}
                  style={{ '--env-color': environment.color } as CSSProperties}
                >
                  <span className="env-option-dot" aria-hidden="true" />
                  {environment.label}
                </button>
              ))}
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      <motion.nav
        className="viewer-toolbar"
        aria-label="Viewer controls"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.25 }}
      >
        <button
          ref={environmentButtonRef}
          type="button"
          className={`ctrl-btn ${showEnvSelector ? 'active' : ''}`}
          onClick={onToggleEnvSelector}
          aria-label="Choose lighting environment"
          aria-expanded={showEnvSelector}
          aria-controls="environment-panel"
          aria-keyshortcuts="E"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="5" />
            <line x1="12" y1="1" x2="12" y2="3" />
            <line x1="12" y1="21" x2="12" y2="23" />
            <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
            <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
            <line x1="1" y1="12" x2="3" y2="12" />
            <line x1="21" y1="12" x2="23" y2="12" />
            <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
            <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
          </svg>
          <span className="ctrl-btn-label">Environment · E</span>
        </button>

        <button
          type="button"
          className={`ctrl-btn ${wireframe ? 'active' : ''}`}
          onClick={onToggleWireframe}
          aria-label="Toggle wireframe"
          aria-pressed={wireframe}
          aria-keyshortcuts="W"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
            <line x1="3" y1="9" x2="21" y2="9" />
            <line x1="3" y1="15" x2="21" y2="15" />
            <line x1="9" y1="3" x2="9" y2="21" />
            <line x1="15" y1="3" x2="15" y2="21" />
          </svg>
          <span className="ctrl-btn-label">Wireframe · W</span>
        </button>

        <div className="toolbar-separator" aria-hidden="true" />

        <button
          type="button"
          className={`ctrl-btn ${autoRotate ? 'active' : ''}`}
          onClick={onToggleAutoRotate}
          aria-label="Toggle auto-rotate"
          aria-pressed={autoRotate}
          aria-keyshortcuts="Space"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <polyline points="23 4 23 10 17 10" />
            <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
          </svg>
          <span className="ctrl-btn-label">Auto-rotate · Space</span>
        </button>

        <button
          type="button"
          className="ctrl-btn"
          onClick={onResetCamera}
          aria-label="Fit model in view"
          aria-keyshortcuts="R"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M1 4v6h6" />
            <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
          </svg>
          <span className="ctrl-btn-label">Fit view · R</span>
        </button>
      </motion.nav>

      <motion.div
        className="viewer-gesture-hint"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.7 }}
      >
        <span className="desktop-hint">Drag to orbit · Scroll to zoom · Right-drag to pan</span>
        <span className="touch-hint">Drag to orbit · Pinch to zoom</span>
      </motion.div>

      <motion.div
        className="file-info"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.45 }}
        aria-live="polite"
      >
        <div
          className={`file-info-dot ${isModelReady ? 'ready' : 'loading'}`}
          aria-hidden="true"
        />
        <span className="file-info-name" title={fileName}>
          {fileName}
        </span>
        <span className="file-info-size">{isPreparing ? 'Checking…' : fileSize}</span>
        <span className="sr-only">
          {isModelReady ? 'Model ready' : 'Model loading'}
        </span>
      </motion.div>
    </div>
  );
}
