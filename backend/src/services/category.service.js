import { categoryRepository } from "../repositories/category.repository.js";

export const slugify = (text) =>
  text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const categoryError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

export const categoryService = {
  async list({ page, limit, search, isActive }) {
    const { items, total } = await categoryRepository.findAll({
      search,
      isActive,
      limit,
      offset: (page - 1) * limit,
    });
    return {
      items,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
    };
  },
  async getById(id) {
    const category = await categoryRepository.findById(id);
    if (!category) throw categoryError(404, "Category not found");
    return category;
  },
  async create({ name, description = "", isActive = true }) {
    const slug = slugify(name);
    if (!slug) throw categoryError(400, "Name must contain letters or numbers");
    if (await categoryRepository.existsNameOrSlug(name, slug)) {
      throw categoryError(409, "A category with this name already exists");
    }
    return categoryRepository.create({ name, slug, description, isActive });
  },
  async update(id, changes) {
    await categoryService.getById(id);
    const next = { ...changes };
    if (changes.name !== undefined) {
      next.slug = slugify(changes.name);
      if (!next.slug)
        throw categoryError(400, "Name must contain letters or numbers");
      if (
        await categoryRepository.existsNameOrSlug(changes.name, next.slug, id)
      ) {
        throw categoryError(409, "A category with this name already exists");
      }
    }
    return categoryRepository.update(id, next);
  },
  async remove(id) {
    await categoryService.getById(id);
    await categoryRepository.delete(id);
  },
};
