import type { Request, Response } from "express";
import {
  createWarehouseInventorySchema,
  updateWarehouseInventorySchema,
} from "../validators/warehouseInventory.validator.js";
import * as warehouseInventoryService from "../services/warehouseInventory.service.js";
import { Prisma } from "@prisma/client";

/**
 * Maps service and database errors to appropriate HTTP status codes.
 */
const handleControllerError = (
  res: Response,
  error: unknown,
  defaultMessage: string,
): void => {
  const message = error instanceof Error ? error.message : "Unknown error";

  console.error(`${defaultMessage}:`, error);

  if (message.includes("not found")) {
    res.status(404).json({
      success: false,
      message,
    });
    return;
  }

  if (
    message.includes("Insufficient") ||
    message.includes("already exists") ||
    message.includes("cannot") ||
    message.includes("must remain") ||
    message.includes("must belong") ||
    message.includes("cannot be")
  ) {
    res.status(409).json({
      success: false,
      message,
    });
    return;
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      res.status(409).json({
        success: false,
        message: "Duplicate inventory record",
      });
      return;
    }

    if (error.code === "P2003") {
      res.status(400).json({
        success: false,
        message: "Invalid related record ID",
      });
      return;
    }

    if (error.code === "P2025") {
      res.status(404).json({
        success: false,
        message: "Inventory record not found",
      });
      return;
    }
  }

  res.status(500).json({
    success: false,
    message: defaultMessage,
    error: message,
  });
};

/**
 * Creates a warehouse inventory record from cargo receiving data.
 */
export const createWarehouseInventoryController = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const validationResult = createWarehouseInventorySchema.safeParse(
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

    const inventory =
      await warehouseInventoryService.createWarehouseInventory(
        validationResult.data,
      );

    res.status(201).json({
      success: true,
      message: "Warehouse inventory created successfully",
      data: inventory,
    });
  } catch (error) {
    handleControllerError(
      res,
      error,
      "Failed to create warehouse inventory",
    );
  }
};

/**
 * Retrieves all warehouse inventory records.
 */
export const getAllWarehouseInventoryController = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  try {
    const inventory =
      await warehouseInventoryService.getAllWarehouseInventory();

    res.status(200).json({
      success: true,
      message: "Warehouse inventory retrieved successfully",
      data: inventory,
    });
  } catch (error) {
    handleControllerError(
      res,
      error,
      "Failed to retrieve warehouse inventory",
    );
  }
};

/**
 * Retrieves a warehouse inventory record by ID.
 */
export const getWarehouseInventoryByIdController = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const inventory =
      await warehouseInventoryService.getWarehouseInventoryById(
        String(req.params.id),
      );

    if (!inventory) {
      res.status(404).json({
        success: false,
        message: "Warehouse inventory record not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Warehouse inventory retrieved successfully",
      data: inventory,
    });
  } catch (error) {
    handleControllerError(
      res,
      error,
      "Failed to retrieve warehouse inventory",
    );
  }
};

/**
 * Updates an existing warehouse inventory record.
 */
export const updateWarehouseInventoryController = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const validationResult = updateWarehouseInventorySchema.safeParse(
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

    const inventory =
      await warehouseInventoryService.updateWarehouseInventory(
        String(req.params.id),
        validationResult.data,
      );

    res.status(200).json({
      success: true,
      message: "Warehouse inventory updated successfully",
      data: inventory,
    });
  } catch (error) {
    handleControllerError(
      res,
      error,
      "Failed to update warehouse inventory",
    );
  }
};

/**
 * Deletes a warehouse inventory record.
 */
export const deleteWarehouseInventoryController = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    await warehouseInventoryService.deleteWarehouseInventory(
      String(req.params.id),
    );

    res.status(200).json({
      success: true,
      message: "Warehouse inventory deleted successfully",
    });
  } catch (error) {
    handleControllerError(
      res,
      error,
      "Failed to delete warehouse inventory",
    );
  }
};