import { useState } from "react";
import type { FormEvent } from "react";
import { Plus, Trash2, X } from "lucide-react";
import type { AdminProduct, ProductMediaItem } from "../types";

type Props = {
  product: AdminProduct | null;
  close: () => void;
  save: (payload: Record<string, unknown>) => Promise<void>;
};

export default function ProductForm({ product, close, save }: Props) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [featured, setFeatured] = useState(Boolean(product?.featured));
  const [media, setMedia] = useState<ProductMediaItem[]>(product?.media ?? []);

  const addMediaRow = (type: "image" | "video") => {
    setMedia((current) => [...current, { type, url: "" }]);
  };

  const updateMediaRow = (index: number, patch: Partial<ProductMediaItem>) => {
    setMedia((current) =>
      current.map((item, idx) =>
        idx === index ? { ...item, ...patch } : item,
      ),
    );
  };

  const removeMediaRow = (index: number) => {
    setMedia((current) => current.filter((_, idx) => idx !== index));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    const form = new FormData(event.currentTarget);
    const cleanedMedia = media
      .map((item) => ({ type: item.type, url: item.url.trim() }))
      .filter((item) => item.url.length > 0);

    const payload = {
      name: form.get("name"),
      slug: form.get("slug"),
      description: form.get("description"),
      category: form.get("category"),
      brand: form.get("brand"),
      material: form.get("material"),
      price: Number(form.get("price")),
      comparePrice: form.get("comparePrice")
        ? Number(form.get("comparePrice"))
        : null,
      stock: Number(form.get("stock")),
      imageUrl: form.get("imageUrl"),
      media: cleanedMedia,
      badge: form.get("badge") || null,
      featured,
    };

    try {
      await save(payload);
      close();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to save product",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="admin-modal">
      <div className="admin-modal-backdrop" onClick={close} />
      <section className="product-form-panel">
        <header>
          <div>
            <p>Catalog</p>
            <h2>{product ? "Edit product" : "Add product"}</h2>
          </div>
          <button type="button" aria-label="Close" onClick={close}>
            <X size={20} />
          </button>
        </header>
        <form onSubmit={submit}>
          <div className="form-grid">
            <label>
              Product name
              <input name="name" defaultValue={product?.name ?? ""} required />
            </label>
            <label>
              Slug
              <input name="slug" defaultValue={product?.slug ?? ""} required />
            </label>
            <label>
              Brand
              <input
                name="brand"
                defaultValue={product?.brand ?? ""}
                required
              />
            </label>
            <label>
              Category
              <select
                name="category"
                defaultValue={product?.category ?? "Furniture"}
              >
                <option>Furniture</option>
                <option>Lighting</option>
                <option>Decor</option>
                <option>Textiles</option>
                <option>Dining</option>
                <option>Workspace</option>
              </select>
            </label>
            <label>
              Material
              <input
                name="material"
                defaultValue={product?.material ?? ""}
                required
              />
            </label>
            <label>
              Stock
              <input
                name="stock"
                type="number"
                min="0"
                defaultValue={product?.stock ?? 0}
                required
              />
            </label>
            <label>
              Price
              <input
                name="price"
                type="number"
                min="0"
                step="0.01"
                defaultValue={product?.price ?? ""}
                required
              />
            </label>
            <label>
              Compare price
              <input
                name="comparePrice"
                type="number"
                min="0"
                step="0.01"
                defaultValue={product?.comparePrice ?? ""}
              />
            </label>
            <label className="wide">
              Primary Image URL
              <input
                name="imageUrl"
                defaultValue={product?.imageUrl ?? ""}
                required
              />
            </label>
            <label>
              Badge
              <input name="badge" defaultValue={product?.badge ?? ""} />
            </label>
            <div className="wide media-editor">
              <div className="media-editor-head">
                <span>Gallery Images &amp; Videos</span>
                <div>
                  <button type="button" onClick={() => addMediaRow("image")}>
                    <Plus size={14} /> Add image
                  </button>
                  <button type="button" onClick={() => addMediaRow("video")}>
                    <Plus size={14} /> Add video
                  </button>
                </div>
              </div>
              {media.map((item, index) => (
                <div className="media-editor-row" key={index}>
                  <select
                    value={item.type}
                    onChange={(e) =>
                      updateMediaRow(index, {
                        type: e.target.value as "image" | "video",
                      })
                    }
                  >
                    <option value="image">Image</option>
                    <option value="video">Video</option>
                  </select>
                  <input
                    type="url"
                    value={item.url}
                    placeholder={
                      item.type === "video"
                        ? "https://... (.mp4 or YouTube URL)"
                        : "https://... (image URL)"
                    }
                    onChange={(e) =>
                      updateMediaRow(index, { url: e.target.value })
                    }
                    required
                  />
                  <button
                    type="button"
                    aria-label="Remove media"
                    onClick={() => removeMediaRow(index)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
            <label className="wide">
              Description
              <textarea
                name="description"
                defaultValue={product?.description ?? ""}
                required
              />
            </label>
          </div>
          <label className="feature-check">
            <input
              type="checkbox"
              checked={featured}
              onChange={(event) => setFeatured(event.target.checked)}
            />{" "}
            Featured product
          </label>
          {error && <p className="admin-error">{error}</p>}
          <footer>
            <button type="button" onClick={close}>
              Cancel
            </button>
            <button type="submit" disabled={submitting}>
              {submitting ? "Saving..." : "Save product"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
