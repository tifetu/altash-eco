import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { ImagePlus, Trash2, Video, X } from "lucide-react";
import type { AdminProduct, ProductMediaItem } from "../types";
import { uploadFile } from "../upload/uploadFile";
import { adminApi } from "../api";

type Props = {
  product: AdminProduct | null;
  close: () => void;
  save: (payload: Record<string, unknown>) => Promise<void>;
};

const IMAGE_TYPES = "image/jpeg,image/png,image/webp,image/gif,image/avif";
const VIDEO_TYPES = "video/mp4,video/webm,video/quicktime";

export default function ProductForm({ product, close, save }: Props) {
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(0);
  const [error, setError] = useState("");
  const [featured, setFeatured] = useState(Boolean(product?.featured));
  const [imageUrl, setImageUrl] = useState(product?.imageUrl ?? "");
  const [media, setMedia] = useState<ProductMediaItem[]>(product?.media ?? []);
  const [categories, setCategories] = useState<string[]>([
    "Furniture",
    "Lighting",
    "Decor",
    "Textiles",
    "Dining",
    "Workspace",
  ]);

  useEffect(() => {
    let cancelled = false;
    adminApi
      .categories()
      .then((data) => {
        if (cancelled) return;
        const names = (data.items ?? [])
          .map((category: { name: string }) => category.name)
          .filter((name: string) => name.length > 0);
        if (names.length) setCategories(names);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  // Uploads the chosen files one by one and hands each returned URL to onDone.
  const handleFiles = async (
    event: ChangeEvent<HTMLInputElement>,
    onDone: (url: string) => void,
  ) => {
    const input = event.target;
    const files = Array.from(input.files ?? []);
    input.value = ""; // lets the same file be picked again
    if (files.length === 0) return;

    setError("");
    setUploading((count) => count + 1);
    try {
      for (const file of files) {
        onDone(await uploadFile(file));
      }
    } catch (uploadError) {
      setError(
        uploadError instanceof Error ? uploadError.message : "Upload failed",
      );
    } finally {
      setUploading((count) => count - 1);
    }
  };

  const addMedia = (type: "image" | "video") => (url: string) => {
    setMedia((current) => [...current, { type, url }]);
  };

  const removeMedia = (index: number) => {
    setMedia((current) => current.filter((_, idx) => idx !== index));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (!imageUrl) {
      setError("Choose a primary image");
      return;
    }
    setSubmitting(true);
    const form = new FormData(event.currentTarget);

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
      imageUrl,
      media: media.map((item) => ({ type: item.type, url: item.url })),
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
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
                {product?.category &&
                  !categories.includes(product.category) && (
                    <option value={product.category}>{product.category}</option>
                  )}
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
              Primary Image
              <input
                type="file"
                accept={IMAGE_TYPES}
                onChange={(e) => handleFiles(e, setImageUrl)}
              />
              {imageUrl && (
                <img className="media-preview" src={imageUrl} alt="Primary" />
              )}
            </label>
            <label>
              Badge
              <input name="badge" defaultValue={product?.badge ?? ""} />
            </label>
            <div className="wide media-editor">
              <div className="media-editor-head">
                <span>Gallery Images &amp; Videos</span>
                <div>
                  <label className="file-button">
                    <ImagePlus size={14} /> Add images
                    <input
                      type="file"
                      accept={IMAGE_TYPES}
                      multiple
                      onChange={(e) => handleFiles(e, addMedia("image"))}
                    />
                  </label>
                  <label className="file-button">
                    <Video size={14} /> Add videos
                    <input
                      type="file"
                      accept={VIDEO_TYPES}
                      multiple
                      onChange={(e) => handleFiles(e, addMedia("video"))}
                    />
                  </label>
                </div>
              </div>
              {media.map((item, index) => (
                <div className="media-editor-row" key={`${item.url}-${index}`}>
                  {item.type === "image" ? (
                    <img className="media-preview" src={item.url} alt="" />
                  ) : (
                    <video
                      className="media-preview"
                      src={item.url}
                      preload="metadata"
                      muted
                    />
                  )}
                  <span>{item.type === "image" ? "Image" : "Video"}</span>
                  <button
                    type="button"
                    aria-label="Remove media"
                    onClick={() => removeMedia(index)}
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
            <button type="submit" disabled={submitting || uploading > 0}>
              {uploading > 0
                ? "Uploading..."
                : submitting
                  ? "Saving..."
                  : "Save product"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
