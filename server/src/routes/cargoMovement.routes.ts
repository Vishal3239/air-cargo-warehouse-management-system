import { Router } from "express";
import {
  createMovement,
  getAllMovements,
  getMovementsByCargo,
} from "../controllers/cargoMovement.controller.js";

/**
 * Defines REST API routes for cargo movement history management.
 */
const router = Router();

// Create a cargo movement record.
router.post("/", createMovement);

// Retrieve all cargo movement history records.
router.get("/", getAllMovements);

// Retrieve movement history for a specific cargo.
router.get("/cargo/:id", getMovementsByCargo);

export default router;