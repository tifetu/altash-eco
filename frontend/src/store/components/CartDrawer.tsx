import { Minus, Plus, ShoppingCart, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { api } from "../api";
import type { Address, CartItem, Order, User } from "../types";
import { useDialogA11y } from "../useDialogA11y";

type Props = {
  open: boolean;
  items: CartItem[];
  count: number;
  subtotal: number;
  user: User | null;
  close: () => void;
  changeQuantity: (id: number, amount: number) => void;
  clearCart: () => void;
  refreshProducts: () => Promise<void>;
  openAccount: () => void;
};

export default function CartDrawer({
  open,
  items,
  count,
  subtotal,
  user,
  close,
  changeQuantity,
  clearCart,
  refreshProducts,
  openAccount,
}: Props) {
  const [checkingOut, setCheckingOut] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);
  const reduceMotion = useReducedMotion();
  const drawerRef = useDialogA11y<HTMLElement>(open, close);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [shippingName, setShippingName] = useState("");
  const [shippingPhone, setShippingPhone] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [shippingCity, setShippingCity] = useState("");
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(
    null,
  );

  useEffect(() => {
    if (!checkingOut || !user) return;
    api
      .addresses()
      .then((list) => {
        setAddresses(list);
        const preferred = list.find((addr) => addr.isDefault) ?? list[0];
        if (preferred) {
          setSelectedAddressId(preferred.id);
          setShippingName(preferred.fullName);
          setShippingPhone(preferred.phone);
          setShippingAddress(preferred.street);
          setShippingCity(preferred.city);
        } else {
          setShippingName(`${user.first_name} ${user.last_name}`);
          setShippingPhone(user.phone ?? "");
        }
      })
      .catch(() => {
        setShippingName(`${user.first_name} ${user.last_name}`);
        setShippingPhone(user.phone ?? "");
      });
  }, [checkingOut, user]);

  const pickAddress = (addr: Address) => {
    setSelectedAddressId(addr.id);
    setShippingName(addr.fullName);
    setShippingPhone(addr.phone);
    setShippingAddress(addr.street);
    setShippingCity(addr.city);
  };

  const startCheckout = () => {
    if (!user) {
      close();
      openAccount();
      return;
    }
    setError("");
    setCheckingOut(true);
  };

  const submitOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    const form = new FormData(event.currentTarget);

    try {
      const order = await api.createOrder({
        shippingName,
        shippingPhone,
        shippingAddress,
        shippingCity,
        notes: String(form.get("notes") ?? "") || undefined,
        items: items.map((item) => ({
          productId: item.id,
          quantity: item.quantity,
        })),
      });
      setPlacedOrder(order);
      setCheckingOut(false);
      clearCart();
      await refreshProducts();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to place order",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            className="amazon-overlay"
            onClick={close}
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
        )}
      </AnimatePresence>
      <motion.aside
        ref={drawerRef}
        tabIndex={-1}
        role="dialog"
        aria-modal={open || undefined}
        aria-label={checkingOut ? "Checkout" : "Shopping cart"}
        aria-hidden={!open}
        className={`amazon-cart ${open ? "open" : ""}`}
        initial={reduceMotion ? false : { x: "100%" }}
        animate={{ x: open ? "0%" : "100%" }}
        transition={{ type: "spring", stiffness: 280, damping: 28 }}
      >
        <header>
          <h2>{checkingOut ? "Checkout" : "Shopping cart"}</h2>
          <button type="button" aria-label="Close cart" onClick={close}>
            <X size={22} />
          </button>
        </header>
        {placedOrder ? (
          <div className="cart-empty">
            <h3>Order confirmed</h3>
            <p>
              Order <strong>{placedOrder.orderNumber}</strong> has been placed.
            </p>
            <p>
              Total: <strong>${placedOrder.totalAmount.toFixed(2)}</strong>
            </p>
            <button
              type="button"
              onClick={() => {
                setPlacedOrder(null);
                close();
              }}
            >
              Continue shopping
            </button>
          </div>
        ) : !items.length ? (
          <div className="cart-empty">
            <ShoppingCart size={44} />
            <h3>Your cart is empty</h3>
            <button type="button" onClick={close}>
              Continue shopping
            </button>
          </div>
        ) : checkingOut ? (
          <form className="checkout-form" onSubmit={submitOrder}>
            <div className="checkout-summary-line">
              <span>{count} item(s)</span>
              <strong>${subtotal.toFixed(2)}</strong>
            </div>
            {addresses.length > 0 && (
              <div className="saved-address-picker">
                <span>Saved addresses</span>
                <div className="saved-address-pills">
                  {addresses.map((addr) => (
                    <button
                      type="button"
                      key={addr.id}
                      className={selectedAddressId === addr.id ? "active" : ""}
                      onClick={() => pickAddress(addr)}
                    >
                      {addr.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <label>
              Full name
              <input
                value={shippingName}
                onChange={(e) => setShippingName(e.target.value)}
                required
              />
            </label>
            <label>
              Phone number
              <input
                value={shippingPhone}
                onChange={(e) => setShippingPhone(e.target.value)}
                pattern="[0-9]{10,15}"
                required
              />
            </label>
            <label>
              Street address
              <input
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                placeholder="123 Main St, Apt 4"
                required
              />
            </label>
            <label>
              City
              <input
                value={shippingCity}
                onChange={(e) => setShippingCity(e.target.value)}
                placeholder="Addis Ababa"
                required
              />
            </label>
            <label>
              Delivery notes (optional)
              <textarea
                name="notes"
                rows={2}
                placeholder="Gate code, preferred time..."
              />
            </label>
            {error && <p className="auth-error">{error}</p>}
            <div className="checkout-actions">
              <button
                type="button"
                className="secondary-btn"
                onClick={() => setCheckingOut(false)}
              >
                Back
              </button>
              <button
                type="submit"
                className="yellow-button"
                disabled={submitting}
              >
                {submitting
                  ? "Placing order..."
                  : `Place order ($${subtotal.toFixed(2)})`}
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="cart-items">
              {items.map((item) => (
                <div className="cart-row" key={item.id}>
                  <img src={item.imageUrl} alt={item.name} />
                  <div>
                    <h3>{item.name}</h3>
                    <p className={item.stock > 0 ? "in-stock" : "out-of-stock"}>
                      {item.stock <= 0
                        ? "Out of stock"
                        : item.stock <= 5
                          ? `Only ${item.stock} left`
                          : "In stock"}
                    </p>
                    <strong>${item.price.toFixed(2)}</strong>
                    <div className="qty-control">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => changeQuantity(item.id, -1)}
                      >
                        <Minus size={13} />
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        disabled={item.quantity >= item.stock}
                        onClick={() => changeQuantity(item.id, 1)}
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="cart-summary">
              <p>
                Subtotal ({count} items):{" "}
                <strong>${subtotal.toFixed(2)}</strong>
              </p>
              <button type="button" onClick={startCheckout}>
                {user ? "Proceed to checkout" : "Sign in to checkout"}
              </button>
            </div>
          </>
        )}
      </motion.aside>
    </>
  );
}
