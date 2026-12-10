import { z } from "zod";
import { orderService } from "../services/order.service.js";

const createOrderSchema = z.object({
  shippingName: z.string().trim().min(2, "Full name is required").max(160),
  shippingPhone: z
    .string()
    .trim()
    .regex(/^\d{10,15}$/, "Phone must be 10 to 15 digits"),
  shippingAddress: z
    .string()
    .trim()
    .min(4, "Shipping address is required")
    .max(255),
  shippingCity: z.string().trim().min(2, "City is required").max(100),
  notes: z.string().trim().max(500).optional().nullable(),
  items: z
    .array(
      z.object({
        productId: z.coerce.number().int().positive(),
        quantity: z.coerce.number().int().min(1).max(99),
      }),
    )
    .min(1, "Cart cannot be empty"),
});

export const createOrder = async (req, res) => {
  const parsed = createOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || "Invalid order data",
    });
  }

  const {
    shippingName,
    shippingPhone,
    shippingAddress,
    shippingCity,
    notes,
    items,
  } = parsed.data;

  try {
    const order = await orderService.createForUser(
      req.user.id,
      {
        shippingName,
        shippingPhone,
        shippingAddress,
        shippingCity,
        notes: notes || null,
      },
      items,
    );

    return res.status(201).json({ success: true, order });
  } catch (error) {
    if (error.statusCode) {
      return res
        .status(error.statusCode)
        .json({ success: false, message: error.message });
    }
    return res
      .status(500)
      .json({ success: false, message: "Unable to place order" });
  }
};

export const getMyOrders = async (req, res) => {
  try {
    const orders = await orderService.listForUser(req.user.id);
    return res.json({ success: true, orders });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Unable to load orders" });
  }
};

export const cancelMyOrder = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid order ID" });
  }

  try {
    const order = await orderService.cancelForUser(req.user.id, id);
    return res.json({ success: true, order });
  } catch (error) {
    if (error.statusCode) {
      return res
        .status(error.statusCode)
        .json({ success: false, message: error.message });
    }
    if (error.code === "P2025") {
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    }
    return res
      .status(500)
      .json({ success: false, message: "Unable to cancel order" });
  }
};

export const getMyOrderById = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid order ID" });
  }

  try {
    const order = await orderService.getForUser(req.user.id, id);
    if (!order) {
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    }
    return res.json({ success: true, order });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Unable to load order" });
  }
};
