import type { Request, Response } from "express";
import {
  createWarehouseSchema,
  updateWarehouseSchema,
} from "../validators/warehouse.validator.js";
import * as warehouseService from "../services/warehouse.service.js";

/**
 * Creates a new warehouse after validating the request body.
 */
export const createWarehouseController = async (
  req: Request,
  res: Response
) => {
  try {
    const validationResult = createWarehouseSchema.safeParse(req.body);

    if (!validationResult.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid warehouse data.",
        errors: validationResult.error.flatten(),
      });
    }

    const warehouse = await warehouseService.createWarehouse(
      validationResult.data
    );

    return res.status(201).json({
      success: true,
      message: "Warehouse created successfully.",
      data: warehouse,
    });
  } catch (error) {
    console.error("Create warehouse error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create warehouse.",
    });
  }
};

/**
 * Retrieves all warehouses from the database.
 */
export const getAllWarehousesController = async (
  _req: Request,
  res: Response
) => {
  try {
    const warehouses = await warehouseService.getAllWarehouses();

    return res.status(200).json({
      success: true,
      data: warehouses,
    });
  } catch (error) {
    console.error("Get warehouses error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve warehouses.",
    });
  }
};

/**
 * Retrieves a warehouse by its unique ID.
 */
export const getWarehouseByIdController = async (
  req: Request,
  res: Response
) => {
  try {
    const warehouse = await warehouseService.getWarehouseById(
      String(req.params.id)
    );

    if (!warehouse) {
      return res.status(404).json({
        success: false,
        message: "Warehouse not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: warehouse,
    });
  } catch (error) {
    console.error("Get warehouse error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve warehouse.",
    });
  }
};

/**
 * Updates an existing warehouse using validated request data.
 */
export const updateWarehouseController = async (
  req: Request,
  res: Response
) => {
  try {
    const validationResult = updateWarehouseSchema.safeParse(req.body);

    if (!validationResult.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid warehouse update data.",
        errors: validationResult.error.flatten(),
      });
    }

    const warehouse = await warehouseService.updateWarehouse(
      String(req.params.id),
      validationResult.data
    );

    return res.status(200).json({
      success: true,
      message: "Warehouse updated successfully.",
      data: warehouse,
    });
  } catch (error) {
    console.error("Update warehouse error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update warehouse.",
    });
  }
};

/**
 * Deletes a warehouse using its unique ID.
 */
export const deleteWarehouseController = async (
  req: Request,
  res: Response
) => {
  try {
    await warehouseService.deleteWarehouse(String(req.params.id));

    return res.status(200).json({
      success: true,
      message: "Warehouse deleted successfully.",
    });
  } catch (error) {
    console.error("Delete warehouse error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete warehouse.",
    });
  }
};

/**
 * Activates or deactivates a warehouse without deleting its record.
 */
export const updateWarehouseStatusController = async (
  req: Request,
  res: Response
) => {
  try {
    const { warehouseStatus } = req.body;

    if (!["ACTIVE", "INACTIVE"].includes(warehouseStatus)) {
      return res.status(400).json({
        success: false,
        message: "Warehouse status must be ACTIVE or INACTIVE.",
      });
    }

    const warehouse = await warehouseService.updateWarehouseStatus(
      String(req.params.id),
      warehouseStatus
    );

    return res.status(200).json({
      success: true,
      message: "Warehouse status updated successfully.",
      data: warehouse,
    });
  } catch (error) {
    console.error("Update warehouse status error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update warehouse status.",
    });
  }
};