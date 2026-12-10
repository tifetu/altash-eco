import { z } from "zod";
import { addressService } from "../services/address.service.js";

const addressSchema = z.object({
  label: z.string().trim().min(1, "Label is required").max(60).default("Home"),
  fullName: z.string().trim().min(2, "Full name is required").max(160),
  phone: z
    .string()
    .trim()
    .regex(/^\d{10,15}$/, "Phone must be 10 to 15 digits"),
  street: z.string().trim().min(4, "Street address is required").max(255),
  city: z.string().trim().min(2, "City is required").max(100),
  isDefault: z.boolean().optional().default(false),
});

const parseId = (value) => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
};

export const getAddresses = async (req, res) => {
  try {
    const addresses = await addressService.list(req.user.id);
    return res.json({ success: true, addresses });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Unable to load addresses" });
  }
};

export const createAddress = async (req, res) => {
  const parsed = addressSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || "Invalid address data",
    });
  }

  try {
    const address = await addressService.create(req.user.id, parsed.data);

    return res.status(201).json({ success: true, address });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Unable to save address" });
  }
};

export const updateAddress = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid address ID" });
  }

  const parsed = addressSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || "Invalid address data",
    });
  }

  try {
    const address = await addressService.update(id, req.user.id, parsed.data);
    if (!address) {
      return res
        .status(404)
        .json({ success: false, message: "Address not found" });
    }

    return res.json({ success: true, address });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Unable to update address" });
  }
};

export const deleteAddress = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid address ID" });
  }

  try {
    const removed = await addressService.remove(id, req.user.id);
    if (!removed) {
      return res
        .status(404)
        .json({ success: false, message: "Address not found" });
    }
    return res.json({ success: true, message: "Address deleted" });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Unable to delete address" });
  }
};
