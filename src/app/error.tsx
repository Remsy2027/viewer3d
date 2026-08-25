'use client';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="route-fallback">
      <div className="route-fallback-mark" aria-hidden="true">
        V
      </div>
      <p className="route-fallback-kicker">Renderer interrupted</p>
      <h1>Something went wrong</h1>
      <p>The viewer hit an unexpected problem. Your local model was not uploaded anywhere.</p>
      <button type="button" onClick={reset}>
        Restart viewer
      </button>
    </main>
  );
}
