import { useEffect, useRef } from 'react';
import { X, Trash2 } from 'lucide-react';
import { findCut } from '../../shared/catalog.js';

export default function HistoryDrawer({ open, onClose, items, onOpen, onDelete, me }) {
  const ref = useRef(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog ref={ref} className="drawer" onClose={onClose} aria-labelledby="history-title">
      <div className="drawer-head">
        <h2 id="history-title">Your looks</h2>
        <button className="icon-btn" onClick={onClose} aria-label="Close">
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      {items.length === 0 ? (
        <p className="empty">No looks yet. Upload a selfie and line up your first cut. Every preview you make lands here.</p>
      ) : (
        <ul className="history-strip">
          {items.map((it) => (
            <li key={it.id}>
              <button className="history-item" onClick={() => onOpen(it)}>
                <img src={it.imageUrl} alt="" loading="lazy" />
                <span>{findCut(it.cutId)?.name || it.cutId}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="drawer-foot">
        {me && <span className="mono muted">ACCOUNT {me.userId}</span>}
        <button className="btn btn-danger btn-small" onClick={onDelete}>
          <Trash2 size={16} aria-hidden="true" /> Delete my data
        </button>
      </div>
    </dialog>
  );
}
