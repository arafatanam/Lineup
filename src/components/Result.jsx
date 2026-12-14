import { useState } from 'react';
import { Download, Share2, Scissors, ImageDown } from 'lucide-react';
import Compare from './Compare.jsx';
import { renderBarberCard } from '../card.js';
import { findCut, findColor } from '../../shared/catalog.js';

function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function Result({ photo, result, onTryAnother }) {
  const cut = findCut(result.cutId);
  const color = findColor(result.colorId);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');

  const makeCard = () =>
    renderBarberCard({ beforeUrl: photo.url, afterUrl: result.url, cut, color, analysis: photo.analysis });

  async function saveCard() {
    setBusy('card');
    setMsg('');
    try {
      downloadBlob(await makeCard(), `lineup-${cut.id}.png`);
    } catch (e) {
      setMsg(e.message);
    } finally {
      setBusy('');
    }
  }

  async function shareCard() {
    setBusy('share');
    setMsg('');
    try {
      const blob = await makeCard();
      const file = new File([blob], `lineup-${cut.id}.png`, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: `${cut.name} | Lineup`, text: `Ask for: ${cut.ask}` });
      } else {
        downloadBlob(blob, file.name);
        setMsg('Sharing is not supported here, so the card was downloaded instead.');
      }
    } catch (e) {
      if (e.name !== 'AbortError') setMsg(e.message);
    } finally {
      setBusy('');
    }
  }

  async function savePreview() {
    const res = await fetch(result.url);
    const blob = await res.blob();
    downloadBlob(blob, `lineup-preview-${cut.id}.${blob.type === 'image/png' ? 'png' : 'jpg'}`);
  }

  return (
    <section className="result">
      <div className="result-visual">
        <Compare before={photo.url} after={result.url} />
      </div>

      <div className="result-side">
        <p className="eyebrow">Your barber card</p>
        <h2 className="result-name">{cut.name}</h2>
        <p className="result-color">{color.name}</p>

        <dl className="spec spec-large">
          <div>
            <dt>SIDES</dt>
            <dd>{cut.spec.sides}</dd>
          </div>
          <div>
            <dt>TOP</dt>
            <dd>{cut.spec.top}</dd>
          </div>
          <div>
            <dt>BACK</dt>
            <dd>{cut.spec.back}</dd>
          </div>
          <div>
            <dt>FINISH</dt>
            <dd>{cut.spec.finish}</dd>
          </div>
        </dl>
        <div className="ask-strip">
          <span className="mono">ASK FOR</span>
          <strong>{cut.ask}</strong>
        </div>

        <div className="result-actions">
          <button className="btn btn-primary" onClick={shareCard} disabled={!!busy}>
            <Share2 size={18} aria-hidden="true" /> {busy === 'share' ? 'Preparing…' : 'Share card'}
          </button>
          <button className="btn btn-ghost" onClick={saveCard} disabled={!!busy}>
            <Download size={18} aria-hidden="true" /> {busy === 'card' ? 'Preparing…' : 'Save card'}
          </button>
          <button className="btn btn-ghost" onClick={savePreview}>
            <ImageDown size={18} aria-hidden="true" /> Save preview
          </button>
          <button className="btn btn-ghost" onClick={onTryAnother}>
            <Scissors size={18} aria-hidden="true" /> Try another cut
          </button>
        </div>
        {msg && (
          <p className="fineprint" role="status">
            {msg}
          </p>
        )}
      </div>
    </section>
  );
}
