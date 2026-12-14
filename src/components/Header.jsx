import { History } from 'lucide-react';

function badgeText(me) {
  if (!me) return '';
  if (me.testMode) return `Test · ${me.remainingToday} left`;
  if (me.planActive) return 'Pro';
  return `${me.credits} preview${me.credits === 1 ? '' : 's'}`;
}

export default function Header({ me, onHome, onHistory, onPaywall, historyCount }) {
  const canBuy = me && !me.testMode && !me.planActive;
  return (
    <header className="topbar">
      <button className="wordmark" onClick={onHome} aria-label="Lineup home">
        LINE<span>UP</span>
      </button>
      <div className="topbar-actions">
        {me && (
          <button className={`badge ${me.testMode ? 'badge-test' : ''}`} onClick={canBuy ? onPaywall : undefined} disabled={!canBuy}>
            {badgeText(me)}
          </button>
        )}
        <button className="icon-btn" onClick={onHistory} aria-label={`Your looks (${historyCount})`}>
          <History size={20} aria-hidden="true" />
          {historyCount > 0 && <span className="dot">{historyCount}</span>}
        </button>
      </div>
    </header>
  );
}
