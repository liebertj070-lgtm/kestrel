import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import {
  initHeroCanvas,
  type HeroCanvasController,
} from './webgl/heroCanvas';
import {
  initSpecsCanvas,
  type SpecsCanvasController,
} from './webgl/specsCanvas';
import {
  DEFAULT_CONFIG,
  FINISH_META,
  FINISH_ORDER,
  MEDIA_ASSETS,
  SHOWCASE_STAGES,
  buildConfigKey,
  calculateConfigPrice,
  type BagItem,
  type CushionId,
  type EditionId,
  type FinishId,
  type ProductConfig,
} from './data/productConfig';
import { AcousticComparison } from './components/AcousticComparison';
import { Configurator } from './components/Configurator';
import { RoadFitFinale } from './components/RoadFitFinale';
import { EndingSection } from './components/EndingSection';
import { BagDrawer } from './components/BagDrawer';

gsap.registerPlugin(ScrollTrigger);

const BAG_STORAGE_KEY = 'kestrel_bag_v1';
const PRESET_STORAGE_KEY = 'kestrel_saved_build_v1';

type ConfigAction =
  | { type: 'SET_FINISH'; finish: FinishId }
  | { type: 'SET_CUSHION'; cushion: CushionId }
  | { type: 'SET_EDITION'; edition: EditionId }
  | { type: 'LOAD'; config: ProductConfig }
  | { type: 'RESET' };

function configReducer(
  state: ProductConfig,
  action: ConfigAction
): ProductConfig {
  switch (action.type) {
    case 'SET_FINISH':
      return { ...state, finish: action.finish };
    case 'SET_CUSHION':
      return { ...state, cushion: action.cushion };
    case 'SET_EDITION':
      return { ...state, edition: action.edition };
    case 'LOAD':
      return { ...action.config };
    case 'RESET':
      return { ...DEFAULT_CONFIG };
  }
}

function loadInitialConfig(): ProductConfig {
  try {
    const raw = window.localStorage.getItem(PRESET_STORAGE_KEY);
    if (!raw) return DEFAULT_CONFIG;
    const parsed = JSON.parse(raw) as Partial<ProductConfig>;
    if (
      parsed.finish &&
      parsed.finish in FINISH_META &&
      (parsed.cushion === 'lambskin' ||
        parsed.cushion === 'alcantara' ||
        parsed.cushion === 'merino') &&
      (parsed.edition === 'standard' ||
        parsed.edition === 'studio' ||
        parsed.edition === 'field')
    ) {
      return {
        finish: parsed.finish,
        cushion: parsed.cushion,
        edition: parsed.edition,
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return DEFAULT_CONFIG;
}

function loadInitialBag(): BagItem[] {
  try {
    const raw = window.localStorage.getItem(BAG_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as BagItem[]) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [config, dispatchConfig] = useReducer(
    configReducer,
    undefined,
    loadInitialConfig
  );
  const [bag, setBag] = useState<BagItem[]>(loadInitialBag);
  const [hasSavedPreset, setHasSavedPreset] = useState<boolean>(() => {
    try {
      return Boolean(window.localStorage.getItem(PRESET_STORAGE_KEY));
    } catch {
      return false;
    }
  });
  const [presetNotice, setPresetNotice] = useState<string | null>(null);
  const [activeStage, setActiveStage] = useState<number>(0);
  const [captionBlur, setCaptionBlur] = useState<boolean>(false);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [checkedOutOrder, setCheckedOutOrder] = useState<string | null>(null);

  const heroCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const specsCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const heroGlRef = useRef<HeroCanvasController | null>(null);
  const specsGlRef = useRef<SpecsCanvasController | null>(null);
  const heroStageRef = useRef<HTMLDivElement | null>(null);
  const tiltWrapRef = useRef<HTMLDivElement | null>(null);
  const shadowRef = useRef<HTMLDivElement | null>(null);
  const showcaseRef = useRef<HTMLElement | null>(null);
  const frameRefs = useRef<(HTMLElement | null)[]>([]);
  const bentoGridRef = useRef<HTMLDivElement | null>(null);
  const stageIdxRef = useRef<number>(0);
  const stageTimerRef = useRef<number | null>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const checkoutTimerRef = useRef<number | null>(null);

  const activeFinish = FINISH_META[config.finish];

  // Apply light/dark theme attribute on <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Synchronize CSS accent variables & WebGL canvas tints whenever finish changes
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--accent', activeFinish.accent);
    root.style.setProperty('--accent-hover', activeFinish.accentHover);
    heroGlRef.current?.setAccentColor(activeFinish.accent);
    specsGlRef.current?.setAccentColor(activeFinish.accent);
  }, [activeFinish.accent, activeFinish.accentHover]);

  // Persist shopping bag in localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(bag));
    } catch {
      // Ignore quota errors
    }
  }, [bag]);

  // Initialize WebGL alpine contours, 3D driver wireframe, Lenis, hero spring tilt, and ScrollTrigger showcase
  useEffect(() => {
    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const heroCtrl = initHeroCanvas(
      heroCanvasRef.current,
      FINISH_META[config.finish].accent
    );
    const specsCtrl = initSpecsCanvas(
      specsCanvasRef.current,
      FINISH_META[config.finish].accent
    );
    heroGlRef.current = heroCtrl;
    specsGlRef.current = specsCtrl;

    let lenis: InstanceType<typeof Lenis> | null = null;
    let lenisTicker: ((time: number) => void) | null = null;
    if (!prefersReduced) {
      lenis = new Lenis({
        duration: 1.0,
        easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
      });
      lenis.on('scroll', ScrollTrigger.update);
      lenisTicker = (time: number) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(lenisTicker);
      gsap.ticker.lagSmoothing(0);
    }

    let targetRotX = 0;
    let targetRotY = 0;
    let curRotX = 0;
    let curRotY = 0;
    let velX = 0;
    let velY = 0;
    let tiltTicker: (() => void) | null = null;

    const heroStage = heroStageRef.current;
    const onHeroMove = (e: PointerEvent) => {
      if (!heroStage) return;
      const rect = heroStage.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      targetRotY = nx * 9;
      targetRotX = -ny * 7;
    };
    const onHeroLeave = () => {
      targetRotX = 0;
      targetRotY = 0;
    };

    if (heroStage && tiltWrapRef.current && !prefersReduced) {
      heroStage.addEventListener('pointermove', onHeroMove);
      heroStage.addEventListener('pointerleave', onHeroLeave);
      tiltTicker = () => {
        const ax = (targetRotX - curRotX) * 0.085;
        const ay = (targetRotY - curRotY) * 0.085;
        velX = (velX + ax) * 0.8;
        velY = (velY + ay) * 0.8;
        curRotX += velX;
        curRotY += velY;
        if (tiltWrapRef.current) {
          tiltWrapRef.current.style.transform = `rotateX(${curRotX.toFixed(2)}deg) rotateY(${curRotY.toFixed(2)}deg)`;
        }
        if (shadowRef.current) {
          shadowRef.current.style.transform = `translateX(${(-curRotY * 1.6).toFixed(1)}px) scale(${1 - Math.abs(curRotX) * 0.01})`;
        }
      };
      gsap.ticker.add(tiltTicker);
    }

    const gsapCtx = gsap.context(() => {
      if (prefersReduced) return;

      const frames = frameRefs.current.filter(
        (el): el is HTMLElement => el !== null
      );
      if (showcaseRef.current && frames.length === SHOWCASE_STAGES.length) {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: showcaseRef.current,
            start: 'top top',
            end: '+=280%',
            pin: true,
            scrub: 0.65,
            onUpdate: (self: { progress: number }) => {
              const t = self.progress * 3.5;
              let nextIdx = 0;
              if (t >= 3.07) nextIdx = 3;
              else if (t >= 2.02) nextIdx = 2;
              else if (t >= 0.97) nextIdx = 1;

              if (nextIdx !== stageIdxRef.current) {
                stageIdxRef.current = nextIdx;
                setCaptionBlur(true);
                if (stageTimerRef.current !== null) {
                  window.clearTimeout(stageTimerRef.current);
                }
                stageTimerRef.current = window.setTimeout(() => {
                  stageTimerRef.current = null;
                  setActiveStage(nextIdx);
                  setCaptionBlur(false);
                }, 100);
              }
            },
          },
        });

        const wipeStarts = [0.25, 1.3, 2.35];
        frames.forEach((frame, i) => {
          if (i === 0) return;
          tl.fromTo(
            frame,
            { clipPath: 'inset(0 0 0 100%)' },
            { clipPath: 'inset(0 0 0 0%)', ease: 'none', duration: 0.8 },
            wipeStarts[i - 1]
          );
        });
        tl.set({}, {}, 3.5);
      }

      if (bentoGridRef.current) {
        gsap.from('.reveal-tile', {
          y: 26,
          scale: 0.97,
          opacity: 0,
          duration: 0.65,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: bentoGridRef.current,
            start: 'top 84%',
            once: true,
          },
        });
      }
    });

    return () => {
      if (stageTimerRef.current !== null) {
        window.clearTimeout(stageTimerRef.current);
        stageTimerRef.current = null;
      }
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
        noticeTimerRef.current = null;
      }
      if (checkoutTimerRef.current !== null) {
        window.clearTimeout(checkoutTimerRef.current);
        checkoutTimerRef.current = null;
      }
      heroCtrl.dispose();
      specsCtrl.dispose();
      heroGlRef.current = null;
      specsGlRef.current = null;
      gsapCtx.revert();
      if (tiltTicker) gsap.ticker.remove(tiltTicker);
      if (lenisTicker) gsap.ticker.remove(lenisTicker);
      lenis?.destroy();
      heroStage?.removeEventListener('pointermove', onHeroMove);
      heroStage?.removeEventListener('pointerleave', onHeroLeave);
    };
    // Run once on mount; accent updates flow through refs above
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Close drawer on Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && drawerOpen) {
        setDrawerOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  const showPresetNotice = useCallback((message: string) => {
    setPresetNotice(message);
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      noticeTimerRef.current = null;
      setPresetNotice(null);
    }, 2400);
  }, []);

  const selectStage = (idx: number) => {
    stageIdxRef.current = idx;
    setCaptionBlur(true);
    if (stageTimerRef.current !== null) {
      window.clearTimeout(stageTimerRef.current);
    }
    stageTimerRef.current = window.setTimeout(() => {
      stageTimerRef.current = null;
      setActiveStage(idx);
      setCaptionBlur(false);
    }, 100);
    frameRefs.current.forEach((frame, i) => {
      if (!frame) return;
      frame.style.clipPath =
        i <= idx ? 'inset(0 0 0 0%)' : 'inset(0 0 0 100%)';
    });
  };

  const handleSavePreset = () => {
    try {
      window.localStorage.setItem(PRESET_STORAGE_KEY, JSON.stringify(config));
      setHasSavedPreset(true);
      showPresetNotice('Build saved');
    } catch {
      showPresetNotice('Could not save build');
    }
  };

  const handleResetConfig = () => {
    dispatchConfig({ type: 'RESET' });
    showPresetNotice('Reset to default');
  };

  const handleAddToBag = () => {
    if (checkoutTimerRef.current !== null) {
      window.clearTimeout(checkoutTimerRef.current);
      checkoutTimerRef.current = null;
    }
    setCheckedOutOrder(null);

    const key = buildConfigKey(config);
    const unitPrice = calculateConfigPrice(config);

    setBag((prev) => {
      const existing = prev.find((item) => item.id === key);
      if (existing) {
        return prev.map((item) =>
          item.id === key ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [
        ...prev,
        {
          id: key,
          finish: config.finish,
          cushion: config.cushion,
          edition: config.edition,
          unitPrice,
          qty: 1,
        },
      ];
    });
    setDrawerOpen(true);
  };

  const handleUpdateBagQty = (id: string, delta: number) => {
    setBag((prev) =>
      prev
        .map((item) =>
          item.id === id ? { ...item, qty: item.qty + delta } : item
        )
        .filter((item) => item.qty > 0)
    );
  };

  const handleRemoveBagItem = (id: string) => {
    setBag((prev) => prev.filter((item) => item.id !== id));
  };

  const handleCheckout = () => {
    if (checkedOutOrder) return;
    const orderNum = `#KH-${Math.floor(1040 + Math.random() * 8900)}`;
    setCheckedOutOrder(orderNum);
    checkoutTimerRef.current = window.setTimeout(() => {
      checkoutTimerRef.current = null;
      setBag([]);
      setCheckedOutOrder(null);
      setDrawerOpen(false);
    }, 2200);
  };

  const handlePreviewOnRoad = () => {
    const el = document.getElementById('road-finale');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const totalQty = bag.reduce((sum, item) => sum + item.qty, 0);

  return (
    <>
      <div className="grain-overlay" aria-hidden="true" />

      {/* Top Bar Contract: Brand — 3 Nav Links — Bag / Theme Actions */}
      <header className="site-header" id="site-header">
        <div className="container header-inner">
          <a href="#hero" className="brand-lockup" aria-label="Kestrel Home">
            Kestrel
          </a>

          <nav className="header-nav" aria-label="Primary">
            <a href="#showcase" className="nav-link">
              Showcase
            </a>
            <a href="#acoustics" className="nav-link">
              Acoustics
            </a>
            <a href="#craft" className="nav-link">
              Craft
            </a>
            <a href="#configure" className="nav-link">
              Configure
            </a>
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="icon-btn theme-toggle"
              id="theme-toggle"
              aria-label="Toggle color theme"
              title="Switch light or dark theme"
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            >
              <svg
                id="theme-icon-sun"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="4.5" />
                <line x1="12" y1="2.5" x2="12" y2="5" />
                <line x1="12" y1="19" x2="12" y2="21.5" />
                <line x1="2.5" y1="12" x2="5" y2="12" />
                <line x1="19" y1="12" x2="21.5" y2="12" />
                <line x1="5.2" y1="5.2" x2="7" y2="7" />
                <line x1="17" y1="17" x2="18.8" y2="18.8" />
                <line x1="5.2" y1="18.8" x2="7" y2="17" />
                <line x1="17" y1="7" x2="18.8" y2="5.2" />
              </svg>
              <svg
                id="theme-icon-moon"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 12.8A8.8 8.8 0 1 1 11.2 3a6.9 6.9 0 0 0 9.8 9.8Z" />
              </svg>
            </button>
            <button
              type="button"
              className="bag-btn"
              id="bag-trigger"
              aria-label={`Open bag (${totalQty} items)`}
              onClick={() => setDrawerOpen(true)}
            >
              <span>Bag</span>
              <span className="bag-count tabular-nums" id="bag-count">
                {totalQty}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* SECTION 1: Split Hero with Interactive WebGL Drifting Alpine Contour Lines */}
        <section id="hero" className="hero">
          <canvas
            ref={heroCanvasRef}
            id="hero-gl-canvas"
            className="hero-canvas"
            aria-hidden="true"
          />

          <div className="container hero-grid">
            <div className="hero-copy">
              <p className="hero-kicker">
                Kestrel H1 · Wireless Reference · 58 h ANC
              </p>
              <h1 className="hero-title">Tuned for altitude.</h1>
              <p className="hero-sub">
                Machined aluminum wireless headphones engineered for studio
                clarity and high-altitude silence, balanced at 262 grams with a
                knurled steel crown.
              </p>

              <div className="hero-actions">
                <a href="#configure" className="btn btn-primary">
                  Configure H1 — ${calculateConfigPrice(config)}
                </a>
                <a href="#showcase" className="btn btn-ghost">
                  Explore
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <line x1="7" y1="7" x2="17" y2="17" />
                    <polyline points="17 8 17 17 8 17" />
                  </svg>
                </a>
              </div>
            </div>

            <div className="hero-stage" ref={heroStageRef} id="hero-stage">
              <div
                className="product-tilt-wrap"
                ref={tiltWrapRef}
                id="product-tilt-wrap"
              >
                <div className="hero-studio-frame">
                  {FINISH_ORDER.map((id) => {
                    const meta = FINISH_META[id];
                    const isActive = config.finish === id;
                    return (
                      <img
                        key={id}
                        src={meta.image}
                        alt={meta.alt}
                        referrerPolicy="no-referrer"
                        className={`hero-headphone-img${
                          isActive ? ' is-active' : ''
                        }`}
                      />
                    );
                  })}
                </div>
              </div>
              <div
                className="product-shadow"
                ref={shadowRef}
                aria-hidden="true"
              />

              <div
                className="hero-swatches"
                role="radiogroup"
                aria-label="Preview headphone colorway"
              >
                {FINISH_ORDER.map((key) => {
                  const meta = FINISH_META[key];
                  const isActive = config.finish === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="radio"
                      className={`swatch-btn${isActive ? ' is-active' : ''}`}
                      aria-checked={isActive}
                      aria-label={`${meta.name} colorway`}
                      onClick={() =>
                        dispatchConfig({ type: 'SET_FINISH', finish: key })
                      }
                    >
                      <span
                        className="swatch-dot"
                        style={{ backgroundColor: meta.swatch }}
                      />
                      <span className="swatch-label">{meta.shortName}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: Pinned 4-Angle Showcase */}
        <section id="showcase" ref={showcaseRef} className="showcase-pin">
          <div className="showcase-viewport" id="showcase-viewport">
            <div className="showcase-frames" id="showcase-frames">
              {SHOWCASE_STAGES.map((stage, i) => (
                <figure
                  key={stage.id}
                  ref={(el: HTMLElement | null) => {
                    frameRefs.current[i] = el;
                  }}
                  className={`showcase-frame ${stage.frameClass}${
                    i === 0 ? ' is-active' : ''
                  }`}
                  data-index={i}
                >
                  <img
                    src={stage.src}
                    alt={stage.alt}
                    referrerPolicy="no-referrer"
                    className="showcase-img"
                    style={{ objectPosition: stage.objectPosition }}
                  />
                </figure>
              ))}
            </div>

            <div className="showcase-hud">
              <div
                className={`showcase-caption${captionBlur ? ' is-blurring' : ''}`}
                id="showcase-caption"
              >
                <h2 className="caption-title" id="caption-title">
                  {SHOWCASE_STAGES[activeStage].title}
                </h2>
                <p className="caption-sub" id="caption-sub">
                  {SHOWCASE_STAGES[activeStage].sub}
                </p>
              </div>

              <div
                className="showcase-dots"
                role="tablist"
                aria-label="Showcase stages"
              >
                {SHOWCASE_STAGES.map((stage, i) => (
                  <button
                    key={stage.id}
                    type="button"
                    role="tab"
                    aria-selected={activeStage === i}
                    className={`stage-dot${activeStage === i ? ' is-active' : ''}`}
                    aria-label={`View ${stage.title}`}
                    onClick={() => selectStage(i)}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: Interactive Acoustic Comparison Slider */}
        <AcousticComparison accentColor={activeFinish.accent} />

        {/* SECTION 4: Asymmetric 3-Tile Craft Bento */}
        <section id="craft" className="bento-section">
          <div className="container">
            <div className="section-header-stack">
              <h2 className="section-title">Precision hardware.</h2>
            </div>

            <div className="bento-grid" ref={bentoGridRef}>
              <article className="bento-tile bento-tall reveal-tile">
                <img
                  src={MEDIA_ASSETS.craftMacro}
                  alt="Macro detail of Kestrel H1 knurled steel volume crown and anodized aluminum yoke"
                  className="bento-img"
                  referrerPolicy="no-referrer"
                />
                <div className="bento-footer">
                  <h3 className="bento-title">Knurled Steel Crown</h3>
                  <p className="bento-sub">
                    Weighted rotary volume and click-detent ANC control
                  </p>
                </div>
              </article>

              <article className="bento-tile bento-top reveal-tile">
                <img
                  src={MEDIA_ASSETS.alpineShowcase}
                  alt="Kestrel H1 headphones overlooking alpine mountains"
                  className="bento-img"
                  referrerPolicy="no-referrer"
                />
                <div className="bento-footer">
                  <h3 className="bento-title">Weather-Sealed Shell</h3>
                  <p className="bento-sub">
                    IPX4 gasketed mics for rain, mist, and cold ridges
                  </p>
                </div>
              </article>

              <article className="bento-tile bento-bottom reveal-tile">
                <canvas
                  ref={specsCanvasRef}
                  id="specs-gl-canvas"
                  className="specs-canvas"
                  aria-hidden="true"
                />
                <div className="bento-footer bento-footer-specs">
                  <div>
                    <h3 className="bento-title tabular-nums">40 mm</h3>
                    <p className="bento-sub">Beryllium-coated transducer</p>
                  </div>
                  <span className="spec-meta tabular-nums">
                    10 Hz – 40 kHz
                  </span>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* SECTION 5: Interactive Finish, Cushion & Edition Configurator */}
        <Configurator
          config={config}
          hasSavedPreset={hasSavedPreset}
          presetNotice={presetNotice}
          onChangeFinish={(finish) =>
            dispatchConfig({ type: 'SET_FINISH', finish })
          }
          onChangeCushion={(cushion) =>
            dispatchConfig({ type: 'SET_CUSHION', cushion })
          }
          onChangeEdition={(edition) =>
            dispatchConfig({ type: 'SET_EDITION', edition })
          }
          onSavePreset={handleSavePreset}
          onResetConfig={handleResetConfig}
          onAddToBag={handleAddToBag}
          onPreviewOnRoad={handlePreviewOnRoad}
        />

        {/* SECTION 6: Scroll-Pinned Alpine Road Fit Finale */}
        <RoadFitFinale
          finish={config.finish}
          onChangeFinish={(finish) =>
            dispatchConfig({ type: 'SET_FINISH', finish })
          }
        />
      </main>

      <EndingSection
        activeFinish={config.finish}
        onSelectFinish={(finish) =>
          dispatchConfig({ type: 'SET_FINISH', finish })
        }
        onSelectEdition={(edition) =>
          dispatchConfig({ type: 'SET_EDITION', edition })
        }
        onOpenBag={() => setDrawerOpen(true)}
      />

      <BagDrawer
        open={drawerOpen}
        items={bag}
        checkedOutOrder={checkedOutOrder}
        onClose={() => setDrawerOpen(false)}
        onUpdateQty={handleUpdateBagQty}
        onRemoveItem={handleRemoveBagItem}
        onCheckout={handleCheckout}
      />
    </>
  );
}
