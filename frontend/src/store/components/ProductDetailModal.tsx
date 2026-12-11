import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Play, X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { reviewsApi } from "../api";
import type { Product, ProductMediaItem, Review, User } from "../types";
import { useDialogA11y } from "../useDialogA11y";

const toVideoEmbedUrl = (rawUrl: string): string | null => {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.hostname.includes("youtu.be")) {
      const id = parsed.pathname.replace("/", "").trim();
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (parsed.hostname.includes("youtube.com")) {
      const id = parsed.searchParams.get("v");
      if (id) return `https://www.youtube.com/embed/${id}`;
      if (parsed.pathname.startsWith("/embed/")) return rawUrl;
    }
    if (parsed.hostname.includes("vimeo.com")) {
      const id = parsed.pathname.replace(/^\/+/, "").split("/")[0];
      return /^\d+$/.test(id) ? `https://player.vimeo.com/video/${id}` : null;
    }
    return null;
  } catch {
    return null;
  }
};

type Props = {
  product: Product | null;
  user: User | null;
  close: () => void;
  addToCart: (product: Product) => void;
  openAccount: () => void;
  refreshProducts: () => Promise<void>;
};

export default function ProductDetailModal({
  product,
  user,
  close,
  addToCart,
  openAccount,
  refreshProducts,
}: Props) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [averageRating, setAverageRating] = useState(0);
  const [reviewCount, setReviewCount] = useState(0);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [activeMediaIndex, setActiveMediaIndex] = useState(0);
  const reduceMotion = useReducedMotion();
  const panelRef = useDialogA11y<HTMLElement>(Boolean(product), close);

  const gallery = useMemo<ProductMediaItem[]>(() => {
    if (!product) return [];

    const normalizeUrl = (url: string) => {
      if (!url) return "";
      if (url.startsWith("/uploads/")) {
        return `${import.meta.env.VITE_API_URL?.replace(/\/api\/v1\/?$/, "") || "http://localhost:5000"}${url}`;
      }
      return url;
    };

    const base: ProductMediaItem[] = [
      { type: "image", url: normalizeUrl(product.imageUrl) },
    ];

    for (const item of product.media ?? []) {
      const url = normalizeUrl(item.url);
      const type =
        String(item.type).toLowerCase() === "video" ? "video" : "image";
      if (
        url &&
        url !== base[0].url &&
        !base.some((entry) => entry.url === url)
      ) {
        base.push({ type, url });
      }
    }
    return base;
  }, [product]);

  useEffect(() => {
    setActiveMediaIndex(0);
  }, [product?.id]);

  const loadReviews = useCallback(async (productId: number) => {
    try {
      const data = await reviewsApi.list(productId);
      setReviews(data.reviews);
      setAverageRating(data.averageRating);
      setReviewCount(data.reviewCount);
    } catch {
      setReviews([]);
    }
  }, []);

  useEffect(() => {
    if (!product) return;
    let cancelled = false;
    reviewsApi
      .list(product.id)
      .then((data) => {
        if (cancelled) return;
        setError("");
        setReviews(data.reviews);
        setAverageRating(data.averageRating);
        setReviewCount(data.reviewCount);
      })
      .catch(() => {
        if (cancelled) return;
        setError("");
        setReviews([]);
      });
    return () => {
      cancelled = true;
    };
  }, [product]);

  if (!product) return null;

  const outOfStock = product.stock <= 0;

  const submitReview = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await reviewsApi.submit(product.id, { rating, comment });
      setComment("");
      await Promise.all([loadReviews(product.id), refreshProducts()]);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to submit review",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="account-modal">
      <div className="account-backdrop" onClick={close} />
      <motion.section
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={product.name}
        className="account-panel product-detail-panel"
        initial={reduceMotion ? false : { opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.24 }}
      >
        <button
          type="button"
          className="account-close"
          onClick={close}
          aria-label="Close product details"
        >
          <X size={20} />
        </button>
        <div className="product-detail-grid">
          <div className="product-gallery">
            {(() => {
              const activeItem = gallery[activeMediaIndex] ??
                gallery[0] ?? { type: "image" as const, url: product.imageUrl };
              const embedUrl =
                activeItem.type === "video"
                  ? toVideoEmbedUrl(activeItem.url)
                  : null;

              return (
                <>
                  <div className="product-gallery-stage">
                    {activeItem.type === "video" ? (
                      embedUrl ? (
                        <iframe
                          src={embedUrl}
                          title={`${product.name} video`}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      ) : (
                        <video src={activeItem.url} controls playsInline />
                      )
                    ) : (
                      <img src={activeItem.url} alt={product.name} />
                    )}
                  </div>
                  {gallery.length > 1 && (
                    <div
                      className="product-gallery-thumbs"
                      role="list"
                      aria-label="Product media thumbnails"
                    >
                      {gallery.map((item, index) => (
                        <button
                          type="button"
                          key={`${item.type}-${item.url}-${index}`}
                          className={`gallery-thumb ${index === activeMediaIndex ? "active" : ""}`}
                          onClick={() => setActiveMediaIndex(index)}
                          aria-label={
                            item.type === "video"
                              ? `Play product video ${index + 1}`
                              : `View product image ${index + 1}`
                          }
                        >
                          {item.type === "video" ? (
                            <span className="thumb-video-badge">
                              <Play size={16} />
                              <span>Video</span>
                            </span>
                          ) : (
                            <img src={item.url} alt="" />
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              );
            })()}
          </div>
          <div className="product-detail-info">
            <p className="catalog-brand">
              {product.brand} · {product.category}
            </p>
            <h2>{product.name}</h2>
            <p className="rating">
              {reviewCount > 0
                ? `${"★".repeat(Math.round(averageRating))}${"☆".repeat(5 - Math.round(averageRating))} ${averageRating} (${reviewCount} review${reviewCount === 1 ? "" : "s"})`
                : "No reviews yet"}
            </p>
            <p className="detail-price">
              <strong>${product.price.toFixed(2)}</strong>
              {product.comparePrice && (
                <del>${product.comparePrice.toFixed(2)}</del>
              )}
            </p>
            <p className="detail-description">{product.description}</p>
            <p className="detail-meta">
              <strong>Material:</strong> {product.material}
            </p>
            <p className={outOfStock ? "out-of-stock" : "in-stock"}>
              {outOfStock
                ? "Out of stock"
                : product.stock <= 5
                  ? `Only ${product.stock} left in stock`
                  : `In stock (${product.stock} available)`}
            </p>
            <button
              type="button"
              className="yellow-button"
              disabled={outOfStock}
              onClick={() => {
                addToCart(product);
                close();
              }}
            >
              {outOfStock ? "Out of stock" : "Add to cart"}
            </button>
          </div>
        </div>

        <div className="product-reviews-section">
          <h3>Customer Reviews</h3>
          {user ? (
            <form className="review-form" onSubmit={submitReview}>
              <div className="review-rating-row">
                <label>
                  Rating
                  <select
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                  >
                    <option value={5}>5 ★ — Excellent</option>
                    <option value={4}>4 ★ — Good</option>
                    <option value={3}>3 ★ — Average</option>
                    <option value={2}>2 ★ — Fair</option>
                    <option value={1}>1 ★ — Poor</option>
                  </select>
                </label>
              </div>
              <label>
                Your review
                <textarea
                  rows={2}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share your thoughts on quality, fit, or finish..."
                  minLength={3}
                  required
                />
              </label>
              {error && <p className="auth-error">{error}</p>}
              <button
                type="submit"
                className="secondary-btn"
                disabled={submitting}
              >
                {submitting ? "Submitting..." : "Submit review"}
              </button>
            </form>
          ) : (
            <p className="review-signin-prompt">
              <button
                type="button"
                onClick={() => {
                  close();
                  openAccount();
                }}
              >
                Sign in
              </button>{" "}
              to leave a review.
            </p>
          )}

          <div className="review-list">
            {reviews.length ? (
              reviews.map((review) => (
                <article className="review-card" key={review.id}>
                  <header>
                    <strong>{review.authorName}</strong>
                    <span className="review-stars">
                      {"★".repeat(review.rating)}
                      {"☆".repeat(5 - review.rating)}
                    </span>
                  </header>
                  <p>{review.comment}</p>
                  <small>
                    {new Date(review.createdAt).toLocaleDateString()}
                  </small>
                </article>
              ))
            ) : (
              <p className="address-empty">
                Be the first to review this product.
              </p>
            )}
          </div>
        </div>
      </motion.section>
    </div>
  );
}
