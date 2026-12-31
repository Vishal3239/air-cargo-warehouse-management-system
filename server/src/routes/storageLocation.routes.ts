import { Router } from "express";
import {
  createStorageLocationController,
  getAllStorageLocationsController,
  getStorageLocationByIdController,
  updateStorageLocationController,
  deleteStorageLocationController,
} from "../controllers/storageLocation.controller.js";

/**
 * Defines REST API endpoints for storage location management.
 */
const storageLocationRouter = Router();

// Create a new storage location.
storageLocationRouter.post("/", createStorageLocationController);

// Retrieve all storage locations.
storageLocationRouter.get("/", getAllStorageLocationsController);

// Retrieve a storage location by ID.
storageLocationRouter.get("/:id", getStorageLocationByIdController);

// Update an existing storage location.
storageLocationRouter.put("/:id", updateStorageLocationController);

// Delete a storage location.
storageLocationRouter.delete("/:id", deleteStorageLocationController);

export default storageLocationRouter;