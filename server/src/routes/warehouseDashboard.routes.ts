
import { Router } from "express";
import { getWarehouseDashboardController } from "../controllers/warehouseDashboard.controller.js";

/**
 * Defines API routes for warehouse dashboard statistics.
 */
const warehouseDashboardRouter = Router();

// Retrieve warehouse capacity and cargo inventory statistics.
warehouseDashboardRouter.get("/", getWarehouseDashboardController);

export default warehouseDashboardRouter;
