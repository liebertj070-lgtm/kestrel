import { useRef, useState } from 'react';
import { MEDIA_ASSETS } from '../data/productConfig';

interface AcousticComparisonProps {
  accentColor: string;
}

const FREQ_POINTS = [
  { label: '20', x: 0, ancDb: 36, openDb: 1 },
  { label: '60', x: 14, ancDb: 44, openDb: 2 },
  { label: '150', x: 28, ancDb: 41, openDb: 1 },
  { label: '400', x: 42, ancDb: 34, openDb: 0 },
  { label: '1k', x: 58, ancDb: 29, openDb: -1 },
  { label: '3k', x: 74, ancDb: 31, openDb: 1 },
  { label: '8k', x: 88, ancDb: 25, openDb: 2 },
  { label: '20k', x: 100, ancDb: 18, openDb: 0 },
];

function buildCurvePath(splitPct: number): string {
  const ratio = splitPct / 100; // 1 = full ANC, 0 = full Transparency
  const width = 420;
  const height = 100;
  const pts = FREQ_POINTS.map((p) => {
    const db = p.openDb + (p.ancDb - p.openDb) * ratio;
    const x = (p.x / 100) * width;
    const y = 20 + (db / 48) * (height - 32);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  return `M ${pts.join(' L ')}`;
}

function buildAreaPath(splitPct: number): string {
  const line = buildCurvePath(splitPct);
  return `${line} L 420,100 L 0,100 Z`;
}

export function AcousticComparison({ accentColor }: AcousticComparisonProps) {
  const [splitPct, setSplitPct] = useState<number>(62);
  const [animate, setAnimate] = useState<boolean>(false);
  const isDraggingRef = useRef<boolean>(false);

  const updateSplit = (pct: number, smooth: boolean) => {
    const clamped = Math.max(0, Math.min(100, pct));
    setAnimate(smooth);
    setSplitPct(clamped);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    isDraggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    updateSplit(((e.clientX - rect.left) / rect.width) * 100, false);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    updateSplit(((e.clientX - rect.left) / rect.width) * 100, false);
  };

  const handlePointerUp = () => {
    isDraggingRef.current = false;
  };

  const currentAttenuation = Math.round((splitPct / 100) * 44);
  const modeLabel =
    splitPct >= 80
      ? 'Full Hybrid ANC'
      : splitPct <= 20
        ? 'Natural Transparency'
        : 'Adaptive Blend';

  return (
    <section id="acoustics" className="acoustic-section">
      <div className="container acoustic-grid">
        <div
          className="comparison-wrap"
          id="comparison-wrap"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          {/* Right / Base layer: Open Transparency Mode */}
          <div className="comparison-layer comparison-ambient">
            <img
              src={MEDIA_ASSETS.alpineShowcase}
              alt="Kestrel H1 open ambient listening on an alpine ridge"
              className="comparison-img"
              referrerPolicy="no-referrer"
            />
            <div className="comparison-overlay-scrim comparison-scrim-light" />
            <div className="comparison-corner-label comparison-label-right">
              <span>Transparency</span>
              <strong>0 dB pass-through</strong>
            </div>
          </div>

          {/* Left / Clipped layer: Hybrid Active Noise Cancelling */}
          <div
            className="comparison-layer comparison-anc"
            style={{
              clipPath: `inset(0 ${100 - splitPct}% 0 0)`,
              transition: animate
                ? 'clip-path 360ms var(--ease-out)'
                : 'none',
            }}
          >
            <img
              src={MEDIA_ASSETS.craftMacro}
              alt="Kestrel H1 sealed acoustic chamber providing active noise cancellation"
              className="comparison-img comparison-img-anc"
              referrerPolicy="no-referrer"
            />
            <div className="comparison-overlay-scrim comparison-scrim-dark" />
            <div className="comparison-corner-label comparison-label-left">
              <span>Hybrid ANC</span>
              <strong>-{currentAttenuation} dB floor</strong>
            </div>
          </div>

          <div
            className={`comparison-handle${
              splitPct <= 2 || splitPct >= 98 ? ' is-edge' : ''
            }`}
            role="slider"
            tabIndex={0}
            aria-label="Compare hybrid active noise cancelling and transparency mode"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(splitPct)}
            style={{
              left: `clamp(22px, ${splitPct}%, calc(100% - 22px))`,
              transition: animate ? 'left 360ms var(--ease-out)' : 'none',
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowLeft') updateSplit(splitPct - 8, true);
              if (e.key === 'ArrowRight') updateSplit(splitPct + 8, true);
            }}
          >
            <div className="handle-line" />
            <div className="handle-knob" aria-hidden="true">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="8 7 3 12 8 17" />
                <polyline points="16 7 21 12 16 17" />
              </svg>
            </div>
          </div>
        </div>

        <div className="acoustic-copy">
          <h2 className="section-title">Silence on command.</h2>
          <p className="section-sub">
            Eight dual-beam microphones cancel low cabin hum and sharp wind
            gusts down to -44 dB, or open cleanly to natural speech without
            taking them off.
          </p>

          <div
            className="segmented-control"
            role="tablist"
            aria-label="Listening modes"
          >
            <button
              type="button"
              role="tab"
              className={`seg-btn${splitPct >= 88 ? ' is-active' : ''}`}
              aria-selected={splitPct >= 88}
              onClick={() => updateSplit(100, true)}
            >
              Quiet (-44 dB)
            </button>
            <button
              type="button"
              role="tab"
              className={`seg-btn${
                splitPct > 12 && splitPct < 88 ? ' is-active' : ''
              }`}
              aria-selected={splitPct > 12 && splitPct < 88}
              onClick={() => updateSplit(55, true)}
            >
              Adaptive
            </button>
            <button
              type="button"
              role="tab"
              className={`seg-btn${splitPct <= 12 ? ' is-active' : ''}`}
              aria-selected={splitPct <= 12}
              onClick={() => updateSplit(0, true)}
            >
              Open
            </button>
          </div>

          <div className="attenuation-card" aria-live="polite">
            <div className="attenuation-head">
              <span className="attenuation-title">Attenuation curve</span>
              <span className="attenuation-mode">
                {modeLabel} · -{currentAttenuation} dB
              </span>
            </div>
            <svg
              viewBox="0 0 420 100"
              className="attenuation-svg"
              role="img"
              aria-label={`Acoustic attenuation curve currently at minus ${currentAttenuation} decibels`}
            >
              <line x1="0" y1="20" x2="420" y2="20" className="curve-grid" />
              <line x1="0" y1="54" x2="420" y2="54" className="curve-grid" />
              <line x1="0" y1="88" x2="420" y2="88" className="curve-grid" />
              <path
                d={buildAreaPath(splitPct)}
                fill={accentColor}
                fillOpacity="0.14"
              />
              <path
                d={buildCurvePath(splitPct)}
                fill="none"
                stroke={accentColor}
                strokeWidth="2.4"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            </svg>
            <div className="curve-axis" aria-hidden="true">
              <span>20 Hz</span>
              <span>150 Hz</span>
              <span>1 kHz</span>
              <span>8 kHz</span>
              <span>20 kHz</span>
            </div>
          </div>

          <div className="acoustic-metrics">
            <div className="metric-item">
              <span className="metric-value">58 h</span>
              <span className="metric-label">Playback w/ ANC</span>
            </div>
            <div className="metric-item">
              <span className="metric-value">40 mm</span>
              <span className="metric-label">Beryllium driver</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
