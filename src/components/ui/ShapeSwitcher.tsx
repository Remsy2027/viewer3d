'use client';

import { motion } from 'framer-motion';

interface ShapeSwitcherProps {
  activeShape: string;
  onShapeChange: (shape: string) => void;
}

const shapes = [
  { id: 'torusKnot', name: 'Knot', icon: '🔮' },
  { id: 'sphere', name: 'Sphere', icon: '🌐' },
  { id: 'cube', name: 'Cube', icon: '📦' },
  { id: 'torus', name: 'Torus', icon: '💍' },
  { id: 'octahedron', name: 'Octa', icon: '💠' },
  { id: 'icosahedron', name: 'Icosa', icon: '⬡' },
];

export default function ShapeSwitcher({
  activeShape,
  onShapeChange,
}: ShapeSwitcherProps) {
  return (
    <motion.div
      className="control-section glass-panel"
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5, delay: 0.5 }}
      style={{
        position: 'absolute',
        left: 'var(--space-xl)',
        top: '50%',
        transform: 'translateY(-50%)',
        minWidth: '130px',
        maxWidth: '140px',
      }}
    >
      <div className="control-section-title">
        <span className="icon">▲</span> Shape
      </div>
      <div className="shape-grid">
        {shapes.map((s) => (
          <button
            key={s.id}
            className={`shape-btn ${activeShape === s.id ? 'active' : ''}`}
            onClick={() => onShapeChange(s.id)}
          >
            <span className="shape-icon">{s.icon}</span>
            {s.name}
          </button>
        ))}
      </div>
    </motion.div>
  );
}
