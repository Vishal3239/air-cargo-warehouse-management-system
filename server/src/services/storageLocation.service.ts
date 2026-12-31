
import prisma from "../config/database.js";

/**
 * Creates a storage location inside an active warehouse zone.
 */
export const createStorageLocation = async (data: {
  storageLocation: string;
  warehouseSection: string;
  rack: string;
  zoneId: string;
}) => {
  return prisma.$transaction(async (tx) => {
    const zone = await tx.warehouseZone.findUnique({
      where: { id: data.zoneId },
      include: { warehouse: true },
    });

    if (!zone) {
      throw new Error("Warehouse zone not found");
    }

    if (zone.warehouse.warehouseStatus !== "ACTIVE") {
      throw new Error("Cannot create location in an inactive warehouse");
    }

    return tx.storageLocation.create({
      data: {
        storageLocation: data.storageLocation,
        warehouseSection: data.warehouseSection,
        rack: data.rack,
        zoneId: data.zoneId,
      },
      include: {
        zone: {
          include: { warehouse: true },
        },
        inventories: true,
      },
    });
  });
};

/**
 * Retrieves all storage locations with warehouse zone information.
 */
export const getAllStorageLocations = async () => {
  return prisma.storageLocation.findMany({
    include: {
      zone: {
        include: { warehouse: true },
      },
      inventories: true,
    },
  });
};

/**
 * Retrieves a storage location by ID.
 */
export const getStorageLocationById = async (id: string) => {
  return prisma.storageLocation.findUnique({
    where: { id },
    include: {
      zone: {
        include: { warehouse: true },
      },
      inventories: true,
    },
  });
};

/**
 * Updates an existing storage location.
 */
export const updateStorageLocation = async (
  id: string,
  data: {
    storageLocation?: string;
    warehouseSection?: string;
    rack?: string;
    zoneId?: string;
  },
) => {
  return prisma.$transaction(async (tx) => {
    const location = await tx.storageLocation.findUnique({
      where: { id },
      include: {
        zone: true,
        inventories: true,
      },
    });

    if (!location) {
      throw new Error("Storage location not found");
    }

    if (data.zoneId) {
      const newZone = await tx.warehouseZone.findUnique({
        where: { id: data.zoneId },
        include: { warehouse: true },
      });

      if (!newZone) {
        throw new Error("Warehouse zone not found");
      }

      if (newZone.warehouse.warehouseStatus !== "ACTIVE") {
        throw new Error("Cannot assign location to an inactive warehouse");
      }

      if (
        location.inventories.length > 0 &&
        newZone.warehouseId !== location.zone.warehouseId
      ) {
        throw new Error(
          "Storage location containing cargo cannot be moved to another warehouse",
        );
      }
    }

    return tx.storageLocation.update({
      where: { id },
      data: {
        ...(data.storageLocation !== undefined && {
          storageLocation: data.storageLocation,
        }),
        ...(data.warehouseSection !== undefined && {
          warehouseSection: data.warehouseSection,
        }),
        ...(data.rack !== undefined && {
          rack: data.rack,
        }),
        ...(data.zoneId !== undefined && {
          zoneId: data.zoneId,
        }),
      },
      include: {
        zone: {
          include: { warehouse: true },
        },
        inventories: true,
      },
    });
  });
};

/**
 * Deletes a storage location only when no cargo is assigned to it.
 */
export const deleteStorageLocation = async (id: string) => {
  return prisma.$transaction(async (tx) => {
    const location = await tx.storageLocation.findUnique({
      where: { id },
      include: {
        inventories: true,
      },
    });

    if (!location) {
      throw new Error("Storage location not found");
    }

    if (location.inventories.length > 0) {
      throw new Error(
        "Cannot delete storage location while cargo is assigned to it",
      );
    }

    return tx.storageLocation.delete({
      where: { id },
    });
  });
};
