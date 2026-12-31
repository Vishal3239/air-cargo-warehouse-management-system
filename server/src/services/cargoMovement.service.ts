
import prisma from "../config/database.js";
import { createCargoMovementSchema } from "../validators/cargoMovement.validator.js";

/**
 * Transfers cargo between warehouse storage locations.
 * Validates source and destination, updates inventory
 * and maintains movement history in one transaction.
 */
export async function createCargoMovement(data: unknown) {
  const validatedData = createCargoMovementSchema.parse(data);

  return prisma.$transaction(async (tx) => {
    // Find cargo and current inventory location.
    const cargoReceiving = await tx.cargoReceiving.findUnique({
      where: {
        id: validatedData.cargoReceivingId,
      },
      include: {
        inventory: {
          include: {
            storageLocation: {
              include: {
                zone: {
                  include: {
                    warehouse: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!cargoReceiving) {
      throw new Error("Cargo receiving record not found");
    }

    if (!cargoReceiving.inventory) {
      throw new Error("Cargo inventory record not found");
    }

    const inventory = cargoReceiving.inventory;

    // Prevent movement of dispatched cargo.
    if (inventory.currentStatus === "DISPATCHED") {
      throw new Error("Dispatched cargo cannot be transferred");
    }

    // Current source location.
    const currentLocationId = inventory.storageLocationId;

    // Validate source location.
    if (validatedData.sourceLocationId !== currentLocationId) {
      throw new Error(
        "Source location does not match the current cargo location",
      );
    }

    // Prevent same source and destination.
    if (
      validatedData.sourceLocationId ===
      validatedData.destinationLocationId
    ) {
      throw new Error(
        "Source and destination locations must be different",
      );
    }

    // Verify destination belongs to the same warehouse.
    const destination = await tx.storageLocation.findFirst({
      where: {
        id: validatedData.destinationLocationId,
        zone: {
          warehouseId: cargoReceiving.warehouseId,
        },
      },
      include: {
        zone: {
          include: {
            warehouse: true,
          },
        },
      },
    });

    if (!destination) {
      throw new Error(
        "Destination storage location not found in the cargo warehouse",
      );
    }

    // Get source location details.
    const source = inventory.storageLocation;

    if (!source) {
      throw new Error("Source storage location not found");
    }

    // Update cargo's current inventory location.
    await tx.warehouseInventory.update({
      where: {
        id: inventory.id,
      },
      data: {
        storageLocationId: destination.id,
      },
    });

    // Create movement history with complete location details.
    const movement = await tx.cargoMovementHistory.create({
      data: {
        cargoReferenceNumber:
          cargoReceiving.receivingReferenceNumber,

        cargoReceivingId: cargoReceiving.id,

        sourceLocationId: source.id,

        destinationLocationId: destination.id,

        responsibleEmployee:
          validatedData.responsibleEmployee,

        currentLocation: destination.storageLocation,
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
    });

    return movement;
  });
}

/**
 * Fetches cargo movement history with complete
 * source, destination, warehouse and cargo details.
 */
export async function getAllCargoMovements() {
  return prisma.cargoMovementHistory.findMany({
    orderBy: {
      movementDateTime: "desc",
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
  });
}
