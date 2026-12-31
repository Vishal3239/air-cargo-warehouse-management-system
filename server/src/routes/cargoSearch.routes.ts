
import { Router } from "express";
import { searchCargoController } from "../controllers/cargoSearch.controller.js";

/**
 * Defines API routes for cargo inventory search and filtering.
 */
const cargoSearchRouter = Router();

// Search cargo using query parameters and pagination.
cargoSearchRouter.get("/", searchCargoController);

export default cargoSearchRouter;
