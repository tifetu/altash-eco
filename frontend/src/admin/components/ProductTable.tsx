import { Pencil, Trash2 } from "lucide-react";
import type { AdminProduct } from "../types";

type Props = {
  products: AdminProduct[];
  editProduct: (product: AdminProduct) => void;
  deleteProduct: (id: number) => void;
};

export default function ProductTable({
  products,
  editProduct,
  deleteProduct,
}: Props) {
  return (
    <div className="admin-table-wrap">
      <table className="admin-table">
        <thead>
          <tr>
            <th>Product</th>
            <th>Category</th>
            <th>Material</th>
            <th>Price</th>
            <th>Stock</th>
            <th>Status</th>
            <th aria-label="Actions" />
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <tr key={product.id}>
              <td>
                <div className="product-cell">
                  <img src={product.imageUrl} alt="" />
                  <div>
                    <strong>{product.name}</strong>
                    <small>{product.brand}</small>
                  </div>
                </div>
              </td>
              <td>{product.category}</td>
              <td>{product.material}</td>
              <td>${product.price.toFixed(2)}</td>
              <td>
                <span
                  className={product.stock <= 10 ? "stock-low" : "stock-ok"}
                >
                  {product.stock}
                </span>
              </td>
              <td>{product.featured ? "Featured" : "Standard"}</td>
              <td>
                <div className="row-actions">
                  <button
                    type="button"
                    aria-label={`Edit ${product.name}`}
                    onClick={() => editProduct(product)}
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${product.name}`}
                    onClick={() => deleteProduct(product.id)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
