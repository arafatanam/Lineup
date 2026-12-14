import { useEffect, useRef, useState } from 'react';
import { X, Check } from 'lucide-react';
import { api } from '../api.js';

const PERKS = ['Face shape read + 4 picks', 'Photoreal preview on your head', 'Barber card with guard numbers'];

export default function Paywall({ open, onClose, me }) {
  const ref = useRef(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  async function buy(id) {
    setBusy(id);
    setError('');
    try {
      const { url } = await api.checkout(id);
      window.location.href = url;
    } catch (e) {
      setError(e.message);
      setBusy('');
    }
  }

  return (
    <dialog ref={ref} className="paywall" onClose={onClose} aria-labelledby="paywall-title">
      <button className="icon-btn close" onClick={onClose} aria-label="Close">
        <X size={20} aria-hidden="true" />
      </button>
      <p className="eyebrow">Unlock Lineup</p>
      <h2 id="paywall-title">See it before the clippers do.</h2>
      <ul className="perks">
        {PERKS.map((p) => (
          <li key={p}>
            <Check size={18} aria-hidden="true" /> {p}
          </li>
        ))}
      </ul>

      <div className="grid grid-2 plans">
        {(me?.products || []).map((p) => (
          <button key={p.id} className={`plan ${p.highlight ? 'plan-highlight' : ''}`} onClick={() => buy(p.id)} disabled={!!busy}>
            <span className="mono">{p.highlight ? 'BEST VALUE' : p.kind === 'sub' ? 'PLAN' : 'ONE-TIME'}</span>
            <span className="plan-name">{p.name}</span>
            <span className="plan-price">{p.priceLabel}</span>
            <span className="plan-note">{busy === p.id ? 'Opening checkout…' : p.note}</span>
          </button>
        ))}
      </div>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <p className="fineprint">Secure checkout by Stripe. Plans renew until you cancel. Packs never expire.</p>
    </dialog>
  );
}
