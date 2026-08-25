'use client';

import { motion } from 'framer-motion';

interface HeaderProps {
  autoRotate: boolean;
  onToggleAutoRotate: () => void;
  onToggleFullscreen: () => void;
}

export default function Header({
  autoRotate,
  onToggleAutoRotate,
  onToggleFullscreen,
}: HeaderProps) {
  return (
    <motion.div
      className="header"
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1] }}
    >
      <div className="header-left">
        <div className="header-logo">◇</div>
        <div>
          <div className="header-title">3D Product Viewer</div>
          <div className="header-subtitle">Interactive Experience</div>
        </div>
      </div>
      <div className="header-right">
        <motion.button
          className={`icon-btn ${autoRotate ? 'active' : ''}`}
          onClick={onToggleAutoRotate}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          title={autoRotate ? 'Stop Auto-Rotate' : 'Start Auto-Rotate'}
        >
          ↻
        </motion.button>
        <motion.button
          className="icon-btn"
          onClick={onToggleFullscreen}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          title="Toggle Fullscreen"
        >
          ⛶
        </motion.button>
      </div>
    </motion.div>
  );
}
