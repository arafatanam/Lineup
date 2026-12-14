import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import { prepareImage } from './image.js';
import Header from './components/Header.jsx';
import Hero from './components/Hero.jsx';
import Working from './components/Working.jsx';
import Picker from './components/Picker.jsx';
import Result from './components/Result.jsx';
import Paywall from './components/Paywall.jsx';
import HistoryDrawer from './components/HistoryDrawer.jsx';
import { findCut } from '../shared/catalog.js';

// Steps: upload -> analyzing -> pick -> generating -> result
export default function App() {
  const [me, setMe] = useState(null);
  const [looks, setLooks] = useState([]);
  const [step, setStep] = useState('upload');
  const [photo, setPhoto] = useState(null); // { id, url, analysis }
  const [cutId, setCutId] = useState(null);
  const [colorId, setColorId] = useState('natural');
  const [result, setResult] = useState(null); // { id, url, cutId, colorId }
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const [m, h] = await Promise.all([api.me(), api.history()]);
      setMe(m);
      setLooks(h.items);
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    refresh();
    const params = new URLSearchParams(window.location.search);
    const checkout = params.get('checkout');
    if (checkout) {
      window.history.replaceState({}, '', '/');
      if (checkout === 'success') {
        setNotice('Payment received. Your previews are ready.');
        setTimeout(refresh, 2500); // webhook can land a moment after the redirect
      }
    }
  }, [refresh]);

  function handleError(e, fallbackStep) {
    if (e.status === 402 || e.code === 'paywall') {
      setPaywallOpen(true);
      setError('');
    } else {
      setError(e.message);
    }
    if (fallbackStep) setStep(fallbackStep);
    refresh();
  }

  async function handleFile(file) {
    setError('');
    setNotice('');
    if (me && !me.access && !me.testMode) {
      setPaywallOpen(true);
      return;
    }
    let localUrl;
    try {
      const blob = await prepareImage(file);
      localUrl = URL.createObjectURL(blob);
      setPhoto({ id: null, url: localUrl, analysis: null });
      setStep('analyzing');
      const res = await api.analyze(blob);
      setPhoto({ id: res.photoId, url: res.imageUrl, analysis: res.analysis });
      setCutId(res.analysis.recommendations[0]?.cutId || null);
      setColorId('natural');
      setStep('pick');
    } catch (e) {
      handleError(e, 'upload');
    } finally {
      if (localUrl) setTimeout(() => URL.revokeObjectURL(localUrl), 5000);
    }
  }

  async function generate() {
    setError('');
    setStep('generating');
    try {
      const res = await api.generate({ photoId: photo.id, cutId, colorId });
      setResult({ id: res.id, url: res.imageUrl, cutId: res.cutId, colorId: res.colorId });
      setStep('result');
      refresh();
    } catch (e) {
      handleError(e, 'pick');
    }
  }

  function openLook(item) {
    setPhoto({ id: item.photoId, url: item.photoUrl, analysis: item.analysis });
    setResult({ id: item.id, url: item.imageUrl, cutId: item.cutId, colorId: item.colorId });
    setCutId(item.cutId);
    setColorId(item.colorId);
    setStep('result');
    setHistoryOpen(false);
  }

  function restart() {
    setStep('upload');
    setPhoto(null);
    setResult(null);
    setError('');
  }

  async function deleteData() {
    if (!window.confirm('Delete every photo, preview and your account? This cannot be undone.')) return;
    try {
      await api.deleteAccount();
      setHistoryOpen(false);
      restart();
      setNotice('Your data is deleted.');
      refresh();
    } catch (e) {
      setError(e.message);
    }
  }

  const cutName = findCut(cutId)?.name || 'your cut';

  return (
    <div className="app">
      <a href="#main" className="skip">
        Skip to content
      </a>
      <Header
        me={me}
        onHome={restart}
        onHistory={() => setHistoryOpen(true)}
        onPaywall={() => setPaywallOpen(true)}
        historyCount={looks.length}
      />
      {notice && (
        <div className="notice" role="status">
          {notice}
          <button onClick={() => setNotice('')} aria-label="Dismiss">
            ×
          </button>
        </div>
      )}

      <main id="main">
        {step === 'upload' && <Hero onFile={handleFile} error={error} />}
        {step === 'analyzing' && <Working photoUrl={photo?.url} mode="analyzing" label="Reading your face" />}
        {step === 'pick' && photo?.analysis && (
          <Picker
            photo={photo}
            cutId={cutId}
            setCutId={setCutId}
            colorId={colorId}
            setColorId={setColorId}
            onGenerate={generate}
            onRestart={restart}
            error={error}
          />
        )}
        {step === 'generating' && <Working photoUrl={photo?.url} mode="generating" label={`Cutting: ${cutName}`} />}
        {step === 'result' && photo && result && (
          <Result
            photo={photo}
            result={result}
            onTryAnother={() => setStep(photo.analysis ? 'pick' : 'upload')}
          />
        )}
      </main>

      <Paywall open={paywallOpen} onClose={() => setPaywallOpen(false)} me={me} />
      <HistoryDrawer
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        items={looks}
        onOpen={openLook}
        onDelete={deleteData}
        me={me}
      />
    </div>
  );
}
