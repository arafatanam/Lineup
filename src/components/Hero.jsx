import { useRef, useState } from 'react';
import { Camera, ImageUp, ScanFace, Sun, Ruler } from 'lucide-react';

const TIPS = [
  { icon: ScanFace, title: 'Face the camera', text: 'Whole face and hairline in frame.' },
  { icon: Sun, title: 'Even light', text: 'Window light beats overhead light.' },
  { icon: Ruler, title: 'Hair off the face', text: 'No hats, hoods or heavy filters.' },
];

export default function Hero({ onFile, error }) {
  const cameraRef = useRef(null);
  const uploadRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const pick = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) onFile(file);
  };

  return (
    <section className="hero">
      <div
        className={`hero-main ${dragging ? 'is-dragging' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const file = e.dataTransfer.files?.[0];
          if (file) onFile(file);
        }}
      >
        <p className="eyebrow">AI haircut preview + barber card</p>
        <h1>
          Line up your <em>next cut.</em>
        </h1>
        <p className="lede">
          One selfie. Lineup reads your face shape, picks four cuts that fit and puts them on your head. Then you hand your barber
          the card: guard numbers, fade height, length on top.
        </p>

        <div className="cta-row">
          <button className="btn btn-primary" onClick={() => cameraRef.current?.click()}>
            <Camera size={20} aria-hidden="true" /> Take a selfie
          </button>
          <button className="btn btn-ghost" onClick={() => uploadRef.current?.click()}>
            <ImageUp size={20} aria-hidden="true" /> Upload a photo
          </button>
          <input ref={cameraRef} type="file" accept="image/*" capture="user" hidden onChange={pick} />
          <input ref={uploadRef} type="file" accept="image/jpeg,image/png,image/webp,image/heic" hidden onChange={pick} />
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <p className="fineprint">
          Photos stay private. Originals auto-delete after 90 days. <a href="/privacy.html">Privacy</a>
        </p>
      </div>

      <aside className="sample-card" aria-label="Example barber card">
        <div className="sample-head">
          <span>LINEUP</span>
          <span className="mono red">BARBER CARD</span>
        </div>
        <div className="sample-rule" />
        <p className="sample-name">MID SKIN FADE</p>
        <dl className="spec">
          <div>
            <dt>SIDES</dt>
            <dd>Skin fade at the temple, #0 to #3</dd>
          </div>
          <div>
            <dt>TOP</dt>
            <dd>2 to 3 in, scissor cut</dd>
          </div>
          <div>
            <dt>BACK</dt>
            <dd>Faded to skin, rounded neckline</dd>
          </div>
        </dl>
        <div className="ask-strip">
          <span className="mono">ASK FOR</span>
          <strong>Mid skin fade, #0 to #3, line it up</strong>
        </div>
      </aside>

      <ul className="tips">
        {TIPS.map(({ icon: Icon, title, text }) => (
          <li key={title}>
            <Icon size={22} aria-hidden="true" />
            <div>
              <strong>{title}</strong>
              <span>{text}</span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
