import {
  CUSHION_OPTIONS,
  EDITION_OPTIONS,
  FINISH_META,
  type BagItem,
} from '../data/productConfig';

interface BagDrawerProps {
  open: boolean;
  items: BagItem[];
  checkedOutOrder: string | null;
  onClose: () => void;
  onUpdateQty: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onCheckout: () => void;
}

export function BagDrawer({
  open,
  items,
  checkedOutOrder,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onCheckout,
}: BagDrawerProps) {
  const totalPrice = items.reduce(
    (sum, item) => sum + item.unitPrice * item.qty,
    0
  );

  return (
    <>
      <div
        className="drawer-backdrop"
        id="drawer-backdrop"
        hidden={!open}
        onClick={onClose}
      />
      <aside
        className="bag-drawer"
        id="bag-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        hidden={!open}
      >
        <div className="drawer-header">
          <h2 id="drawer-title" className="drawer-title">
            Your Bag
          </h2>
          <button
            type="button"
            className="icon-btn"
            id="drawer-close"
            aria-label="Close bag"
            onClick={onClose}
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

        <div className="drawer-body">
          {checkedOutOrder ? (
            <div className="drawer-empty" role="status">
              <p className="checkout-confirm-title">
                Order {checkedOutOrder} confirmed
              </p>
              <p className="checkout-confirm-sub">
                Preparing shipment with complimentary express delivery.
              </p>
            </div>
          ) : items.length === 0 ? (
            <div className="drawer-empty">
              <p>Your bag is empty.</p>
              <a
                href="#configure"
                className="btn btn-primary btn-sm"
                onClick={onClose}
              >
                Configure H1
              </a>
            </div>
          ) : (
            <div className="drawer-items">
              {items.map((item) => {
                const finish = FINISH_META[item.finish];
                const cushion =
                  CUSHION_OPTIONS.find((c) => c.id === item.cushion)?.name ??
                  item.cushion;
                const edition =
                  EDITION_OPTIONS.find((e) => e.id === item.edition)?.name ??
                  item.edition;

                return (
                  <div key={item.id} className="bag-item">
                    <img
                      src={finish.image}
                      alt={finish.alt}
                      className="bag-item-thumb"
                      referrerPolicy="no-referrer"
                    />
                    <div className="bag-item-info">
                      <div className="bag-item-top">
                        <div className="bag-item-name">Kestrel H1</div>
                        <div className="bag-item-price tabular-nums">
                          ${item.unitPrice * item.qty}
                        </div>
                      </div>
                      <div className="bag-item-meta">
                        {finish.name} · {cushion} · {edition}
                      </div>
                      <div className="bag-qty-row">
                        <button
                          type="button"
                          className="qty-btn"
                          aria-label="Decrease quantity"
                          onClick={() => onUpdateQty(item.id, -1)}
                        >
                          −
                        </button>
                        <span className="bag-qty tabular-nums">{item.qty}</span>
                        <button
                          type="button"
                          className="qty-btn"
                          aria-label="Increase quantity"
                          onClick={() => onUpdateQty(item.id, 1)}
                        >
                          +
                        </button>
                        <button
                          type="button"
                          className="bag-remove-btn"
                          onClick={() => onRemoveItem(item.id)}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {!checkedOutOrder && items.length > 0 && (
          <div className="drawer-footer">
            <div className="drawer-sub-row">
              <span>Express Shipping</span>
              <span>Free</span>
            </div>
            <div className="drawer-total-row">
              <span>Total</span>
              <span className="drawer-total tabular-nums">${totalPrice}</span>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-full"
              id="checkout-btn"
              onClick={onCheckout}
            >
              Checkout — ${totalPrice}
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
