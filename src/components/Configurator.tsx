import {
  CUSHION_OPTIONS,
  EDITION_OPTIONS,
  FINISH_META,
  FINISH_ORDER,
  calculateConfigPrice,
  calculateConfigWeight,
  type CushionId,
  type EditionId,
  type FinishId,
  type ProductConfig,
} from '../data/productConfig';

interface ConfiguratorProps {
  config: ProductConfig;
  hasSavedPreset: boolean;
  presetNotice: string | null;
  onChangeFinish: (finish: FinishId) => void;
  onChangeCushion: (cushion: CushionId) => void;
  onChangeEdition: (edition: EditionId) => void;
  onSavePreset: () => void;
  onResetConfig: () => void;
  onAddToBag: () => void;
  onPreviewOnRoad: () => void;
}

export function Configurator({
  config,
  hasSavedPreset,
  presetNotice,
  onChangeFinish,
  onChangeCushion,
  onChangeEdition,
  onSavePreset,
  onResetConfig,
  onAddToBag,
  onPreviewOnRoad,
}: ConfiguratorProps) {
  const activeFinish = FINISH_META[config.finish];
  const activeCushion =
    CUSHION_OPTIONS.find((c) => c.id === config.cushion) ?? CUSHION_OPTIONS[0];
  const activeEdition =
    EDITION_OPTIONS.find((e) => e.id === config.edition) ?? EDITION_OPTIONS[0];
  const totalPrice = calculateConfigPrice(config);
  const totalWeight = calculateConfigWeight(config);

  return (
    <section id="configure" className="order-section">
      <div className="container order-grid">
        <div className="order-preview" id="order-preview">
          <div className="order-preview-frame">
            {FINISH_ORDER.map((id) => {
              const meta = FINISH_META[id];
              const isActive = config.finish === id;
              return (
                <img
                  key={id}
                  src={meta.image}
                  alt={meta.alt}
                  referrerPolicy="no-referrer"
                  className={`order-headphone-img${isActive ? ' is-active' : ''}`}
                />
              );
            })}
          </div>
          <div className="order-preview-meta">
            <span className="order-preview-name">{activeFinish.name}</span>
            <span aria-hidden="true">·</span>
            <span>{activeCushion.name}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{totalWeight} g</span>
          </div>
        </div>

        <div className="order-panel">
          <div className="order-heading-row">
            <div>
              <h2 className="section-title">Kestrel H1</h2>
              <p className="order-price-note">
                {activeFinish.shellSpec} · Free express shipping
              </p>
            </div>
            <p className="order-price tabular-nums" id="order-price">
              ${totalPrice}
            </p>
          </div>

          <div className="config-group">
            <div className="config-label-row">
              <span className="config-label">Finish</span>
              <span className="config-selected">{activeFinish.name}</span>
            </div>
            <div
              className="finish-grid"
              role="radiogroup"
              aria-label="Select headphone finish"
            >
              {FINISH_ORDER.map((key) => {
                const meta = FINISH_META[key];
                const isActive = config.finish === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="radio"
                    aria-checked={isActive}
                    className={`finish-card${isActive ? ' is-active' : ''}`}
                    onClick={() => onChangeFinish(key)}
                  >
                    <span
                      className="finish-swatch"
                      style={{ backgroundColor: meta.swatch }}
                    />
                    <span className="finish-card-text">
                      <span className="finish-card-name">{meta.name}</span>
                      <span className="finish-card-price tabular-nums">
                        {meta.priceDelta > 0 ? `+$${meta.priceDelta}` : 'Included'}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="config-group">
            <div className="config-label-row">
              <span className="config-label">Ear Cushions</span>
              <span className="config-selected">
                {activeCushion.isolationNote}
              </span>
            </div>
            <div
              className="option-row"
              role="radiogroup"
              aria-label="Select ear cushion material"
            >
              {CUSHION_OPTIONS.map((opt) => {
                const isActive = config.cushion === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={isActive}
                    className={`pill-option${isActive ? ' is-active' : ''}`}
                    onClick={() => onChangeCushion(opt.id)}
                  >
                    <span>{opt.name}</span>
                    {opt.priceDelta > 0 && (
                      <span className="option-delta tabular-nums">
                        +${opt.priceDelta}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <p className="config-helper">{activeCushion.detail}</p>
          </div>

          <div className="config-group">
            <div className="config-label-row">
              <span className="config-label">Edition</span>
              <span className="config-selected">{activeEdition.warranty}</span>
            </div>
            <div
              className="edition-list"
              role="radiogroup"
              aria-label="Select edition bundle"
            >
              {EDITION_OPTIONS.map((opt) => {
                const isActive = config.edition === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={isActive}
                    className={`edition-row${isActive ? ' is-active' : ''}`}
                    onClick={() => onChangeEdition(opt.id)}
                  >
                    <div className="edition-row-main">
                      <span className="edition-name">{opt.name}</span>
                      <span className="edition-includes">{opt.includes}</span>
                    </div>
                    <span className="edition-price tabular-nums">
                      ${opt.price}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="spec-list">
            <div className="spec-row">
              <span className="spec-key">Drivers</span>
              <span className="spec-val">40 mm beryllium-coated dynamic</span>
            </div>
            <div className="spec-row">
              <span className="spec-key">Wireless</span>
              <span className="spec-val">Bluetooth 5.4 · aptX Lossless · USB-C</span>
            </div>
            <div className="spec-row">
              <span className="spec-key">Battery</span>
              <span className="spec-val tabular-nums">58 h ANC on · 10 min for 6 h</span>
            </div>
            <div className="spec-row">
              <span className="spec-key">Weight</span>
              <span className="spec-val tabular-nums">{totalWeight} g</span>
            </div>
          </div>

          <div className="order-cta-stack">
            <button
              type="button"
              className="btn btn-primary btn-full"
              id="add-to-bag-btn"
              onClick={onAddToBag}
            >
              Add to Bag — ${totalPrice}
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-full"
              id="preview-road-btn"
              onClick={onPreviewOnRoad}
            >
              Preview on road
            </button>
            <div className="order-secondary-actions">
              <button
                type="button"
                className="text-action-btn"
                onClick={onSavePreset}
              >
                {hasSavedPreset ? 'Update saved build' : 'Save build'}
              </button>
              <button
                type="button"
                className="text-action-btn"
                onClick={onResetConfig}
              >
                Reset
              </button>
              {presetNotice && (
                <span className="preset-notice" role="status">
                  {presetNotice}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
