import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="route-fallback">
      <div className="route-fallback-mark" aria-hidden="true">
        404
      </div>
      <p className="route-fallback-kicker">Page not found</p>
      <h1>There’s nothing to render here</h1>
      <p>The page you requested does not exist.</p>
      <Link href="/">Return to the viewer</Link>
    </main>
  );
}
