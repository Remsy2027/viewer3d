import { ImageResponse } from 'next/og';

export const size = {
  width: 64,
  height: 64,
};

export const contentType = 'image/png';

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          border: '2px solid rgba(255,255,255,0.35)',
          borderRadius: 18,
          background: 'linear-gradient(135deg, #dbeafe 0%, #7dd3fc 52%, #818cf8 100%)',
          color: '#071018',
          fontSize: 30,
          fontWeight: 800,
          letterSpacing: '-0.08em',
        }}
      >
        V
      </div>
    ),
    size,
  );
}
