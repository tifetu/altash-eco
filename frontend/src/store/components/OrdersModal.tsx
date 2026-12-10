import { Package, X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type { Order, User } from "../types";
import { useDialogA11y } from "../useDialogA11y";

type Props = {
  open: boolean;
  user: User | null;
  orders: Order[];
  close: () => void;
  openAccount: () => void;
  cancelOrder: (orderId: number) => Promise<void>;
};

export default function OrdersModal({
  open,
  user,
  orders,
  close,
  openAccount,
  cancelOrder,
}: Props) {
  const reduceMotion = useReducedMotion();
  const panelRef = useDialogA11y<HTMLElement>(open, close);
  if (!open) return null;

  return (
    <div className="account-modal">
      <div className="account-backdrop" onClick={close} />
      <motion.section
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Your Orders"
        className="account-panel orders-panel"
        initial={reduceMotion ? false : { opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.24 }}
      >
        <button
          type="button"
          className="account-close"
          onClick={close}
          aria-label="Close orders"
        >
          <X size={20} />
        </button>
        <h2>Your Orders</h2>
        {!user ? (
          <div className="orders-empty">
            <Package size={36} />
            <p>Sign in to view your order history and track shipments.</p>
            <button
              type="button"
              className="yellow-button"
              onClick={() => {
                close();
                openAccount();
              }}
            >
              Sign in
            </button>
          </div>
        ) : !orders.length ? (
          <div className="orders-empty">
            <Package size={36} />
            <p>You have not placed any orders yet.</p>
          </div>
        ) : (
          <div className="orders-list">
            {orders.map((order) => (
              <article className="order-card" key={order.id}>
                <header>
                  <div>
                    <strong>{order.orderNumber}</strong>
                    <small>
                      {new Date(order.createdAt).toLocaleDateString()}
                    </small>
                  </div>
                  <span className={`order-status status-${order.status}`}>
                    {order.status}
                  </span>
                </header>
                <ul className="order-items">
                  {order.items.map((item) => (
                    <li key={item.id}>
                      <span>
                        {item.quantity} × {item.productName}
                      </span>
                      <span>${item.lineTotal.toFixed(2)}</span>
                    </li>
                  ))}
                </ul>
                {["pending", "processing"].includes(order.status) && (
                  <button
                    type="button"
                    className="cancel-order-btn"
                    onClick={async () => {
                      if (
                        !window.confirm(
                          "Cancel this order and restore its stock?",
                        )
                      )
                        return;
                      try {
                        await cancelOrder(order.id);
                      } catch (error) {
                        window.alert(
                          error instanceof Error
                            ? error.message
                            : "Unable to cancel order",
                        );
                      }
                    }}
                  >
                    Cancel order
                  </button>
                )}
                <footer>
                  <small>
                    Ship to: {order.shippingName}, {order.shippingCity}
                  </small>
                  <strong>Total: ${order.totalAmount.toFixed(2)}</strong>
                </footer>
              </article>
            ))}
          </div>
        )}
      </motion.section>
    </div>
  );
}
