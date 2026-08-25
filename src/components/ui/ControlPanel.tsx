'use client';

import { motion } from 'framer-motion';
import { materialPresets, MaterialPreset } from '@/lib/materials';
import { colorPalettes, ColorOption } from '@/lib/colors';
import { lightingPresets, LightingPreset } from '@/lib/lightingPresets';

interface ControlPanelProps {
  activeMaterial: MaterialPreset;
  activeColor: ColorOption;
  activeLighting: LightingPreset;
  onMaterialChange: (material: MaterialPreset) => void;
  onColorChange: (color: ColorOption) => void;
  onLightingChange: (lighting: LightingPreset) => void;
}

const containerVariants = {
  hidden: { opacity: 0, x: 40 },
  show: {
    opacity: 1,
    x: 0,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.2,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, x: 20 },
  show: { opacity: 1, x: 0 },
};

export default function ControlPanel({
  activeMaterial,
  activeColor,
  activeLighting,
  onMaterialChange,
  onColorChange,
  onLightingChange,
}: ControlPanelProps) {
  return (
    <motion.div
      className="control-panel-wrapper"
      variants={containerVariants}
      initial="hidden"
      animate="show"
    >
      {/* Materials */}
      <motion.div className="control-section glass-panel" variants={itemVariants}>
        <div className="control-section-title">
          <span className="icon">◆</span> Material
        </div>
        <div className="material-list">
          {materialPresets.map((mat) => (
            <button
              key={mat.id}
              className={`material-pill ${activeMaterial.id === mat.id ? 'active' : ''}`}
              onClick={() => onMaterialChange(mat)}
            >
              <span className="material-icon">{mat.icon}</span>
              {mat.name}
            </button>
          ))}
        </div>
      </motion.div>

      {/* Colors */}
      <motion.div className="control-section glass-panel" variants={itemVariants}>
        <div className="control-section-title">
          <span className="icon">●</span> Color
        </div>
        <div className="color-grid">
          {colorPalettes.map((c) => (
            <button
              key={c.id}
              className={`color-swatch ${activeColor.id === c.id ? 'active' : ''}`}
              style={{ background: c.hex }}
              onClick={() => onColorChange(c)}
              title={c.name}
            />
          ))}
        </div>
      </motion.div>

      {/* Lighting */}
      <motion.div className="control-section glass-panel" variants={itemVariants}>
        <div className="control-section-title">
          <span className="icon">☀</span> Lighting
        </div>
        <div className="lighting-list">
          {lightingPresets.map((lp) => (
            <button
              key={lp.id}
              className={`lighting-pill ${activeLighting.id === lp.id ? 'active' : ''}`}
              onClick={() => onLightingChange(lp)}
            >
              <span className="lighting-icon">{lp.icon}</span>
              {lp.name}
            </button>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}
