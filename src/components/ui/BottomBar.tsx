'use client';

import { motion } from 'framer-motion';

interface BottomBarProps {
  materialName: string;
  lightingName: string;
  shapeName: string;
}

export default function BottomBar({ materialName, lightingName, shapeName }: BottomBarProps) {
  return (
    <motion.div
      className="bottom-bar glass-panel"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.6 }}
    >
      <div className="status-dot" />
      <span className="status-text">WebGL Active</span>
      <div className="separator" />
      <span className="status-text">{shapeName}</span>
      <div className="separator" />
      <span className="status-text">{materialName}</span>
      <div className="separator" />
      <span className="status-text">{lightingName}</span>
    </motion.div>
  );
}
