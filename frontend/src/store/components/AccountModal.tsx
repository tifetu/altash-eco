import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { MapPin, Trash2, X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { api } from "../api";
import type { Address, User } from "../types";
import { useDialogA11y } from "../useDialogA11y";

type Props = {
  open: boolean;
  user: User | null;
  setUser: (user: User | null) => void;
  close: () => void;
};
type AccountTab = "profile" | "security" | "addresses";

export default function AccountModal({ open, user, setUser, close }: Props) {
  const [mode, setMode] = useState<"login" | "register" | "forgot">("login");
  const [tab, setTab] = useState<AccountTab>("profile");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [addingAddress, setAddingAddress] = useState(false);
  const reduceMotion = useReducedMotion();
  const panelRef = useDialogA11y<HTMLElement>(open, close);

  const loadAddresses = useCallback(async () => {
    if (!user) return;
    try {
      const list = await api.addresses();
      setAddresses(list);
    } catch {
      setAddresses([]);
    }
  }, [user]);

  useEffect(() => {
    if (!open || !user || tab !== "addresses") return;
    let cancelled = false;
    api
      .addresses()
      .then((list) => {
        if (!cancelled) setAddresses(list);
      })
      .catch(() => {
        if (!cancelled) setAddresses([]);
      });
    return () => {
      cancelled = true;
    };
  }, [open, user, tab]);

  if (!open) return null;

  const submitAuth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setSubmitting(true);
    const form = new FormData(event.currentTarget);
    if (mode === "forgot") return;
    const payload =
      mode === "register"
        ? {
            firstName: form.get("firstName"),
            lastName: form.get("lastName"),
            email: form.get("email"),
            phone: form.get("phone"),
            password: form.get("password"),
          }
        : { email: form.get("email"), password: form.get("password") };

    try {
      const authenticatedUser = await api.authenticate(mode, payload);
      setUser(authenticatedUser);
      close();
    } catch (requestError) {
      setError(
        requestError instanceof Error ? requestError.message : "Request failed",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const submitForgot = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setSubmitting(true);
    const form = new FormData(event.currentTarget);

    try {
      await api.forgotPassword(String(form.get("email") ?? ""));
      setNotice("If the account exists, a reset email was sent.");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to request reset",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const submitProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setSubmitting(true);
    const form = new FormData(event.currentTarget);

    try {
      const updated = await api.updateProfile({
        firstName: String(form.get("firstName") ?? ""),
        lastName: String(form.get("lastName") ?? ""),
        phone: String(form.get("phone") ?? ""),
      });
      setUser(updated);
      setNotice("Profile updated.");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to update profile",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const submitPassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setSubmitting(true);
    const formElement = event.currentTarget;
    const form = new FormData(formElement);

    try {
      await api.changePassword({
        currentPassword: String(form.get("currentPassword") ?? ""),
        newPassword: String(form.get("newPassword") ?? ""),
      });
      formElement.reset();
      setNotice("Password changed successfully.");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to update password",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const submitAddress = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setSubmitting(true);
    const form = new FormData(event.currentTarget);

    try {
      await api.createAddress({
        label: String(form.get("label") ?? "Home"),
        fullName: String(form.get("fullName") ?? ""),
        phone: String(form.get("phone") ?? ""),
        street: String(form.get("street") ?? ""),
        city: String(form.get("city") ?? ""),
        isDefault: Boolean(form.get("isDefault")),
      });
      setAddingAddress(false);
      setNotice("Address saved.");
      await loadAddresses();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to save address",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const setDefaultAddress = async (id: number) => {
    await api.updateAddress(id, { isDefault: true });
    await loadAddresses();
  };

  const removeAddress = async (id: number) => {
    await api.deleteAddress(id);
    await loadAddresses();
  };

  const logout = async () => {
    await api.logout();
    setUser(null);
    setError("");
    setNotice("");
  };

  return (
    <div className="account-modal">
      <div className="account-backdrop" onClick={close} />
      <motion.section
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={user ? "Account settings" : "Account sign in"}
        className={`account-panel ${user ? "account-panel-wide" : ""}`}
        initial={reduceMotion ? false : { opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.24 }}
      >
        <button
          type="button"
          className="account-close"
          onClick={close}
          aria-label="Close account"
        >
          <X size={20} />
        </button>
        {user ? (
          <>
            <p className="signed-label">Signed in as {user.email}</p>
            <h2>
              {user.first_name} {user.last_name}
            </h2>
            <div className="auth-switch account-tabs">
              <button
                type="button"
                className={tab === "profile" ? "active" : ""}
                onClick={() => {
                  setTab("profile");
                  setError("");
                  setNotice("");
                }}
              >
                Profile
              </button>
              <button
                type="button"
                className={tab === "addresses" ? "active" : ""}
                onClick={() => {
                  setTab("addresses");
                  setError("");
                  setNotice("");
                }}
              >
                Addresses
              </button>
              <button
                type="button"
                className={tab === "security" ? "active" : ""}
                onClick={() => {
                  setTab("security");
                  setError("");
                  setNotice("");
                }}
              >
                Security
              </button>
            </div>

            {tab === "profile" && (
              <form onSubmit={submitProfile}>
                <div className="name-fields">
                  <label>
                    First name
                    <input
                      name="firstName"
                      defaultValue={user.first_name}
                      required
                    />
                  </label>
                  <label>
                    Last name
                    <input
                      name="lastName"
                      defaultValue={user.last_name}
                      required
                    />
                  </label>
                </div>
                <label>
                  Phone
                  <input
                    name="phone"
                    defaultValue={user.phone}
                    pattern="[0-9]{10}"
                    required
                  />
                </label>
                {error && <p className="auth-error">{error}</p>}
                {notice && <p className="auth-notice">{notice}</p>}
                <button
                  type="submit"
                  className="yellow-button"
                  disabled={submitting}
                >
                  {submitting ? "Saving..." : "Save profile"}
                </button>
              </form>
            )}

            {tab === "security" && (
              <form onSubmit={submitPassword}>
                <label>
                  Current password
                  <input name="currentPassword" type="password" required />
                </label>
                <label>
                  New password
                  <input
                    name="newPassword"
                    type="password"
                    minLength={8}
                    required
                  />
                </label>
                {error && <p className="auth-error">{error}</p>}
                {notice && <p className="auth-notice">{notice}</p>}
                <button
                  type="submit"
                  className="yellow-button"
                  disabled={submitting}
                >
                  {submitting ? "Updating..." : "Update password"}
                </button>
              </form>
            )}

            {tab === "addresses" && (
              <div className="address-book">
                {addingAddress ? (
                  <form onSubmit={submitAddress}>
                    <div className="name-fields">
                      <label>
                        Label
                        <input name="label" defaultValue="Home" required />
                      </label>
                      <label>
                        Full name
                        <input
                          name="fullName"
                          defaultValue={`${user.first_name} ${user.last_name}`}
                          required
                        />
                      </label>
                    </div>
                    <label>
                      Phone
                      <input
                        name="phone"
                        defaultValue={user.phone}
                        pattern="[0-9]{10,15}"
                        required
                      />
                    </label>
                    <label>
                      Street address
                      <input name="street" placeholder="123 Bole Rd" required />
                    </label>
                    <label>
                      City
                      <input name="city" placeholder="Addis Ababa" required />
                    </label>
                    <label className="checkbox-inline">
                      <input type="checkbox" name="isDefault" /> Set as default
                    </label>
                    {error && <p className="auth-error">{error}</p>}
                    <div className="checkout-actions">
                      <button
                        type="button"
                        className="secondary-btn"
                        onClick={() => setAddingAddress(false)}
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="yellow-button"
                        disabled={submitting}
                      >
                        {submitting ? "Saving..." : "Save address"}
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="address-list">
                      {addresses.length ? (
                        addresses.map((addr) => (
                          <article className="address-card" key={addr.id}>
                            <div className="address-card-head">
                              <strong>
                                <MapPin size={14} /> {addr.label}
                              </strong>
                              {addr.isDefault && (
                                <span className="default-pill">Default</span>
                              )}
                            </div>
                            <p>
                              {addr.fullName} · {addr.phone}
                            </p>
                            <p>
                              {addr.street}, {addr.city}
                            </p>
                            <div className="address-card-actions">
                              {!addr.isDefault && (
                                <button
                                  type="button"
                                  onClick={() => setDefaultAddress(addr.id)}
                                >
                                  Set default
                                </button>
                              )}
                              <button
                                type="button"
                                aria-label="Delete address"
                                onClick={() => removeAddress(addr.id)}
                              >
                                <Trash2 size={14} /> Remove
                              </button>
                            </div>
                          </article>
                        ))
                      ) : (
                        <p className="address-empty">No saved addresses yet.</p>
                      )}
                    </div>
                    {notice && <p className="auth-notice">{notice}</p>}
                    <button
                      type="button"
                      className="yellow-button"
                      onClick={() => {
                        setAddingAddress(true);
                        setError("");
                        setNotice("");
                      }}
                    >
                      Add new address
                    </button>
                  </>
                )}
              </div>
            )}

            <button type="button" className="signout-link" onClick={logout}>
              Sign out
            </button>
          </>
        ) : (
          <>
            <h2>
              {mode === "login"
                ? "Sign in"
                : mode === "register"
                  ? "Create account"
                  : "Reset password"}
            </h2>
            <div className="auth-switch">
              <button
                type="button"
                className={mode === "login" ? "active" : ""}
                onClick={() => setMode("login")}
              >
                Sign in
              </button>
              <button
                type="button"
                className={mode === "register" ? "active" : ""}
                onClick={() => setMode("register")}
              >
                Register
              </button>
              <button
                type="button"
                className={mode === "forgot" ? "active" : ""}
                onClick={() => setMode("forgot")}
              >
                Forgot
              </button>
            </div>
            {mode === "forgot" ? (
              <form onSubmit={submitForgot}>
                <label>
                  Email
                  <input name="email" type="email" required />
                </label>
                {error && <p className="auth-error">{error}</p>}
                {notice && <p className="auth-notice">{notice}</p>}
                <button
                  type="submit"
                  className="yellow-button"
                  disabled={submitting}
                >
                  {submitting ? "Sending..." : "Send reset email"}
                </button>
              </form>
            ) : (
              <form onSubmit={submitAuth}>
                {mode === "register" && (
                  <div className="name-fields">
                    <label>
                      First name
                      <input name="firstName" required />
                    </label>
                    <label>
                      Last name
                      <input name="lastName" required />
                    </label>
                  </div>
                )}
                <label>
                  Email
                  <input name="email" type="email" required />
                </label>
                {mode === "register" && (
                  <label>
                    Phone
                    <input name="phone" pattern="[0-9]{10}" required />
                  </label>
                )}
                <label>
                  Password
                  <input
                    name="password"
                    type="password"
                    minLength={8}
                    required
                  />
                </label>
                {error && <p className="auth-error">{error}</p>}
                <button
                  type="submit"
                  className="yellow-button"
                  disabled={submitting}
                >
                  {submitting
                    ? "Please wait..."
                    : mode === "login"
                      ? "Continue"
                      : "Create account"}
                </button>
              </form>
            )}
          </>
        )}
      </motion.section>
    </div>
  );
}
