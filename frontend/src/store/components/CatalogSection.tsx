import { motion, useReducedMotion } from "motion/react";
import type { PaginationInfo, Product } from "../types";
import type { SortOption } from "../useStore";

type Props = {
  products: Product[];
  loading: boolean;
  error: string;
  retry: () => void;
  pagination: PaginationInfo;
  setPage: (page: number) => void;
  category: string;
  submittedSearch: string;
  sortBy: SortOption;
  inStockOnly: boolean;
  dealsOnly: boolean;
  setCategory: (value: string) => void;
  setSortBy: (value: SortOption) => void;
  setInStockOnly: (value: boolean) => void;
  setDealsOnly: (value: boolean) => void;
  addToCart: (product: Product) => void;
  openProduct: (product: Product) => void;
  categories?: string[];
};

const defaultCategories = [
  "All",
  "Furniture",
  "Lighting",
  "Decor",
  "Textiles",
  "Dining",
  "Workspace",
];

export default function CatalogSection({
  products,
  loading,
  error,
  retry,
  pagination,
  setPage,
  category,
  submittedSearch,
  sortBy,
  inStockOnly,
  dealsOnly,
  setCategory,
  setSortBy,
  setInStockOnly,
  setDealsOnly,
  addToCart,
  openProduct,
  categories = defaultCategories,
}: Props) {
  const reduceMotion = useReducedMotion();
  return (
    <section className="catalog" id="catalog">
      <div className="catalog-heading">
        <div>
          <p>
            {dealsOnly
              ? "Today’s Deals"
              : submittedSearch
                ? `Results for “${submittedSearch}”`
                : category === "All"
                  ? "Explore home & living"
                  : category}
          </p>
          <h2>
            {pagination.total > products.length
              ? `${products.length} of ${pagination.total} products`
              : `${products.length} products`}
          </h2>
        </div>
        <label>
          Sort by:
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
          >
            <option value="featured">Featured</option>
            <option value="price-low">Price: low to high</option>
            <option value="price-high">Price: high to low</option>
          </select>
        </label>
      </div>
      <div className="catalog-layout">
        <aside className="filters">
          <h3>Department</h3>
          {categories.map((item) => (
            <button
              type="button"
              key={item}
              className={category === item && !dealsOnly ? "active" : ""}
              onClick={() => {
                setDealsOnly(false);
                setCategory(item);
              }}
            >
              {item}
            </button>
          ))}
          <h3>Promotions</h3>
          <label>
            <input
              type="checkbox"
              checked={dealsOnly}
              onChange={(e) => setDealsOnly(e.target.checked)}
            />{" "}
            On sale
          </label>
          <h3>Availability</h3>
          <label>
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
            />{" "}
            In stock
          </label>
        </aside>
        <div className="product-grid">
          {loading ? (
            <p className="empty-state" role="status">
              Loading products…
            </p>
          ) : error ? (
            <div className="catalog-error" role="alert">
              <strong>We couldn’t load the catalog.</strong>
              <p>{error}</p>
              <button type="button" onClick={retry}>
                Try again
              </button>
            </div>
          ) : products.length ? (
            products.map((product) => {
              const outOfStock = product.stock <= 0;
              return (
                <motion.article
                  className="catalog-card"
                  key={product.id}
                  layout
                  initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? undefined : { opacity: 0, y: 8 }}
                  transition={{ duration: 0.28 }}
                >
                  <button
                    type="button"
                    className="catalog-image catalog-trigger"
                    onClick={() => openProduct(product)}
                  >
                    <span>{product.badge || product.brand}</span>
                    <img src={product.imageUrl} alt={product.name} />
                  </button>
                  <div className="catalog-info">
                    <p className="catalog-brand">{product.brand}</p>
                    <h3>
                      <button
                        type="button"
                        className="catalog-title-btn"
                        onClick={() => openProduct(product)}
                      >
                        {product.name}
                      </button>
                    </h3>
                    <p className="rating">
                      {product.reviewCount ? (
                        <>
                          <span>
                            {"★".repeat(Math.round(product.averageRating ?? 0))}
                            {"☆".repeat(
                              5 - Math.round(product.averageRating ?? 0),
                            )}
                          </span>{" "}
                          <small>({product.reviewCount})</small>
                        </>
                      ) : (
                        <small>No reviews yet</small>
                      )}
                    </p>
                    <p className="catalog-price">
                      <sup>$</sup>
                      <strong>{Math.floor(product.price)}</strong>
                      <small>.{product.price.toFixed(2).split(".")[1]}</small>
                      {product.comparePrice && (
                        <del className="catalog-compare">
                          ${product.comparePrice.toFixed(2)}
                        </del>
                      )}
                    </p>
                    <p className="shipping">FREE delivery available</p>
                    <p className={outOfStock ? "stock out-of-stock" : "stock"}>
                      {outOfStock
                        ? "Out of stock"
                        : product.stock <= 5
                          ? `Only ${product.stock} left`
                          : "In stock"}
                    </p>
                    <button
                      type="button"
                      disabled={outOfStock}
                      onClick={() => addToCart(product)}
                    >
                      {outOfStock ? "Unavailable" : "Add to cart"}
                    </button>
                  </div>
                </motion.article>
              );
            })
          ) : (
            <p className="empty-state">No products matched your selection.</p>
          )}
        </div>
      </div>
      {pagination.totalPages > 1 && (
        <nav className="catalog-pagination" aria-label="Product pages">
          <button
            type="button"
            disabled={pagination.page <= 1}
            onClick={() => {
              setPage(pagination.page - 1);
              document
                .querySelector("#catalog")
                ?.scrollIntoView({ behavior: "smooth" });
            }}
          >
            Previous
          </button>
          <span>
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            type="button"
            disabled={pagination.page >= pagination.totalPages}
            onClick={() => {
              setPage(pagination.page + 1);
              document
                .querySelector("#catalog")
                ?.scrollIntoView({ behavior: "smooth" });
            }}
          >
            Next
          </button>
        </nav>
      )}
    </section>
  );
}
