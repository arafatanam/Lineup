import { useState } from 'react';

// Before/after slider. The range input handles mouse, touch and keyboard (arrow keys).
export default function Compare({ before, after }) {
  const [pos, setPos] = useState(50);
  return (
    <div className="compare" style={{ '--pos': `${pos}%` }}>
      <img src={after} alt="After: AI preview of your new cut" className="compare-img" />
      <img src={before} alt="Before: your original photo" className="compare-img compare-before" />
      <div className="compare-handle" aria-hidden="true" />
      <span className="compare-label left mono">BEFORE</span>
      <span className="compare-label right mono">AFTER</span>
      <input
        type="range"
        min="0"
        max="100"
        value={pos}
        onChange={(e) => setPos(Number(e.target.value))}
        className="compare-range"
        aria-label="Drag to compare before and after"
      />
    </div>
  );
}
