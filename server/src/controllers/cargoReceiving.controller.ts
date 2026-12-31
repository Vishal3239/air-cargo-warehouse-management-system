
import type { Request, Response } from "express";
import {
  createCargoReceivingSchema,
  updateCargoReceivingSchema,
} from "../validators/cargoReceiving.validator.js";
import * as cargoReceivingService from "../services/cargoReceiving.service.js";

/**
 * Registers incoming cargo after validating the receiving information.
 * Connects the receiving record with the selected warehouse.
 */
export const createCargoReceivingController = async (
  req: Request,
  res: Response
) => {
  try {
    const validationResult = createCargoReceivingSchema.safeParse(req.body);

    if (!validationResult.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid cargo receiving data.",
        errors: validationResult.error.flatten(),
      });
    }

    // Separate the warehouse ID from the cargo receiving data.
    const { warehouseId, ...cargoData } = validationResult.data;

    // Create the receiving record and connect it to the existing warehouse.
    const cargoReceiving =
      await cargoReceivingService.createCargoReceiving({
        ...cargoData,
        warehouse: {
          connect: {
            id: warehouseId,
          },
        },
      });

    return res.status(201).json({
      success: true,
      message: "Cargo received successfully.",
      data: cargoReceiving,
    });
  } catch (error) {
    // Log the actual error to help identify database or validation issues.
    console.error("Create cargo receiving error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to register incoming cargo.",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * Retrieves all cargo receiving records with warehouse information.
 */
export const getAllCargoReceivingController = async (
  _req: Request,
  res: Response
) => {
  try {
    const cargoRecords =
      await cargoReceivingService.getAllCargoReceiving();

    return res.status(200).json({
      success: true,
      data: cargoRecords,
    });
  } catch (error) {
    console.error("Get cargo receiving records error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve cargo receiving records.",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * Retrieves a cargo receiving record using its unique ID.
 */
export const getCargoReceivingByIdController = async (
  req: Request,
  res: Response
) => {
  try {
    const cargoReceiving = await cargoReceivingService.getCargoReceivingById(
      String(req.params.id)
    );

    if (!cargoReceiving) {
      return res.status(404).json({
        success: false,
        message: "Cargo receiving record not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: cargoReceiving,
    });
  } catch (error) {
    console.error("Get cargo receiving record error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve cargo receiving record.",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * Updates an existing cargo receiving record after request validation.
 */
export const updateCargoReceivingController = async (
  req: Request,
  res: Response
) => {
  try {
    const validationResult = updateCargoReceivingSchema.safeParse(req.body);

    if (!validationResult.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid cargo receiving update data.",
        errors: validationResult.error.flatten(),
      });
    }

    const cargoReceiving =
      await cargoReceivingService.updateCargoReceiving(
        String(req.params.id),
        validationResult.data
      );

    return res.status(200).json({
      success: true,
      message: "Cargo receiving record updated successfully.",
      data: cargoReceiving,
    });
  } catch (error) {
    console.error("Update cargo receiving record error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update cargo receiving record.",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};
