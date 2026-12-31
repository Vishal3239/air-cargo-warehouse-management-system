import { Router } from "express";
import {
  createWarehouseController,
  getAllWarehousesController,
  getWarehouseByIdController,
  updateWarehouseController,
  deleteWarehouseController,
  updateWarehouseStatusController,
} from "../controllers/warehouse.controller.js";

/**
 * Defines API endpoints for warehouse management.
 * Routes connect incoming HTTP requests to their respective controllers.
 */
const warehouseRouter = Router();

/**
 * Warehouse CRUD endpoints.
 */
warehouseRouter.post("/", createWarehouseController);
warehouseRouter.get("/", getAllWarehousesController);
warehouseRouter.get("/:id", getWarehouseByIdController);
warehouseRouter.put("/:id", updateWarehouseController);
warehouseRouter.delete("/:id", deleteWarehouseController);

/**
 * Endpoint for activating or deactivating a warehouse.
 */
warehouseRouter.patch("/:id/status", updateWarehouseStatusController);

export default warehouseRouter;