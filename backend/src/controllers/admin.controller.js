import { z } from "zod";
import { adminService } from "../services/admin.service.js";

const mediaUrlSchema = z
  .string()
  .trim()
  .min(1, "Valid media URL is required")
  .max(500)
  .refine((value) => {
    if (value.startsWith("/uploads/")) return true;
    try {
      const parsed = new URL(value);
      return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
      return false;
    }
  }, "Valid media URL is required")
  .transform((value) => {
    if (value.startsWith("/uploads/")) return value;
    try {
      const parsed = new URL(value);
      if (parsed.pathname.startsWith("/uploads/")) return parsed.pathname;
    } catch {
      return value;
    }
    return value;
  });

const productSchema = z.object({
  name: z.string().trim().min(2, "Product name is required").max(160),
  slug: z
    .string()
    .trim()
    .min(2, "Slug is required")
    .max(180)
    .regex(
      /^[a-z0-9-]+$/,
      "Slug must contain lowercase letters, numbers, and hyphens",
    ),
  description: z.string().trim().min(5, "Description is required"),
  category: z.string().trim().min(2, "Category is required").max(80),
  brand: z.string().trim().min(2, "Brand is required").max(80),
  material: z
    .string()
    .trim()
    .min(2, "Material is required")
    .max(80)
    .default("Mixed"),
  price: z.coerce.number().positive("Price must be greater than 0"),
  comparePrice: z
    .union([z.coerce.number().positive(), z.literal(""), z.null()])
    .optional()
    .transform((val) => (val === "" || val == null ? null : Number(val))),
  stock: z.coerce.number().int().min(0, "Stock cannot be negative").default(0),
  imageUrl: mediaUrlSchema,
  media: z
    .array(
      z.object({
        type: z.enum(["image", "video"]),
        url: mediaUrlSchema,
      }),
    )
    .optional()
    .default([]),
  badge: z
    .string()
    .trim()
    .max(40)
    .optional()
    .nullable()
    .transform((val) => (val ? val : null)),
  featured: z.coerce.boolean().default(false),
});

const orderStatusSchema = z.object({
  status: z.enum([
    "pending",
    "processing",
    "shipped",
    "delivered",
    "cancelled",
  ]),
});

const updateUserSchema = z
  .object({
    role: z.enum(["customer", "admin"]).optional(),
    status: z.enum(["active", "suspended"]).optional(),
  })
  .refine((data) => data.role !== undefined || data.status !== undefined, {
    message: "Provide role or status to update",
  });

const parsePositiveId = (value) => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
};

export const getDashboard = async (req, res) => {
  try {
    const stats = await adminService.dashboard();
    return res.json({ success: true, stats });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Unable to load dashboard data" });
  }
};

export const getProducts = async (req, res) => {
  try {
    const products = await adminService.products();
    return res.json({ success: true, products });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Unable to load products" });
  }
};

export const createProduct = async (req, res) => {
  const parsed = productSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || "Invalid product data",
    });
  }

  try {
    const product = await adminService.createProduct(parsed.data);
    return res.status(201).json({ success: true, product });
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "A product with that slug already exists",
      });
    }
    return res
      .status(400)
      .json({ success: false, message: "Unable to create product" });
  }
};

export const updateProduct = async (req, res) => {
  const id = parsePositiveId(req.params.id);
  if (!id) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid product ID" });
  }

  const parsed = productSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || "Invalid product data",
    });
  }

  try {
    const product = await adminService.updateProduct(id, parsed.data);
    return res.json({ success: true, product });
  } catch (error) {
    if (error.code === "P2025")
      return res
        .status(404)
        .json({ success: false, message: "Product not found" });
    if (error.code === "P2002")
      return res.status(409).json({
        success: false,
        message: "A product with that slug already exists",
      });
    return res
      .status(400)
      .json({ success: false, message: "Unable to update product" });
  }
};

export const deleteProduct = async (req, res) => {
  const id = parsePositiveId(req.params.id);
  if (!id) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid product ID" });
  }

  try {
    await adminService.deleteProduct(id);
    return res.json({ success: true, message: "Product deleted" });
  } catch (error) {
    if (error.code === "P2025")
      return res
        .status(404)
        .json({ success: false, message: "Product not found" });
    if (error.code === "P2003")
      return res.status(409).json({
        success: false,
        message: "Cannot delete a product that has existing orders",
      });
    return res
      .status(500)
      .json({ success: false, message: "Unable to delete product" });
  }
};

export const getOrders = async (req, res) => {
  try {
    const orders = await adminService.orders();
    return res.json({ success: true, orders });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Unable to load orders" });
  }
};

export const updateOrderStatus = async (req, res) => {
  const id = parsePositiveId(req.params.id);
  if (!id) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid order ID" });
  }

  const parsed = orderStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid order status" });
  }

  try {
    const result = await adminService.updateOrderStatus(id, parsed.data.status);
    if (result === "not-found")
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    if (result === "reopened")
      return res.status(409).json({
        success: false,
        message:
          "Cancelled orders cannot be reopened because stock was already restored",
      });
    return res.json({ success: true, order: result });
  } catch (error) {
    if (error.statusCode)
      return res
        .status(error.statusCode)
        .json({ success: false, message: error.message });
    if (error.code === "P2025")
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    return res
      .status(500)
      .json({ success: false, message: "Unable to update order" });
  }
};

export const getUsers = async (req, res) => {
  try {
    const users = await adminService.users();
    return res.json({ success: true, users });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Unable to load users" });
  }
};

export const updateUser = async (req, res) => {
  const id = parsePositiveId(req.params.id);
  if (!id) {
    return res.status(400).json({ success: false, message: "Invalid user ID" });
  }

  const parsed = updateUserSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || "Invalid user update",
    });
  }

  if (
    id === req.user.id &&
    (parsed.data.role === "customer" || parsed.data.status === "suspended")
  ) {
    return res.status(400).json({
      success: false,
      message: "You cannot demote or suspend your own admin account",
    });
  }

  try {
    const user = await adminService.updateUser(id, parsed.data);
    return res.json({ success: true, user });
  } catch (error) {
    if (error.code === "P2025")
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    return res
      .status(500)
      .json({ success: false, message: "Unable to update user" });
  }
};
