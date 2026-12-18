import { useEffect, useState } from 'react';
import {
  FINISH_META,
  FINISH_ORDER,
  type EditionId,
  type FinishId,
} from '../data/productConfig';

type InfoTopic = 'warranty' | 'shipping' | 'privacy';

interface EndingSectionProps {
  activeFinish: FinishId;
  onSelectFinish: (finish: FinishId) => void;
  onSelectEdition: (edition: EditionId) => void;
  onOpenBag: () => void;
}

const INFO_CONTENT: Record<InfoTopic, { title: string; body: string }> = {
  warranty: {
    title: 'Warranty & Returns',
    body: 'Every Kestrel H1 includes 2-year hardware coverage (3-year on Studio and Field kits), replaceable ear cushions, and 30-day open-box returns with prepaid express pickup.',
  },
  shipping: {
    title: 'Shipping & Support',
    body: 'All orders include complimentary tracked express delivery within 2–4 business days. Reach our acoustic engineering desk anytime at support@kestrelaudio.com.',
  },
  privacy: {
    title: 'Privacy Policy',
    body: 'Your saved build presets and bag items stay stored locally inside your browser. No personal analytics, cookies, or third-party tracking scripts are collected on this page.',
  },
};

const SOCIAL_HANDLES = [
  { id: 'fb', label: 'Facebook', handle: 'facebook.com/kestrelaudio' },
  { id: 'x', label: 'X', handle: '@kestrelaudio on X' },
  { id: 'ig', label: 'Instagram', handle: '@kestrelaudio on Instagram' },
  { id: 'yt', label: 'YouTube', handle: 'youtube.com/@kestrelaudio' },
] as const;

export function EndingSection({
  activeFinish,
  onSelectFinish,
  onSelectEdition,
  onOpenBag,
}: EndingSectionProps) {
  const [openTopic, setOpenTopic] = useState<InfoTopic | null>(null);
  const [socialNotice, setSocialNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!openTopic) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenTopic(null);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [openTopic]);

  const jumpToSection = (id: string) => {
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleFinishCardClick = (finish: FinishId) => {
    onSelectFinish(finish);
    jumpToSection('configure');
  };

  const handleEditionClick = (edition: EditionId) => {
    onSelectEdition(edition);
    jumpToSection('configure');
  };

  return (
    <div className="ending-wrap">
      {/* 4-Column Finish Strip (inspired by editorial ingredient strip) */}
      <section className="finishes-strip-section" aria-label="Anodized finishes">
        <div className="container">
          <div className="finishes-strip-grid">
            {FINISH_ORDER.map((id) => {
              const meta = FINISH_META[id];
              const isSelected = activeFinish === id;
              return (
                <button
                  key={id}
                  type="button"
                  className={`finish-strip-card${
                    isSelected ? ' is-active' : ''
                  }`}
                  onClick={() => handleFinishCardClick(id)}
                  aria-label={`Select ${meta.name} finish`}
                >
                  <div className="finish-strip-media">
                    <img
                      src={meta.image}
                      alt={meta.alt}
                      className="finish-strip-img"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <span className="finish-strip-label">{meta.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Solid Deep Alpine-Pine Footer Band */}
      <footer className="site-footer-band">
        <div className="container">
          <div className="footer-band-grid">
            {/* Column 1: Products */}
            <div className="footer-col">
              <h3 className="footer-col-heading">Products</h3>
              <ul className="footer-link-list">
                <li>
                  <button
                    type="button"
                    className="footer-link-btn"
                    onClick={() => jumpToSection('hero')}
                  >
                    Kestrel H1
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    className="footer-link-btn"
                    onClick={() => handleEditionClick('standard')}
                  >
                    Standard Edition
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    className="footer-link-btn"
                    onClick={() => handleEditionClick('studio')}
                  >
                    Studio Kit
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    className="footer-link-btn"
                    onClick={() => handleEditionClick('field')}
                  >
                    Field Kit
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    className="footer-link-btn"
                    onClick={() => jumpToSection('configure')}
                  >
                    Configure Yours
                  </button>
                </li>
              </ul>
            </div>

            {/* Column 2: Support & Sections */}
            <div className="footer-col">
              <h3 className="footer-col-heading">Contact</h3>
              <ul className="footer-link-list">
                <li>
                  <button
                    type="button"
                    className="footer-link-btn"
                    onClick={() => setOpenTopic('shipping')}
                  >
                    Contact &amp; Shipping
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    className="footer-link-btn"
                    onClick={() => setOpenTopic('warranty')}
                  >
                    Warranty &amp; Returns
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    className="footer-link-btn"
                    onClick={() => jumpToSection('acoustics')}
                  >
                    Hybrid ANC Specs
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    className="footer-link-btn"
                    onClick={() => jumpToSection('road-finale')}
                  >
                    Road Fit View
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    className="footer-link-btn"
                    onClick={() => setOpenTopic('privacy')}
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    className="footer-link-btn"
                    onClick={onOpenBag}
                  >
                    View Order Bag
                  </button>
                </li>
              </ul>
            </div>

            {/* Column 3: Social Media */}
            <div className="footer-col">
              <h3 className="footer-col-heading">Social Media</h3>
              <div className="footer-social-row">
                {SOCIAL_HANDLES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="footer-social-btn"
                    aria-label={item.label}
                    onClick={() => setSocialNotice(item.handle)}
                  >
                    {item.id === 'fb' && (
                      <svg
                        width="19"
                        height="19"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                      </svg>
                    )}
                    {item.id === 'x' && (
                      <svg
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
                        <path d="M4 4l16 16" />
                        <path d="M20 4L4 20" />
                      </svg>
                    )}
                    {item.id === 'ig' && (
                      <svg
                        width="19"
                        height="19"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <rect x="3" y="3" width="18" height="18" rx="5" />
                        <circle cx="12" cy="12" r="4" />
                        <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" />
                      </svg>
                    )}
                    {item.id === 'yt' && (
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <rect x="2.5" y="5" width="19" height="14" rx="4" />
                        <polygon points="10 9.5 15.5 12 10 14.5 10 9.5" fill="currentColor" stroke="none" />
                      </svg>
                    )}
                  </button>
                ))}
              </div>
              {socialNotice && (
                <p className="footer-social-note" role="status">
                  {socialNotice}
                </p>
              )}
            </div>

            {/* Column 4: Stacked Monogram Brand Lockup */}
            <div className="footer-brand-column">
              <button
                type="button"
                className="footer-monogram-btn"
                onClick={() => jumpToSection('hero')}
                aria-label="Back to top"
              >
                <span className="footer-monogram-glyph">k.</span>
                <span className="footer-monogram-word">kestrel</span>
              </button>
            </div>
          </div>

          <div className="footer-legal-bar">
            <p className="footer-legal-copy">
              © 2026 Kestrel Audio. All rights reserved. Designed for alpine
              silence and studio reference listening. Specifications and finish
              previews are shown for demonstration purposes.
            </p>
          </div>
        </div>
      </footer>

      {/* Accessible Info Modal for Warranty / Shipping / Privacy */}
      {openTopic && (
        <div
          className="footer-modal-backdrop"
          onClick={() => setOpenTopic(null)}
        >
          <div
            className="footer-modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="footer-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="footer-modal-head">
              <h3 id="footer-modal-title" className="footer-modal-title">
                {INFO_CONTENT[openTopic].title}
              </h3>
              <button
                type="button"
                className="icon-btn"
                aria-label="Close details"
                onClick={() => setOpenTopic(null)}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
            <p className="footer-modal-body">{INFO_CONTENT[openTopic].body}</p>
            <div className="footer-modal-tabs">
              {(['shipping', 'warranty', 'privacy'] as InfoTopic[]).map(
                (topic) => (
                  <button
                    key={topic}
                    type="button"
                    className={`footer-modal-tab${
                      openTopic === topic ? ' is-active' : ''
                    }`}
                    onClick={() => setOpenTopic(topic)}
                  >
                    {topic === 'shipping'
                      ? 'Shipping'
                      : topic === 'warranty'
                        ? 'Warranty'
                        : 'Privacy'}
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
