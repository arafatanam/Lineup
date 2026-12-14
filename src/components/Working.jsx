import { useEffect, useState } from 'react';

const LINES = {
  analyzing: ['Finding your face', 'Measuring face shape', 'Reading hair texture', 'Picking cuts that fit'],
  generating: ['Sectioning the hair', 'Cutting', 'Blending the fade', 'Final check'],
};

export default function Working({ photoUrl, mode, label }) {
  const [i, setI] = useState(0);
  const lines = LINES[mode];

  useEffect(() => {
    setI(0);
    const t = setInterval(() => setI((n) => Math.min(n + 1, lines.length - 1)), mode === 'generating' ? 4000 : 1800);
    return () => clearInterval(t);
  }, [mode, lines.length]);

  return (
    <section className="working">
      <div className="scan-frame">
        {photoUrl && <img src={photoUrl} alt="Your uploaded photo" />}
        <div className="scan-line" aria-hidden="true" />
      </div>
      <div className="working-copy" aria-live="polite">
        <p className="eyebrow">{mode === 'analyzing' ? 'Step 1 of 2' : 'Step 2 of 2'}</p>
        <h2>{label}</h2>
        <ol className="progress-list">
          {lines.map((line, n) => (
            <li key={line} className={n < i ? 'done' : n === i ? 'active' : ''}>
              {line}
            </li>
          ))}
        </ol>
        <p className="fineprint">{mode === 'generating' ? 'Usually 10 to 25 seconds.' : 'A few seconds.'}</p>
      </div>
    </section>
  );
}
