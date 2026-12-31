import { Router } from "express";
import {
  createCargoInspectionController,
  getAllCargoInspectionsController,
  getCargoInspectionByIdController,
  updateCargoInspectionController,
  deleteCargoInspectionController,
} from "../controllers/cargoInspection.controller.js";

/**
 * Defines REST API endpoints for cargo inspection management.
 */
const cargoInspectionRouter = Router();

// Create a new cargo inspection record.
cargoInspectionRouter.post("/", createCargoInspectionController);

// Retrieve all cargo inspection records.
cargoInspectionRouter.get("/", getAllCargoInspectionsController);

// Retrieve a cargo inspection record by ID.
cargoInspectionRouter.get("/:id", getCargoInspectionByIdController);

// Update an existing cargo inspection record.
cargoInspectionRouter.put("/:id", updateCargoInspectionController);

// Delete a cargo inspection record.
cargoInspectionRouter.delete("/:id", deleteCargoInspectionController);

export default cargoInspectionRouter;