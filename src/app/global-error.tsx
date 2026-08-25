'use client';

import './globals.css';

export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <html lang="en">
      <body>
        <main className="route-fallback">
          <div className="route-fallback-mark" aria-hidden="true">
            V
          </div>
          <p className="route-fallback-kicker">Viewport</p>
          <h1>The viewer could not start</h1>
          <p>Refresh the renderer and try opening your model again.</p>
          <button type="button" onClick={reset}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
