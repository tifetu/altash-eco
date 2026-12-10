import { productService } from "../services/product.service.js";

export const getProducts = async (req, res) => {
  try {
    const { search, category, featured, material, page, limit } = req.query;

    const result = await productService.list({
      search,
      category,
      featured,
      material,
      page,
      limit,
    });
    return res.json({ success: true, ...result });
  } catch (error) {
    const statusCode = ["P1001", "P1002", "P1008", "P1009", "P1017"].includes(
      error.code,
    )
      ? 503
      : 500;
    return res.status(statusCode).json({
      success: false,
      message:
        statusCode === 503 ? "Database unavailable" : "Unable to load products",
    });
  }
};

export const getProductBySlug = async (req, res) => {
  try {
    const product = await productService.getBySlug(req.params.slug);
    if (!product) {
      return res
        .status(404)
        .json({ success: false, message: "Product not found" });
    }

    return res.json({ success: true, product });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Unable to load product" });
  }
};
