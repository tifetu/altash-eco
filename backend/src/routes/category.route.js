import { Router } from "express";

export function categoryRoutes(controller) {
  const router = Router();
  router.get("/", controller.list);
  router.get("/:id", controller.getById);
  return router;
}
