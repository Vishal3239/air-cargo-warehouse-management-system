import { Router } from "express";
import {
  createWarehouseInventoryController,
  getAllWarehouseInventoryController,
  getWarehouseInventoryByIdController,
  updateWarehouseInventoryController,
  deleteWarehouseInventoryController,
} from "../controllers/warehouseInventory.controller.js";

/**
 * Defines REST API endpoints for warehouse inventory management.
 */
const warehouseInventoryRouter = Router();

// Create a new warehouse inventory record.
warehouseInventoryRouter.post("/", createWarehouseInventoryController);

// Retrieve all warehouse inventory records.
warehouseInventoryRouter.get("/", getAllWarehouseInventoryController);

// Retrieve a warehouse inventory record by ID.
warehouseInventoryRouter.get("/:id", getWarehouseInventoryByIdController);

// Update an existing warehouse inventory record.
warehouseInventoryRouter.put("/:id", updateWarehouseInventoryController);

// Delete a warehouse inventory record.
warehouseInventoryRouter.delete("/:id", deleteWarehouseInventoryController);

export default warehouseInventoryRouter;