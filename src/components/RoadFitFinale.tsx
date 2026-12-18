import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  FINISH_META,
  FINISH_ORDER,
  MEDIA_ASSETS,
  type FinishId,
} from '../data/productConfig';
import { extractTransparentCutout } from '../utils/extractCutout';

gsap.registerPlugin(ScrollTrigger);

interface RoadFitFinaleProps {
  finish: FinishId;
  onChangeFinish: (finish: FinishId) => void;
}

// Precision landing coordinates matching the exact 16:9 ratio of road_walker_base
// Center of head/ears is x = 49.9%, y = 29.2%
const TARGET_X_PCT = 49.9;
const TARGET_Y_PCT = 29.2;
const START_X_PCT = 50.0;
const START_Y_PCT = 52.0;

// Tight-cropped width relative to the exact 16:9 inner camera box
const PEAK_WIDTH_PCT = 28;
const LANDED_WIDTH_PCT = 6.2;

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function RoadFitFinale({ finish, onChangeFinish }: RoadFitFinaleProps) {
  const [progress, setProgress] = useState<number>(0);
  const [cutouts, setCutouts] = useState<Partial<Record<FinishId, string>>>({});
  const pinSectionRef = useRef<HTMLElement | null>(null);

  const activeFinish = FINISH_META[finish];

  // Pre-extract transparent tight-cropped PNG cutouts for all 4 colorways
  useEffect(() => {
    let active = true;
    FINISH_ORDER.forEach((id) => {
      extractTransparentCutout(FINISH_META[id].image).then((dataUrl) => {
        if (!active) return;
        setCutouts((prev) => (prev[id] ? prev : { ...prev, [id]: dataUrl }));
      });
    });
    return () => {
      active = false;
    };
  }, []);

  // Pin the full-bleed viewport and scrub progress 0 <-> 1 bidirectionally on scroll
  useEffect(() => {
    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (prefersReduced) {
      setProgress(1);
      return;
    }

    const triggerEl = pinSectionRef.current;
    if (!triggerEl) return;

    const ctx = gsap.context(() => {
      const state = { p: 0 };
      gsap.to(state, {
        p: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: triggerEl,
          start: 'top top',
          end: '+=240%',
          pin: true,
          scrub: 0.65,
          anticipatePin: 1,
          refreshPriority: -1,
          onUpdate: (self: { progress: number }) => {
            setProgress(self.progress);
          },
        },
      });
    }, triggerEl);

    // Ensure ScrollTrigger positions account for the pinned showcase section above
    const refreshTimer = window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 120);

    return () => {
      window.clearTimeout(refreshTimer);
      ctx.revert();
    };
  }, []);

  // --- Choreograph motion values strictly from scroll progress (0..1) ---
  // 0.00 - 0.14: Road scene arrives cleanly in full viewport
  // 0.14 - 0.34: Chosen headphone colorway grows out from distance
  // 0.34 - 0.66: Smooth 3D spin (rotateY 0 -> 720deg) with subtle bank & glow
  // 0.66 - 0.87: Arc descent directly toward the traveler's head & precision shrink
  // 0.87 - 1.00: Acoustic pulse ripple & seamless crossfade into worn AI portrait

  const growT = easeOutCubic(clamp01((progress - 0.12) / 0.22));
  const spinT = easeInOutCubic(clamp01((progress - 0.28) / 0.38));
  const descendT = easeInOutCubic(clamp01((progress - 0.63) / 0.24));
  const settleCrossfadeT = easeInOutCubic(clamp01((progress - 0.86) / 0.09));

  const arcLift = Math.sin(descendT * Math.PI) * -9.5;
  const posX = lerp(START_X_PCT, TARGET_X_PCT, descendT);
  const posY = lerp(START_Y_PCT, TARGET_Y_PCT, descendT) + arcLift;

  const widthPct =
    progress < 0.63
      ? lerp(4.0, PEAK_WIDTH_PCT, growT)
      : lerp(PEAK_WIDTH_PCT, LANDED_WIDTH_PCT, descendT);

  const rotateY = spinT * 720;
  const rotateX =
    Math.sin(spinT * Math.PI * 2) * 14 * (1 - descendT) +
    descendT * -4 * (1 - settleCrossfadeT);
  const rotateZ = Math.sin(spinT * Math.PI) * -10 * (1 - descendT);

  const flyerOpacity =
    progress < 0.12
      ? 0
      : progress < 0.24
        ? clamp01((progress - 0.12) / 0.12)
        : 1 - settleCrossfadeT;

  // Subtle camera push-in along the road as you scroll down (reverses scrolling up)
  const cameraScale =
    1.0 +
    progress * 0.05 +
    easeInOutCubic(clamp01((progress - 0.82) / 0.18)) * 0.15;
  const cameraOriginY = lerp(
    48,
    29,
    easeInOutCubic(clamp01((progress - 0.78) / 0.22))
  );

  // Subtle acoustic lock ripple right at the moment headphones land on his ears
  const rippleT = clamp01((progress - 0.85) / 0.15);
  const rippleActive = rippleT > 0 && rippleT < 1;

  const stageCaption =
    progress < 0.18
      ? {
          title: 'From studio to road.',
          sub: 'Scroll to watch your build take shape.',
        }
      : progress < 0.62
        ? {
            title: `${activeFinish.name}.`,
            sub: 'Balanced and machined for open-air listening.',
          }
        : progress < 0.87
          ? {
              title: 'Precision fit.',
              sub: 'Contoured cushions seal gently over your ears.',
            }
          : {
              title: 'Tuned for every mile.',
              sub: `${activeFinish.name} Kestrel H1 · -44 dB active cancellation.`,
            };

  const activeCutoutSrc = cutouts[finish] ?? activeFinish.image;

  return (
    <section id="road-finale" ref={pinSectionRef} className="finale-pin">
      <div className="finale-viewport">
        {/* Inner exact-16:9 cover stage keeps (49.9%, 29.2%) locked to ears on all screen ratios */}
        <div
          className="finale-camera"
          style={{
            transform: `translate(-50%, -50%) scale(${cameraScale.toFixed(4)})`,
            transformOrigin: `50% ${cameraOriginY.toFixed(1)}%`,
          }}
        >
          {/* Base traveler walking down alpine road without headphones */}
          <img
            src={MEDIA_ASSETS.roadWalkerBase}
            alt="Traveler walking down a scenic misty alpine road at dawn"
            className="finale-bg-img"
            referrerPolicy="no-referrer"
          />

          {/* Pixel-matched AI edit wearing the selected colorway */}
          <img
            src={activeFinish.roadWalkerImage}
            alt={`Traveler walking down the alpine road wearing Kestrel H1 in ${activeFinish.name}`}
            className="finale-bg-img finale-worn-img"
            style={{ opacity: settleCrossfadeT }}
            referrerPolicy="no-referrer"
          />

          {/* Acoustic lock ripple centered precisely on the traveler's head */}
          {rippleActive && (
            <div
              className="finale-ripple-group"
              style={{
                left: `${TARGET_X_PCT}%`,
                top: `${TARGET_Y_PCT}%`,
              }}
              aria-hidden="true"
            >
              <span
                className="finale-ripple"
                style={{
                  borderColor: activeFinish.swatch,
                  transform: `translate(-50%, -50%) scale(${lerp(0.5, 4.4, easeOutCubic(rippleT))})`,
                  opacity: (1 - rippleT) * 0.72,
                }}
              />
              <span
                className="finale-ripple"
                style={{
                  borderColor: '#f4f6f5',
                  transform: `translate(-50%, -50%) scale(${lerp(0.4, 2.9, easeOutCubic(rippleT))})`,
                  opacity: (1 - rippleT) * 0.5,
                }}
              />
            </div>
          )}

          {/* Transparent 3D-spinning headphone flying along arc to ears */}
          <div
            className="finale-flyer-anchor"
            style={{
              left: `${posX.toFixed(2)}%`,
              top: `${posY.toFixed(2)}%`,
              width: `${widthPct.toFixed(2)}%`,
              opacity: flyerOpacity,
              transform: 'translate(-50%, -50%)',
            }}
            aria-hidden="true"
          >
            <div
              className="finale-flyer-glow"
              style={{
                background: `radial-gradient(circle, ${activeFinish.swatch}66 0%, transparent 68%)`,
                opacity: (1 - descendT) * 0.85,
              }}
            />
            <img
              src={activeCutoutSrc}
              alt=""
              className="finale-flyer-img"
              style={{
                transform: `perspective(900px) rotateY(${rotateY.toFixed(1)}deg) rotateX(${rotateX.toFixed(1)}deg) rotateZ(${rotateZ.toFixed(1)}deg)`,
              }}
            />
          </div>
        </div>

        <div className="finale-scrim" aria-hidden="true" />

        <div className="finale-hud">
          <div className="finale-caption" aria-live="polite">
            <h2 className="finale-caption-title">{stageCaption.title}</h2>
            <p className="finale-caption-sub">{stageCaption.sub}</p>
          </div>

          <div
            className="finale-colorway-bar"
            role="radiogroup"
            aria-label="Preview finish colorway on road"
          >
            {FINISH_ORDER.map((id) => {
              const meta = FINISH_META[id];
              const active = finish === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  className={`finale-swatch-btn${active ? ' is-active' : ''}`}
                  onClick={() => onChangeFinish(id)}
                >
                  <span
                    className="swatch-dot"
                    style={{ backgroundColor: meta.swatch }}
                  />
                  <span>{meta.shortName}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Hairline scroll progression bar along the bottom edge */}
        <div className="finale-progress-track" aria-hidden="true">
          <div
            className="finale-progress-fill"
            style={{
              transform: `scaleX(${progress.toFixed(4)})`,
              backgroundColor: activeFinish.swatch,
            }}
          />
        </div>
      </div>
    </section>
  );
}
