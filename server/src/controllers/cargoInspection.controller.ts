import type { Request, Response } from "express";
import {
  createCargoInspectionSchema,
  updateCargoInspectionSchema,
} from "../validators/cargoInspection.validator.js";
import * as cargoInspectionService from "../services/cargoInspection.service.js";

/**
 * Creates a cargo inspection record.
 */
export const createCargoInspectionController = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const validationResult = createCargoInspectionSchema.safeParse(req.body);

    if (!validationResult.success) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validationResult.error.flatten(),
      });
      return;
    }

    const inspection =
      await cargoInspectionService.createCargoInspection(
        validationResult.data,
      );

    res.status(201).json({
      success: true,
      message: "Cargo inspection created successfully",
      data: inspection,
    });
  } catch (error) {
    console.error("Create cargo inspection error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to create cargo inspection",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * Retrieves all cargo inspection records.
 */
export const getAllCargoInspectionsController = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  try {
    const inspections =
      await cargoInspectionService.getAllCargoInspections();

    res.status(200).json({
      success: true,
      message: "Cargo inspections retrieved successfully",
      data: inspections,
    });
  } catch (error) {
    console.error("Get cargo inspections error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve cargo inspections",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * Retrieves a cargo inspection record by ID.
 */
export const getCargoInspectionByIdController = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const inspection =
      await cargoInspectionService.getCargoInspectionById(
        String(req.params.id),
      );

    if (!inspection) {
      res.status(404).json({
        success: false,
        message: "Cargo inspection not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Cargo inspection retrieved successfully",
      data: inspection,
    });
  } catch (error) {
    console.error("Get cargo inspection error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve cargo inspection",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * Updates an existing cargo inspection record.
 */
export const updateCargoInspectionController = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const validationResult = updateCargoInspectionSchema.safeParse(req.body);

    if (!validationResult.success) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validationResult.error.flatten(),
      });
      return;
    }

    const inspection =
      await cargoInspectionService.updateCargoInspection(
        String(req.params.id),
        validationResult.data,
      );

    res.status(200).json({
      success: true,
      message: "Cargo inspection updated successfully",
      data: inspection,
    });
  } catch (error) {
    console.error("Update cargo inspection error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update cargo inspection",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * Deletes a cargo inspection record.
 */
export const deleteCargoInspectionController = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    await cargoInspectionService.deleteCargoInspection(
      String(req.params.id),
    );

    res.status(200).json({
      success: true,
      message: "Cargo inspection deleted successfully",
    });
  } catch (error) {
    console.error("Delete cargo inspection error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to delete cargo inspection",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};