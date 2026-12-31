import { Router } from "express";
import {
  createWarehouseZoneController,
  getAllWarehouseZonesController,
  getWarehouseZoneByIdController,
  updateWarehouseZoneController,
  deleteWarehouseZoneController,
} from "../controllers/warehouseZone.controller.js";

/**
 * Defines REST API endpoints for warehouse zone management.
 */
const warehouseZoneRouter = Router();

// Create a new warehouse zone.
warehouseZoneRouter.post("/", createWarehouseZoneController);

// Retrieve all warehouse zones.
warehouseZoneRouter.get("/", getAllWarehouseZonesController);

// Retrieve a warehouse zone by ID.
warehouseZoneRouter.get("/:id", getWarehouseZoneByIdController);

// Update an existing warehouse zone.
warehouseZoneRouter.put("/:id", updateWarehouseZoneController);

// Delete a warehouse zone.
warehouseZoneRouter.delete("/:id", deleteWarehouseZoneController);

export default warehouseZoneRouter;