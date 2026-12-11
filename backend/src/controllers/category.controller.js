import { categoryService } from "../services/category.service.js";
import {
  parseCategoryBody,
  parseId,
  parseListQuery,
} from "../validation/category.validation.js";

const sendError = (res, error) =>
  res.status(error.status || 500).json({
    success: false,
    message: error.status ? error.message : "Unable to process category",
  });

export const categoryController = {
  async list(req, res) {
    try {
      const result = await categoryService.list(parseListQuery(req.query));
      return res.json({ success: true, ...result });
    } catch (error) {
      return sendError(res, error);
    }
  },
  async getById(req, res) {
    try {
      const category = await categoryService.getById(parseId(req.params.id));
      return res.json({ success: true, category });
    } catch (error) {
      return sendError(res, error);
    }
  },
  async create(req, res) {
    try {
      const category = await categoryService.create(
        parseCategoryBody(req.body),
      );
      return res.status(201).json({ success: true, category });
    } catch (error) {
      return sendError(res, error);
    }
  },
  async update(req, res) {
    try {
      const category = await categoryService.update(
        parseId(req.params.id),
        parseCategoryBody(req.body, { partial: true }),
      );
      return res.json({ success: true, category });
    } catch (error) {
      return sendError(res, error);
    }
  },
  async remove(req, res) {
    try {
      await categoryService.remove(parseId(req.params.id));
      return res.status(204).end();
    } catch (error) {
      return sendError(res, error);
    }
  },
};
