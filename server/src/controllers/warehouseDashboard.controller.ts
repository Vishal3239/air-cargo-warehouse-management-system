import type { Request, Response } from "express";
import { getWarehouseDashboardStatistics } from "../services/warehouseDashboard.service.js";

/**
 * Handles warehouse dashboard statistics requests.
 * Returns warehouse capacity and cargo inventory statistics.
 */
export async function getWarehouseDashboardController(
  req: Request,
  res: Response,
) {
  try {
    const statistics = await getWarehouseDashboardStatistics();

    return res.status(200).json({
      success: true,
      message: "Warehouse dashboard statistics retrieved successfully",
      data: statistics,
    });
  } catch (error) {
    console.error("Warehouse dashboard statistics error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve warehouse dashboard statistics",
    });
  }
}