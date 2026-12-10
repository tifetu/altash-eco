import { motion, useReducedMotion } from "motion/react";
import type { Product } from "../types";

type Props = {
  products: Product[];
  openProduct: (product: Product) => void;
  seeAllDeals: () => void;
};

export default function DealsSection({
  products,
  openProduct,
  seeAllDeals,
}: Props) {
  const reduceMotion = useReducedMotion();
  const featured = products.filter((product) => product.featured).slice(0, 4);
  if (!featured.length) return null;

  return (
    <section className="deal-section">
      <div className="section-heading">
        <div>
          <span className="deal-tag">Today’s deals</span>
          <h2>Top home picks</h2>
        </div>
        <button type="button" onClick={seeAllDeals}>
          See all deals
        </button>
      </div>
      <div className="deal-grid">
        {featured.map((product, index) => (
          <motion.article
            className="deal-card"
            key={product.id}
            initial={reduceMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.38,
              delay: reduceMotion ? 0 : index * 0.07,
            }}
            whileHover={reduceMotion ? undefined : { y: -4 }}
          >
            <button
              type="button"
              className="deal-image"
              onClick={() => openProduct(product)}
            >
              <span className="discount">
                {product.comparePrice
                  ? `${Math.round((1 - product.price / product.comparePrice) * 100)}% off`
                  : "Deal"}
              </span>
              <img src={product.imageUrl} alt={product.name} />
            </button>
            <p className="deal-price">
              <small>Deal</small>
              <strong>${product.price.toFixed(2)}</strong>
              {product.comparePrice && (
                <del>${product.comparePrice.toFixed(2)}</del>
              )}
            </p>
            <h3>{product.name}</h3>
            <p className="delivery">FREE delivery</p>
          </motion.article>
        ))}
      </div>
    </section>
  );
}
