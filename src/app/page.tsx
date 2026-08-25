'use client';

import {
  type ChangeEvent,
  type DragEvent,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import dynamic from 'next/dynamic';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { useGLTF, useProgress } from '@react-three/drei';
import RenderingControls from '@/components/ui/RenderingControls';
import ViewerControls from '@/components/ui/ViewerControls';
import { formatFileSize, validateModelFile } from '@/lib/modelFiles';
import {
  DEFAULT_LIGHTING_SETTINGS,
  DEFAULT_POST_PROCESSING_SETTINGS,
  type LightingSettings,
  type PostProcessingSettings,
} from '@/lib/sceneSettings';
import { DEFAULT_MODEL, DEFAULT_MODEL_NAME } from '@/lib/viewerConfig';

const Scene = dynamic(() => import('@/components/Scene'), {
  ssr: false,
  loading: () => (
    <div className="progress-overlay" role="status" aria-live="polite">
      <div className="progress-orbit" aria-hidden="true" />
      <div className="progress-copy">
        <strong>Starting the 3D renderer</strong>
        <span>This can take a moment on the first visit.</span>
      </div>
    </div>
  ),
});

interface Notice {
  id: number;
  message: string;
  tone: 'error' | 'info' | 'success';
}

interface ViewerActivity {
  id: number;
  label: string;
  detail: string;
  startedAt: number;
  renderRevision?: number;
}

const MIN_ACTIVITY_DURATION_MS = 420;
const ACTIVITY_TIMEOUT_MS = 8000;

const QUALITY_LABELS: Record<PostProcessingSettings['qualityPreset'], string> = {
  performance: 'Performance',
  smooth: 'Smooth',
  cinematic: 'Cinematic',
  custom: 'Custom',
};

function describeLightingActivity(
  current: LightingSettings,
  next: LightingSettings,
): Pick<ViewerActivity, 'label' | 'detail'> {
  if (current.mode !== next.mode) {
    return {
      label: `Switching to ${next.mode} lighting`,
      detail: 'Updating the environment, lights and shadows.',
    };
  }

  if (current.sunEnabled !== next.sunEnabled) {
    return {
      label: next.sunEnabled ? 'Turning sunlight on' : 'Turning sunlight off',
      detail: 'Updating direct light and volumetric effects.',
    };
  }

  if (
    current.sunAzimuth !== next.sunAzimuth ||
    current.sunElevation !== next.sunElevation
  ) {
    return {
      label: 'Moving the sunlight',
      detail: 'Recalculating light direction and shadows.',
    };
  }

  return {
    label: 'Adjusting the sunlight',
    detail: 'Updating scene illumination.',
  };
}

function describePostProcessingActivity(
  current: PostProcessingSettings,
  next: PostProcessingSettings,
): Pick<ViewerActivity, 'label' | 'detail'> {
  if (
    current.qualityPreset !== next.qualityPreset &&
    next.qualityPreset !== 'custom'
  ) {
    return {
      label: `Applying ${QUALITY_LABELS[next.qualityPreset]} quality`,
      detail: 'Preparing the real-time rendering pipeline.',
    };
  }

  const pipelineChanged =
    current.enabled !== next.enabled ||
    current.ssgiEnabled !== next.ssgiEnabled ||
    current.ssaoEnabled !== next.ssaoEnabled ||
    current.bloomEnabled !== next.bloomEnabled ||
    current.volumetricEnabled !== next.volumetricEnabled ||
    current.antialiasingEnabled !== next.antialiasingEnabled ||
    current.sharpenEnabled !== next.sharpenEnabled;

  if (pipelineChanged) {
    return {
      label: 'Rebuilding visual effects',
      detail: 'Compiling the updated GPU effect pipeline.',
    };
  }

  if (current.exposure !== next.exposure) {
    return {
      label: 'Adjusting exposure',
      detail: 'Updating the final tone-mapped image.',
    };
  }

  return {
    label: 'Tuning visual effects',
    detail: 'Applying the latest render settings.',
  };
}

function isObjectUrl(url: string): boolean {
  return url.startsWith('blob:');
}

function isFileDrag(event: DragEvent<HTMLElement>): boolean {
  return Array.from(event.dataTransfer.types).includes('Files');
}

function subscribeToFullscreenSupport() {
  return () => undefined;
}

function getFullscreenSupportSnapshot() {
  return document.fullscreenEnabled;
}

function getFullscreenSupportServerSnapshot() {
  return true;
}

function LoadingOverlay({
  isPreparing,
  isModelReady,
  activity,
}: {
  isPreparing: boolean;
  isModelReady: boolean;
  activity: ViewerActivity | null;
}) {
  const { active, progress } = useProgress();
  const isModelPending = !isModelReady;
  const isAssetLoading = isPreparing || active || isModelPending;
  const isVisible = isAssetLoading || activity !== null;
  const percentage = Number.isFinite(progress)
    ? Math.max(0, Math.min(100, Math.round(progress)))
    : 0;
  const isFullScreen = isModelPending;
  const title = isPreparing
    ? 'Checking model'
    : active
      ? 'Loading 3D assets'
      : isModelPending
        ? 'Preparing 3D scene'
      : activity?.label;
  const detail = isPreparing
    ? 'Validating the file before it opens.'
    : active
      ? `${percentage}% complete`
      : isModelPending
        ? 'Loading the model and preparing the renderer.'
      : activity?.detail;

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          className={`progress-overlay ${isFullScreen ? '' : 'compact'}`}
          role="status"
          aria-live="polite"
          aria-atomic="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          <div className="progress-orbit" aria-hidden="true" />
          <div className="progress-copy">
            <strong>{title}</strong>
            <span>{detail}</span>
          </div>
          {active && (
            <div className="progress-bar-track" aria-hidden="true">
              <div className="progress-bar-fill" style={{ width: `${percentage}%` }} />
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function Home() {
  const [modelUrl, setModelUrl] = useState(DEFAULT_MODEL);
  const [modelVersion, setModelVersion] = useState(0);
  const [fileName, setFileName] = useState(DEFAULT_MODEL_NAME);
  const [fileSize, setFileSize] = useState('7.7 MB · Sample');
  const [lightingSettings, setLightingSettings] = useState<LightingSettings>(
    DEFAULT_LIGHTING_SETTINGS,
  );
  const [postProcessingSettings, setPostProcessingSettings] =
    useState<PostProcessingSettings>(DEFAULT_POST_PROCESSING_SETTINGS);
  const [wireframe, setWireframe] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isPreparing, setIsPreparing] = useState(false);
  const [isModelReady, setIsModelReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [resetVersion, setResetVersion] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [renderRevision, setRenderRevision] = useState(0);
  const [activity, setActivity] = useState<ViewerActivity | null>(null);
  const fullscreenSupported = useSyncExternalStore(
    subscribeToFullscreenSupport,
    getFullscreenSupportSnapshot,
    getFullscreenSupportServerSnapshot,
  );

  const appRef = useRef<HTMLElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const errorActionRef = useRef<HTMLButtonElement>(null);
  const dragCounter = useRef(0);
  const validationRequest = useRef(0);
  const objectUrls = useRef(new Set<string>());
  const loadedObjectUrl = useRef<string | null>(null);
  const activitySequence = useRef(0);
  const renderRevisionRef = useRef(0);
  const activityRef = useRef<ViewerActivity | null>(null);
  const activityTimer = useRef<number | null>(null);

  const showNotice = useCallback(
    (message: string, tone: Notice['tone'] = 'info') => {
      setNotice({ id: Date.now(), message, tone });
    },
    [],
  );

  const startActivity = useCallback(
    (label: string, detail: string, nextRenderRevision?: number) => {
      if (activityTimer.current !== null) {
        window.clearTimeout(activityTimer.current);
      }

      const nextActivity: ViewerActivity = {
        id: ++activitySequence.current,
        label,
        detail,
        startedAt: Date.now(),
        renderRevision: nextRenderRevision,
      };

      activityRef.current = nextActivity;
      setActivity(nextActivity);
      activityTimer.current = window.setTimeout(() => {
        if (activityRef.current?.id !== nextActivity.id) return;
        activityRef.current = null;
        setActivity(null);
        activityTimer.current = null;
      }, ACTIVITY_TIMEOUT_MS);

      return nextActivity.id;
    },
    [],
  );

  const finishActivity = useCallback((activityId: number) => {
    const current = activityRef.current;
    if (!current || current.id !== activityId) return;

    if (activityTimer.current !== null) {
      window.clearTimeout(activityTimer.current);
    }

    const elapsed = Date.now() - current.startedAt;
    const remaining = Math.max(0, MIN_ACTIVITY_DURATION_MS - elapsed);

    activityTimer.current = window.setTimeout(() => {
      if (activityRef.current?.id !== activityId) return;
      activityRef.current = null;
      setActivity(null);
      activityTimer.current = null;
    }, remaining);
  }, []);

  const beginRenderActivity = useCallback(
    ({ label, detail }: Pick<ViewerActivity, 'label' | 'detail'>) => {
      const revision = ++renderRevisionRef.current;
      startActivity(label, detail, revision);
      setRenderRevision(revision);
    },
    [startActivity],
  );

  const handleRenderSettled = useCallback(
    (settledRevision: number) => {
      const current = activityRef.current;
      if (current?.renderRevision !== settledRevision) return;
      finishActivity(current.id);
    },
    [finishActivity],
  );

  const releaseObjectUrl = useCallback((url: string) => {
    if (!isObjectUrl(url) || !objectUrls.current.has(url)) return;

    useGLTF.clear(url);
    URL.revokeObjectURL(url);
    objectUrls.current.delete(url);
  }, []);

  const openFilePicker = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const processFile = useCallback(
    async (file: File) => {
      const requestId = ++validationRequest.current;
      setIsPreparing(true);

      try {
        await validateModelFile(file);
        if (requestId !== validationRequest.current) return;

        const nextUrl = URL.createObjectURL(file);
        objectUrls.current.add(nextUrl);

        setModelUrl(nextUrl);
        setModelVersion((version) => version + 1);
        setFileName(file.name);
      setFileSize(formatFileSize(file.size));
      setLoadError(null);
      setIsModelReady(false);
      } catch (error) {
        if (requestId !== validationRequest.current) return;
        showNotice(
          error instanceof Error ? error.message : 'The selected model could not be opened.',
          'error',
        );
      } finally {
        if (requestId === validationRequest.current) setIsPreparing(false);
      }
    },
    [showNotice],
  );

  const handleFileInputChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (file) void processFile(file);
      event.target.value = '';
    },
    [processFile],
  );

  const handleDragEnter = useCallback((event: DragEvent<HTMLElement>) => {
    if (!isFileDrag(event)) return;
    event.preventDefault();
    event.stopPropagation();
    dragCounter.current += 1;
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((event: DragEvent<HTMLElement>) => {
    if (!isFileDrag(event)) return;
    event.preventDefault();
    event.stopPropagation();
    dragCounter.current = Math.max(0, dragCounter.current - 1);
    if (dragCounter.current === 0) setIsDragOver(false);
  }, []);

  const handleDragOver = useCallback((event: DragEvent<HTMLElement>) => {
    if (!isFileDrag(event)) return;
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = 'copy';
  }, []);

  const handleDrop = useCallback(
    (event: DragEvent<HTMLElement>) => {
      if (!isFileDrag(event)) return;
      event.preventDefault();
      event.stopPropagation();
      setIsDragOver(false);
      dragCounter.current = 0;

      if (event.dataTransfer.files.length > 1) {
        showNotice('Drop one model at a time. For multi-file glTF assets, export a GLB.', 'error');
        return;
      }

      const file = event.dataTransfer.files[0];
      if (file) void processFile(file);
    },
    [processFile, showNotice],
  );

  const handleModelReady = useCallback(
    (readyUrl: string) => {
      if (readyUrl !== modelUrl) return;

      setIsModelReady(true);
      setLoadError(null);

      const previousUrl = loadedObjectUrl.current;
      if (previousUrl && previousUrl !== readyUrl) releaseObjectUrl(previousUrl);
      loadedObjectUrl.current = isObjectUrl(readyUrl) ? readyUrl : null;
    },
    [modelUrl, releaseObjectUrl],
  );

  const handleModelError = useCallback(
    (failedUrl: string) => {
      if (failedUrl !== modelUrl) return;

      setIsModelReady(true);
      setLoadError(
        isObjectUrl(failedUrl)
          ? 'The file passed the initial checks, but its 3D data could not be decoded. Try exporting it again as glTF 2.0 GLB.'
          : 'The sample model could not be loaded. Check your connection and try again.',
      );

      if (isObjectUrl(failedUrl)) {
        releaseObjectUrl(failedUrl);
        if (loadedObjectUrl.current === failedUrl) loadedObjectUrl.current = null;
      } else {
        useGLTF.clear(failedUrl);
      }
    },
    [modelUrl, releaseObjectUrl],
  );

  const handleUseSample = useCallback(() => {
    setModelUrl(DEFAULT_MODEL);
    setModelVersion((version) => version + 1);
    setFileName(DEFAULT_MODEL_NAME);
    setFileSize('7.7 MB · Sample');
    setLoadError(null);
    setIsModelReady(false);
  }, []);

  const handleRetry = useCallback(() => {
    useGLTF.clear(modelUrl);
    setLoadError(null);
    setIsModelReady(false);
    setModelVersion((version) => version + 1);
  }, [modelUrl]);

  const handleToggleFullscreen = useCallback(async () => {
    if (!document.fullscreenEnabled || !appRef.current) {
      showNotice('Fullscreen is not available in this browser.', 'error');
      return;
    }

    const isExiting = document.fullscreenElement === appRef.current;
    const activityId = startActivity(
      isExiting ? 'Leaving fullscreen' : 'Entering fullscreen',
      'Waiting for the browser to update the display.',
    );

    try {
      if (isExiting) {
        await document.exitFullscreen();
      } else {
        await appRef.current.requestFullscreen();
      }
    } catch {
      showNotice('The browser blocked fullscreen mode. Try again from the toolbar.', 'error');
    } finally {
      finishActivity(activityId);
    }
  }, [finishActivity, showNotice, startActivity]);

  const handleCanvasPointerDown = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    if ((event.target as HTMLElement).tagName === 'CANVAS') {
      appRef.current?.focus({ preventScroll: true });
    }
  }, []);

  const handleInteractionStart = useCallback(() => {
    setAutoRotate((enabled) => (enabled ? false : enabled));
  }, []);

  const handleEnvironmentError = useCallback(() => {
    showNotice(
      'brown_photostudio_02_4k.hdr could not be loaded. Direct lighting remains active.',
      'info',
    );
  }, [showNotice]);

  const handleContextLost = useCallback(() => {
    showNotice('The graphics renderer paused. Waiting for it to recover…', 'error');
  }, [showNotice]);

  const handleContextRestored = useCallback(() => {
    showNotice('The graphics renderer recovered.', 'success');
  }, [showNotice]);

  const handleLightingSettingsChange = useCallback(
    (settings: LightingSettings) => {
      beginRenderActivity(describeLightingActivity(lightingSettings, settings));
      setLightingSettings(settings);
    },
    [beginRenderActivity, lightingSettings],
  );

  const handlePostProcessingSettingsChange = useCallback(
    (settings: PostProcessingSettings) => {
      beginRenderActivity(
        describePostProcessingActivity(postProcessingSettings, settings),
      );
      setPostProcessingSettings(settings);
    },
    [beginRenderActivity, postProcessingSettings],
  );

  const handleToggleWireframe = useCallback(() => {
    beginRenderActivity({
      label: wireframe ? 'Restoring shaded materials' : 'Applying wireframe view',
      detail: 'Updating model materials on the GPU.',
    });
    setWireframe((enabled) => !enabled);
  }, [beginRenderActivity, wireframe]);

  const handleToggleAutoRotate = useCallback(() => {
    setAutoRotate((enabled) => !enabled);
  }, []);

  const handleResetCamera = useCallback(() => {
    beginRenderActivity({
      label: 'Fitting the model in view',
      detail: 'Recalculating the camera position and framing.',
    });
    setResetVersion((version) => version + 1);
  }, [beginRenderActivity]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === appRef.current);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(null), 6000);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  useEffect(() => {
    if (loadError) errorActionRef.current?.focus();
  }, [loadError]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (
        event.target instanceof HTMLElement &&
        event.target.closest('button, input, select, textarea, a, [contenteditable="true"]')
      ) {
        return;
      }

      switch (event.key.toLowerCase()) {
        case 'u':
          event.preventDefault();
          openFilePicker();
          break;
        case 'f':
          event.preventDefault();
          void handleToggleFullscreen();
          break;
        case 'w':
          event.preventDefault();
          handleToggleWireframe();
          break;
        case 'r':
          event.preventDefault();
          handleResetCamera();
          break;
        case ' ':
          event.preventDefault();
          setAutoRotate((enabled) => !enabled);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    handleResetCamera,
    handleToggleFullscreen,
    handleToggleWireframe,
    openFilePicker,
  ]);

  useEffect(() => {
    const urls = objectUrls.current;
    return () => {
      urls.forEach((url) => {
        useGLTF.clear(url);
        URL.revokeObjectURL(url);
      });
      urls.clear();
    };
  }, []);

  useEffect(
    () => () => {
      if (activityTimer.current !== null) {
        window.clearTimeout(activityTimer.current);
      }
    },
    [],
  );

  return (
    <MotionConfig reducedMotion="user">
      <main
        ref={appRef}
        className="app"
        tabIndex={-1}
        aria-busy={!isModelReady || isPreparing || activity !== null}
        onPointerDown={handleCanvasPointerDown}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        <h1 className="sr-only">Viewport interactive 3D model viewer</h1>

        <input
          ref={fileInputRef}
          type="file"
          accept=".glb,.gltf,model/gltf-binary,model/gltf+json"
          className="upload-hidden-input"
          aria-label="Choose a 3D model"
          tabIndex={-1}
          onChange={handleFileInputChange}
        />

        <AnimatePresence>
          {notice && (
            <motion.div
              key={notice.id}
              className={`notice-toast ${notice.tone}`}
              role={notice.tone === 'error' ? 'alert' : 'status'}
              initial={{ opacity: 0, y: -10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
            >
              <span>{notice.message}</span>
              <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss message">
                Close
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {isDragOver && (
            <motion.div
              className="drag-overlay"
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <div className="drag-card">
                <div className="drag-card-mark">3D</div>
                <strong>Drop to open model</strong>
                <span>GLB or self-contained glTF · processed locally</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <LoadingOverlay
          isPreparing={isPreparing}
          isModelReady={isModelReady}
          activity={activity}
        />

        <div className="canvas-container">
          <Scene
            modelUrl={modelUrl}
            modelVersion={modelVersion}
            renderRevision={renderRevision}
            lightingSettings={lightingSettings}
            postProcessingSettings={postProcessingSettings}
            wireframe={wireframe}
            autoRotate={autoRotate}
            resetVersion={resetVersion}
            onModelReady={handleModelReady}
            onModelError={handleModelError}
            onEnvironmentError={handleEnvironmentError}
            onInteractionStart={handleInteractionStart}
            onContextLost={handleContextLost}
            onContextRestored={handleContextRestored}
            onRenderSettled={handleRenderSettled}
          />
        </div>

        <AnimatePresence>
          {loadError && (
            <motion.section
              className="viewer-error-card"
              role="alert"
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
            >
              <span className="viewer-error-kicker">Model unavailable</span>
              <h2>We couldn’t display this model</h2>
              <p>{loadError}</p>
              <div className="viewer-error-actions">
                {isObjectUrl(modelUrl) ? (
                  <button ref={errorActionRef} type="button" onClick={openFilePicker}>
                    Choose another file
                  </button>
                ) : (
                  <button ref={errorActionRef} type="button" onClick={handleRetry}>
                    Try again
                  </button>
                )}
                {modelUrl !== DEFAULT_MODEL && (
                  <button type="button" className="secondary" onClick={handleUseSample}>
                    Open sample
                  </button>
                )}
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        <ViewerControls
          wireframe={wireframe}
          autoRotate={autoRotate}
          isFullscreen={isFullscreen}
          fullscreenSupported={fullscreenSupported}
          isDefaultModel={modelUrl === DEFAULT_MODEL}
          isModelReady={isModelReady}
          isPreparing={isPreparing}
          onToggleWireframe={handleToggleWireframe}
          onToggleAutoRotate={handleToggleAutoRotate}
          onResetCamera={handleResetCamera}
          onUploadNew={openFilePicker}
          onUseSample={handleUseSample}
          onToggleFullscreen={() => void handleToggleFullscreen()}
          fileName={fileName}
          fileSize={fileSize}
        />

        <RenderingControls
          lighting={lightingSettings}
          postProcessing={postProcessingSettings}
          isApplying={activity?.renderRevision !== undefined}
          onLightingChange={handleLightingSettingsChange}
          onPostProcessingChange={handlePostProcessingSettingsChange}
        />
      </main>
    </MotionConfig>
  );
}
