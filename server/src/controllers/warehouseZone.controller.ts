
import type { Request, Response } from "express";
import {
  createWarehouseZoneSchema,
  updateWarehouseZoneSchema,
} from "../validators/warehouseZone.validator.js";
import * as warehouseZoneService from "../services/warehouseZone.service.js";

/**
 * Creates a new warehouse zone after validating the request data.
 */
export const createWarehouseZoneController = async (
  req: Request,
  res: Response
) => {
  try {
    const validationResult = createWarehouseZoneSchema.safeParse(req.body);

    if (!validationResult.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid warehouse zone data.",
        errors: validationResult.error.flatten(),
      });
    }

    const { warehouseId, ...zoneData } = validationResult.data;

    const warehouseZone = await warehouseZoneService.createWarehouseZone({
      ...zoneData,
      warehouse: {
        connect: {
          id: warehouseId,
        },
      },
    });

    return res.status(201).json({
      success: true,
      message: "Warehouse zone created successfully.",
      data: warehouseZone,
    });
  } catch (error) {
    console.error("Create warehouse zone error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create warehouse zone.",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * Retrieves all warehouse zones.
 */
export const getAllWarehouseZonesController = async (
  _req: Request,
  res: Response
) => {
  try {
    const zones = await warehouseZoneService.getAllWarehouseZones();

    return res.status(200).json({
      success: true,
      data: zones,
    });
  } catch (error) {
    console.error("Get warehouse zones error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve warehouse zones.",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * Retrieves a warehouse zone using its unique ID.
 */
export const getWarehouseZoneByIdController = async (
  req: Request,
  res: Response
) => {
  try {
    const zone = await warehouseZoneService.getWarehouseZoneById(
      String(req.params.id)
    );

    if (!zone) {
      return res.status(404).json({
        success: false,
        message: "Warehouse zone not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: zone,
    });
  } catch (error) {
    console.error("Get warehouse zone error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve warehouse zone.",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * Updates an existing warehouse zone after validating the request data.
 */
export const updateWarehouseZoneController = async (
  req: Request,
  res: Response
) => {
  try {
    const validationResult = updateWarehouseZoneSchema.safeParse(req.body);

    if (!validationResult.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid warehouse zone update data.",
        errors: validationResult.error.flatten(),
      });
    }

    const { warehouseId, ...zoneData } = validationResult.data;

    const updateData = {
      ...zoneData,
      ...(warehouseId && {
        warehouse: {
          connect: {
            id: warehouseId,
          },
        },
      }),
    };

    const zone = await warehouseZoneService.updateWarehouseZone(
      String(req.params.id),
      updateData
    );

    return res.status(200).json({
      success: true,
      message: "Warehouse zone updated successfully.",
      data: zone,
    });
  } catch (error) {
    console.error("Update warehouse zone error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update warehouse zone.",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * Deletes a warehouse zone using its unique ID.
 */
export const deleteWarehouseZoneController = async (
  req: Request,
  res: Response
) => {
  try {
    await warehouseZoneService.deleteWarehouseZone(String(req.params.id));

    return res.status(200).json({
      success: true,
      message: "Warehouse zone deleted successfully.",
    });
  } catch (error) {
    console.error("Delete warehouse zone error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete warehouse zone.",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};
