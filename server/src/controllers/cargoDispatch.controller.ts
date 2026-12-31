
import type { Request, Response } from "express";
import prisma from "../config/database.js";
import { createCargoDispatch } from "../services/cargoDispatch.service.js";

/**
 * Warehouse Dispatch Management Controller
 *
 * Features:
 * - Process cargo dispatch
 * - Verify cargo dispatch records
 * - Maintain dispatch history
 * - Retrieve cargo and warehouse details
 * - Handle API errors
 */

/**
 * Create a new cargo dispatch.
 */
export async function createDispatch(req: Request, res: Response) {
  try {
    const dispatch = await createCargoDispatch(req.body);

    return res.status(201).json({
      success: true,
      message: "Cargo dispatched successfully",
      data: dispatch,
    });
  } catch (error) {
    console.error("Cargo Dispatch Error:", error);

    return res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to dispatch cargo",
    });
  }
}

/**
 * Get all dispatch records.
 */
export async function getAllDispatches(_req: Request, res: Response) {
  try {
    const dispatches = await prisma.cargoDispatch.findMany({
      include: {
        cargoReceiving: {
          include: {
            warehouse: true,
            inventory: {
              include: {
                storageLocation: {
                  include: {
                    zone: true,
                  },
                },
              },
            },
            inspections: true,
          },
        },
      },
      orderBy: {
        dispatchDate: "desc",
      },
    });

    return res.status(200).json({
      success: true,
      message: "Dispatch records retrieved successfully",
      data: dispatches,
    });
  } catch (error) {
    console.error("Get Dispatch Records Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve cargo dispatch records",
      error:
        error instanceof Error
          ? error.message
          : "Internal server error",
    });
  }
}

/**
 * Get dispatch history for a specific cargo.
 */
export async function getDispatchesByCargo(req: Request, res: Response) {
  try {
    const cargoReceivingId = String(req.params.id);

    const dispatches = await prisma.cargoDispatch.findMany({
      where: {
        cargoReceivingId,
      },
      include: {
        cargoReceiving: {
          include: {
            warehouse: true,
            inventory: true,
            inspections: true,
          },
        },
      },
      orderBy: {
        dispatchDate: "desc",
      },
    });

    return res.status(200).json({
      success: true,
      message: "Cargo dispatch history retrieved successfully",
      data: dispatches,
    });
  } catch (error) {
    console.error("Cargo Dispatch History Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve cargo dispatch history",
      error:
        error instanceof Error
          ? error.message
          : "Internal server error",
    });
  }
}
