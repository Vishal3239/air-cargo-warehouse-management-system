import { Router } from "express";
import {
  createCargoReceivingController,
  getAllCargoReceivingController,
  getCargoReceivingByIdController,
  updateCargoReceivingController,
} from "../controllers/cargoReceiving.controller.js";

/**
 * Defines API endpoints for cargo receiving management.
 */
const cargoReceivingRouter = Router();

// Register incoming cargo.
cargoReceivingRouter.post("/", createCargoReceivingController);

// Retrieve all cargo receiving records.
cargoReceivingRouter.get("/", getAllCargoReceivingController);

// Retrieve a specific cargo receiving record.
cargoReceivingRouter.get("/:id", getCargoReceivingByIdController);

// Update an existing cargo receiving record.
cargoReceivingRouter.put("/:id", updateCargoReceivingController);

export default cargoReceivingRouter;