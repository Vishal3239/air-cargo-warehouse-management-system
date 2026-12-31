
import type { Request, Response } from "express";
import {
  createCargoMovement,
  getAllCargoMovements,
} from "../services/cargoMovement.service.js";
import prisma from "../config/database.js";

/**
 * Creates a cargo movement record and updates the cargo's current location.
 */
export async function createMovement(req: Request, res: Response) {
  try {
    const movement = await createCargoMovement(req.body);

    return res.status(201).json({
      success: true,
      message: "Cargo movement recorded successfully",
      data: movement,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to record cargo movement",
    });
  }
}

/**
 * Retrieves all cargo movement history records
 * with source and destination location details.
 */
export async function getAllMovements(_req: Request, res: Response) {
  try {
    const movements = await getAllCargoMovements();

    return res.status(200).json({
      success: true,
      data: movements,
    });
  } catch (error) {
    console.error("Get all movements error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve cargo movement history",
    });
  }
}

/**
 * Retrieves movement history for a specific cargo receiving record.
 */
export async function getMovementsByCargo(
  req: Request,
  res: Response,
) {
  try {
    const movements = await prisma.cargoMovementHistory.findMany({
      where: {
        cargoReceivingId: String(req.params.id),
      },
      include: {
        sourceLocation: {
          include: {
            zone: {
              include: {
                warehouse: true,
              },
            },
          },
        },
        destinationLocation: {
          include: {
            zone: {
              include: {
                warehouse: true,
              },
            },
          },
        },
        cargoReceiving: true,
      },
      orderBy: {
        movementDateTime: "desc",
      },
    });

    return res.status(200).json({
      success: true,
      data: movements,
    });
  } catch (error) {
    console.error("Get movements by cargo error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve cargo movement history",
    });
  }
}
