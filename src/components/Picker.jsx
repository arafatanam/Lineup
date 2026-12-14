import { Scissors, RotateCcw } from 'lucide-react';
import { CUTS, COLORS, findCut, findColor } from '../../shared/catalog.js';

function CutCard({ cut, selected, onSelect, reason, rank }) {
  return (
    <button className={`cut-card ${selected ? 'is-selected' : ''}`} onClick={() => onSelect(cut.id)} aria-pressed={selected}>
      <span className="cut-meta">
        <span className="mono">{rank ? `PICK 0${rank}` : cut.group.toUpperCase()}</span>
        {selected && <span className="mono red">SELECTED</span>}
      </span>
      <span className="cut-name">{cut.name}</span>
      <span className="cut-reason">{reason || cut.spec.sides}</span>
    </button>
  );
}

export default function Picker({ photo, cutId, setCutId, colorId, setColorId, onGenerate, onRestart, error }) {
  const a = photo.analysis;
  const recIds = new Set(a.recommendations.map((r) => r.cutId));
  const others = CUTS.filter((c) => !recIds.has(c.id));
  const cut = findCut(cutId);
  const color = findColor(colorId);

  return (
    <section className="picker">
      <aside className="profile">
        <img src={photo.url} alt="Your uploaded photo" className="profile-photo" />
        <dl className="profile-stats">
          <div>
            <dt>Face shape</dt>
            <dd>{a.faceShape}</dd>
          </div>
          <div>
            <dt>Texture</dt>
            <dd>{a.hairTexture}</dd>
          </div>
        </dl>
        {a.summary && <p className="profile-summary">{a.summary}</p>}
        <button className="btn btn-ghost btn-small" onClick={onRestart}>
          <RotateCcw size={16} aria-hidden="true" /> New photo
        </button>
      </aside>

      <div className="picker-main">
        <div className="section-head">
          <h2>Built for your face</h2>
          <p>Four cuts picked for a {a.faceShape} face with {a.hairTexture} hair.</p>
        </div>
        <div className="grid grid-4">
          {a.recommendations.map((r, i) => (
            <CutCard key={r.cutId} cut={findCut(r.cutId)} reason={r.reason} rank={i + 1} selected={cutId === r.cutId} onSelect={setCutId} />
          ))}
        </div>

        <div className="section-head">
          <h2>More cuts</h2>
        </div>
        <div className="grid grid-4">
          {others.map((c) => (
            <CutCard key={c.id} cut={c} selected={cutId === c.id} onSelect={setCutId} />
          ))}
        </div>

        <div className="section-head">
          <h2>Color</h2>
        </div>
        <div className="colors" role="radiogroup" aria-label="Hair color">
          {COLORS.map((c) => (
            <button
              key={c.id}
              role="radio"
              aria-checked={colorId === c.id}
              className={`color-chip ${colorId === c.id ? 'is-selected' : ''}`}
              onClick={() => setColorId(c.id)}
            >
              <span className="swatch" style={{ background: c.swatch }} aria-hidden="true" />
              {c.name}
            </button>
          ))}
        </div>
      </div>

      <div className="action-bar">
        <div className="action-summary">
          <span className="mono">YOUR PICK</span>
          <strong>
            {cut?.name} / {color?.name}
          </strong>
          {error && (
            <span className="error" role="alert">
              {error}
            </span>
          )}
        </div>
        <button className="btn btn-primary" onClick={onGenerate} disabled={!cut}>
          <Scissors size={20} aria-hidden="true" /> Line it up
        </button>
      </div>
    </section>
  );
}
