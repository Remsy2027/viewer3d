'use client';

import { motion } from 'framer-motion';

interface ViewerControlsProps {
  wireframe: boolean;
  autoRotate: boolean;
  isFullscreen: boolean;
  fullscreenSupported: boolean;
  isDefaultModel: boolean;
  isModelReady: boolean;
  isPreparing: boolean;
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
  wireframe,
  autoRotate,
  isFullscreen,
  fullscreenSupported,
  isDefaultModel,
  isModelReady,
  isPreparing,
  onToggleWireframe,
  onToggleAutoRotate,
  onResetCamera,
  onUploadNew,
  onUseSample,
  onToggleFullscreen,
  fileName,
  fileSize,
}: ViewerControlsProps) {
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

      <motion.nav
        className="viewer-toolbar"
        aria-label="Viewer controls"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.25 }}
      >
        <button
          type="button"
          className={`ctrl-btn ${wireframe ? 'active' : ''}`}
          onClick={onToggleWireframe}
          aria-label="Toggle wireframe"
          aria-pressed={wireframe}
          aria-keyshortcuts="W"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m12 2.8 8 4.6v9.2l-8 4.6-8-4.6V7.4l8-4.6Z" />
            <path d="m4.3 7.6 7.7 4.5 7.7-4.5M12 12.1v9" />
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
            <path d="M20.5 8A9 9 0 1 0 21 15" />
            <path d="M21 3v5h-5" />
            <path d="m12 7 4 2.2v4.6L12 16l-4-2.2V9.2L12 7Z" />
            <path d="m8.2 9.3 3.8 2.2 3.8-2.2M12 11.5V16" />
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
            <path d="M8 3H3v5M16 3h5v5M21 16v5h-5M8 21H3v-5" />
            <rect x="8" y="8" width="8" height="8" rx="1.5" />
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
