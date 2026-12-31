
import prisma from "../config/database.js";
import type { Prisma } from "@prisma/client";

/**
 * Creates a new warehouse zone.
 * Validates warehouse existence and active status.
 */
export const createWarehouseZone = async (
  zoneData: Prisma.WarehouseZoneCreateInput,
) => {
  const zone = await prisma.warehouseZone.create({
    data: zoneData,
    include: {
      warehouse: true,
      storageLocations: true,
    },
  });

  if (zone.warehouse.warehouseStatus !== "ACTIVE") {
    await prisma.warehouseZone.delete({
      where: { id: zone.id },
    });

    throw new Error("Cannot create zone in an inactive warehouse");
  }

  return zone;
};

/**
 * Retrieves all warehouse zones.
 */
export const getAllWarehouseZones = async () => {
  return prisma.warehouseZone.findMany({
    include: {
      warehouse: true,
      storageLocations: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });
};

/**
 * Retrieves a warehouse zone by ID.
 */
export const getWarehouseZoneById = async (zoneId: string) => {
  return prisma.warehouseZone.findUnique({
    where: { id: zoneId },
    include: {
      warehouse: true,
      storageLocations: true,
    },
  });
};

/**
 * Updates an existing warehouse zone.
 * Prevents moving a zone containing cargo to another warehouse.
 */
export const updateWarehouseZone = async (
  zoneId: string,
  zoneData: Prisma.WarehouseZoneUpdateInput,
) => {
  return prisma.$transaction(async (tx) => {
    const existingZone = await tx.warehouseZone.findUnique({
      where: { id: zoneId },
      include: {
        storageLocations: {
          include: {
            inventories: true,
          },
        },
      },
    });

    if (!existingZone) {
      throw new Error("Warehouse zone not found");
    }

    const hasAssignedCargo = existingZone.storageLocations.some(
      (location) => location.inventories.length > 0,
    );

    const updatedZone = await tx.warehouseZone.update({
      where: { id: zoneId },
      data: zoneData,
      include: {
        warehouse: true,
        storageLocations: true,
      },
    });

    if (updatedZone.warehouse.warehouseStatus !== "ACTIVE") {
      throw new Error("Cannot assign zone to an inactive warehouse");
    }

    if (
      hasAssignedCargo &&
      updatedZone.warehouseId !== existingZone.warehouseId
    ) {
      throw new Error(
        "Cannot move a warehouse zone containing cargo to another warehouse",
      );
    }

    return updatedZone;
  });
};

/**
 * Deletes a warehouse zone only when it has no storage locations.
 */
export const deleteWarehouseZone = async (zoneId: string) => {
  return prisma.$transaction(async (tx) => {
    const zone = await tx.warehouseZone.findUnique({
      where: { id: zoneId },
      include: {
        storageLocations: true,
      },
    });

    if (!zone) {
      throw new Error("Warehouse zone not found");
    }

    if (zone.storageLocations.length > 0) {
      throw new Error(
        "Cannot delete warehouse zone while storage locations exist",
      );
    }

    return tx.warehouseZone.delete({
      where: { id: zoneId },
    });
  });
};
