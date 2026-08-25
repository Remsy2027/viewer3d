import type { Metadata, Viewport } from 'next';
import { Geist } from 'next/font/google';
import './globals.css';

const geist = Geist({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-geist',
});

const title = 'Viewport — Interactive 3D Model Viewer';
const description =
  'Open GLB and self-contained glTF models in a fast, private browser-based viewer with physically based lighting, realtime GI, wireframe mode, and Draco support.';

function getMetadataBase(): URL {
  const deploymentUrl =
    process.env.NEXT_PUBLIC_SITE_URL ??
    process.env.VERCEL_PROJECT_PRODUCTION_URL ??
    process.env.VERCEL_URL;

  if (!deploymentUrl) return new URL('http://localhost:3000');
  return new URL(deploymentUrl.startsWith('http') ? deploymentUrl : `https://${deploymentUrl}`);
}

export const metadata: Metadata = {
  metadataBase: getMetadataBase(),
  title,
  description,
  applicationName: 'Viewport',
  category: 'technology',
  keywords: [
    '3D model viewer',
    'GLB viewer',
    'glTF viewer',
    'Three.js',
    'WebGL',
    'Draco',
  ],
  formatDetection: {
    address: false,
    email: false,
    telephone: false,
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title,
    description,
    type: 'website',
    siteName: 'Viewport',
    images: [
      {
        url: '/og.png',
        width: 1731,
        height: 909,
        alt: 'Viewport interactive 3D model viewer',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
    images: ['/og.png'],
  },
};

export const viewport: Viewport = {
  themeColor: '#07090d',
  colorScheme: 'dark',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={geist.variable}>
      <body>{children}</body>
    </html>
  );
}
