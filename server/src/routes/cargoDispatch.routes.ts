import { Router } from "express";
import {
  createDispatch,
  getAllDispatches,
  getDispatchesByCargo,
} from "../controllers/cargoDispatch.controller.js";

/**
 * Defines REST API routes for cargo dispatch management.
 */
const router = Router();

// Create a cargo dispatch record.
router.post("/", createDispatch);

// Retrieve all cargo dispatch records.
router.get("/", getAllDispatches);

// Retrieve dispatch history for a specific cargo.
router.get("/cargo/:id", getDispatchesByCargo);

export default router;