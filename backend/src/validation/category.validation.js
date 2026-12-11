import { badRequest } from "../shared/error.js";

// partial = true is used for updates, where every field is optional.
export function parseCategoryBody(body, { partial = false } = {}) {
  const input = body ?? {};
  const errors = {};
  const data = {};

  if (!partial || input.name !== undefined) {
    const name = typeof input.name === "string" ? input.name.trim() : "";
    if (name.length < 2 || name.length > 80)
      errors.name = "Name must be 2-80 characters";
    else data.name = name;
  }
  if (input.description !== undefined) {
    if (
      typeof input.description !== "string" ||
      input.description.length > 500
    ) {
      errors.description = "Description must be text up to 500 characters";
    } else data.description = input.description.trim();
  }
  if (input.isActive !== undefined) {
    if (typeof input.isActive !== "boolean")
      errors.isActive = "isActive must be true or false";
    else data.isActive = input.isActive;
  }

  if (Object.keys(errors).length) throw badRequest("Validation failed", errors);
  return data;
}

export function parseId(value) {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id < 1)
    throw badRequest("Invalid category id");
  return id;
}

export function parseListQuery(query) {
  const page = Math.min(Math.max(parseInt(query.page, 10) || 1, 1), 100000);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 10, 1), 100);
  const search = typeof query.search === "string" ? query.search.trim() : "";
  const isActive = { true: true, false: false }[query.isActive];
  return { page, limit, search, isActive };
}
