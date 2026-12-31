import type { Request, Response } from "express";
import { searchCargo } from "../services/cargoSearch.service.js";

/**
 * Handles cargo inventory search and filtering requests.
 * Returns matching cargo records with pagination details.
 */
export async function searchCargoController(
  req: Request,
  res: Response,
) {
  try {
    const result = await searchCargo(
      req.query as Record<string, unknown>,
    );

    return res.status(200).json({
      success: true,
      message: "Cargo search completed successfully",
      data: result,
    });
  } catch (error) {
    console.error("Cargo search error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to search cargo inventory",
    });
  }
}