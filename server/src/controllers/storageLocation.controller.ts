import type { Request, Response } from "express";
import {
  createStorageLocationSchema,
  updateStorageLocationSchema,
} from "../validators/storageLocation.validator.js";
import * as storageLocationService from "../services/storageLocation.service.js";

const handleControllerError = (
  res: Response,
  error: unknown,
  defaultMessage: string,
): void => {
  const errorMessage =
    error instanceof Error ? error.message : "Unknown error";

  console.error(`${defaultMessage}:`, error);

  const message = errorMessage.toLowerCase();

  let statusCode = 500;

  if (
    message.includes("not found") ||
    message.includes("does not exist")
  ) {
    statusCode = 404;
  } else if (
    message.includes("already exists") ||
    message.includes("duplicate") ||
    message.includes("cannot") ||
    message.includes("must") ||
    message.includes("assigned") ||
    message.includes("inactive") ||
    message.includes("capacity") ||
    message.includes("conflict")
  ) {
    statusCode = 409;
  }

  res.status(statusCode).json({
    success: false,
    message: statusCode === 500 ? defaultMessage : errorMessage,
    ...(statusCode === 500 ? { error: errorMessage } : {}),
  });
};

/**
 * Creates a new storage location.
 */
export const createStorageLocationController = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const validationResult = createStorageLocationSchema.safeParse(
      req.body,
    );

    if (!validationResult.success) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validationResult.error.flatten(),
      });
      return;
    }

    const storageLocation =
      await storageLocationService.createStorageLocation(
        validationResult.data,
      );

    res.status(201).json({
      success: true,
      message: "Storage location created successfully",
      data: storageLocation,
    });
  } catch (error) {
    handleControllerError(
      res,
      error,
      "Failed to create storage location",
    );
  }
};

/**
 * Retrieves all storage locations.
 */
export const getAllStorageLocationsController = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  try {
    const storageLocations =
      await storageLocationService.getAllStorageLocations();

    res.status(200).json({
      success: true,
      message: "Storage locations retrieved successfully",
      data: storageLocations,
    });
  } catch (error) {
    handleControllerError(
      res,
      error,
      "Failed to retrieve storage locations",
    );
  }
};

/**
 * Retrieves a storage location by ID.
 */
export const getStorageLocationByIdController = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const storageLocation =
      await storageLocationService.getStorageLocationById(
        String(req.params.id),
      );

    if (!storageLocation) {
      res.status(404).json({
        success: false,
        message: "Storage location not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Storage location retrieved successfully",
      data: storageLocation,
    });
  } catch (error) {
    handleControllerError(
      res,
      error,
      "Failed to retrieve storage location",
    );
  }
};

/**
 * Updates an existing storage location.
 */
export const updateStorageLocationController = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const validationResult = updateStorageLocationSchema.safeParse(
      req.body,
    );

    if (!validationResult.success) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validationResult.error.flatten(),
      });
      return;
    }

    const storageLocation =
      await storageLocationService.updateStorageLocation(
        String(req.params.id),
        validationResult.data,
      );

    res.status(200).json({
      success: true,
      message: "Storage location updated successfully",
      data: storageLocation,
    });
  } catch (error) {
    handleControllerError(
      res,
      error,
      "Failed to update storage location",
    );
  }
};

/**
 * Deletes a storage location.
 */
export const deleteStorageLocationController = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    await storageLocationService.deleteStorageLocation(
      String(req.params.id),
    );

    res.status(200).json({
      success: true,
      message: "Storage location deleted successfully",
    });
  } catch (error) {
    handleControllerError(
      res,
      error,
      "Failed to delete storage location",
    );
  }
};