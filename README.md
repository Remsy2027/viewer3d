# Viewport

Viewport is a responsive, browser-based glTF 2.0 model viewer built with Next.js, React Three Fiber, Drei, and Three.js. Models selected from disk stay in the browser and are never uploaded to a server.

## Features

- GLB and self-contained JSON glTF validation before rendering
- Local Draco decoder assets with no decoder CDN dependency
- Automatic camera fitting, orbit/pan/zoom controls, and animation playback
- Environment presets, wireframe mode, fullscreen mode, and keyboard shortcuts
- Safe recovery for invalid models, failed environments, and WebGL context loss
- Responsive touch controls, reduced-motion support, and accessible control labels

## Local development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Production

Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SITE_URL` to the final public origin. This is used only to generate absolute social-preview URLs.

```bash
npm run lint
npm run build
npm run start
```

## Supported files

- `.glb`: glTF 2.0 binary files up to 200 MB
- `.gltf`: self-contained glTF 2.0 JSON files up to 25 MB

JSON glTF files that reference separate `.bin` or texture files should be exported as a single GLB before opening them in Viewport.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `U` | Choose a model |
| `E` | Open environment controls |
| `W` | Toggle wireframe |
| `R` | Fit the model in view |
| `Space` | Toggle auto-rotate |
| `F` | Toggle fullscreen |
