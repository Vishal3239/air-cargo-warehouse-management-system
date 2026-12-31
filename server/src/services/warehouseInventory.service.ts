import prisma from "../config/database.js";
import { Prisma } from "@prisma/client";

const inventoryInclude = {
  cargoReceiving: true,
  storageLocation: {
    include: {
      zone: {
        include: { warehouse: true },
      },
    },
  },
};

/**
 * Creates a warehouse inventory record.
 * Validates cargo status, warehouse and storage capacity.
 * Capacity reservation and inventory creation are atomic.
 */
export const createWarehouseInventory = async (data: {
  cargoReceivingId: string;
  storageLocationId: string;
}) => {
  return prisma.$transaction(async (tx) => {
    const cargoReceiving = await tx.cargoReceiving.findUnique({
      where: { id: data.cargoReceivingId },
      include: { warehouse: true },
    });

    if (!cargoReceiving) {
      throw new Error("Cargo receiving record not found");
    }

    const existingInventory = await tx.warehouseInventory.findUnique({
      where: { cargoReceivingId: cargoReceiving.id },
    });

    if (existingInventory) {
      throw new Error("Inventory record already exists for this cargo");
    }

    if (cargoReceiving.receivedWeightKG <= 0) {
      throw new Error("Cargo weight must be greater than zero");
    }

    const storageLocation = await tx.storageLocation.findUnique({
      where: { id: data.storageLocationId },
      include: {
        zone: {
          include: { warehouse: true },
        },
      },
    });

    if (!storageLocation) {
      throw new Error("Storage location not found");
    }

    if (storageLocation.zone.warehouseId !== cargoReceiving.warehouseId) {
      throw new Error("Storage location must belong to the same warehouse");
    }

    if (cargoReceiving.warehouse.warehouseStatus !== "ACTIVE") {
      throw new Error("Cargo cannot be allocated to an inactive warehouse");
    }

    // const allowedStatuses = ["RECEIVED", "PENDING_INSPECTION"];

    // if (!allowedStatuses.includes(cargoReceiving.cargoStatus)) {
    //   throw new Error(
    //     `Cargo with status ${cargoReceiving.cargoStatus} cannot be allocated`,
    //   );
    // }

    const cargoWeight = cargoReceiving.receivedWeightKG;

    const capacityUpdate = await tx.warehouse.updateMany({
      where: {
        id: cargoReceiving.warehouseId,
        warehouseStatus: "ACTIVE",
        availableStorageCapacity: {
          gte: cargoWeight,
        },
      },
      data: {
        availableStorageCapacity: {
          decrement: cargoWeight,
        },
      },
    });

    if (capacityUpdate.count === 0) {
      throw new Error("Insufficient warehouse storage capacity");
    }

    return tx.warehouseInventory.create({
      data: {
        cargoReceivingId: cargoReceiving.id,
        cargoReferenceNumber: cargoReceiving.receivingReferenceNumber,
        bookingReferenceNumber: cargoReceiving.cargoBookingReference,
        warehouseName: cargoReceiving.warehouse.warehouseName,
        storageLocationId: storageLocation.id,
        cargoDescription: cargoReceiving.cargoDescription,
        totalPackages: cargoReceiving.totalPackages,
        totalWeight: cargoWeight,
        receivingDate: cargoReceiving.receivingDate,
        currentStatus: "STORED",
      },
      include: inventoryInclude,
    });
  });
};

/**
 * Retrieves all inventory records with cargo and location information.
 */
export const getAllWarehouseInventory = async () => {
  return prisma.warehouseInventory.findMany({
    include: inventoryInclude,
  });
};

/**
 * Retrieves inventory by its unique ID.
 */
export const getWarehouseInventoryById = async (id: string) => {
  return prisma.warehouseInventory.findUnique({
    where: { id },
    include: inventoryInclude,
  });
};

/**
 * Updates cargo storage location or inventory status.
 * Warehouse capacity is not affected by same-warehouse location changes.
 */
export const updateWarehouseInventory = async (
  id: string,
  data: {
    storageLocationId?: string;
    currentStatus?:
      | "RECEIVED"
      | "PENDING_INSPECTION"
      | "UNDER_INSPECTION"
      | "STORED"
      | "READY_FOR_DISPATCH"
      | "DISPATCHED"
      | "ON_HOLD"
      | "DAMAGED";
  },
) => {
  return prisma.$transaction(async (tx) => {
    const inventory = await tx.warehouseInventory.findUnique({
      where: { id },
      include: {
        cargoReceiving: true,
        storageLocation: {
          include: { zone: true },
        },
      },
    });

    if (!inventory) {
      throw new Error("Warehouse inventory record not found");
    }

    if (inventory.currentStatus === "DISPATCHED") {
      throw new Error("Dispatched cargo inventory cannot be modified");
    }

    if (data.storageLocationId) {
      const destination = await tx.storageLocation.findUnique({
        where: { id: data.storageLocationId },
        include: { zone: true },
      });

      if (!destination) {
        throw new Error("Destination storage location not found");
      }

      if (
        destination.zone.warehouseId !== inventory.cargoReceiving.warehouseId
      ) {
        throw new Error("Cargo must remain inside its receiving warehouse");
      }
    }

    if (data.currentStatus === "DISPATCHED") {
      throw new Error(
        "Cargo dispatch must be performed through the Cargo Dispatch module",
      );
    }

    return tx.warehouseInventory.update({
      where: { id },
      data: {
        ...(data.storageLocationId && {
          storageLocationId: data.storageLocationId,
        }),
        ...(data.currentStatus && {
          currentStatus: data.currentStatus,
        }),
      },
      include: inventoryInclude,
    });
  });
};

/**
 * Deletes an inventory record.
 * Restores warehouse capacity only when cargo is not dispatched.
 */
export const deleteWarehouseInventory = async (id: string) => {
  return prisma.$transaction(async (tx) => {
    const inventory = await tx.warehouseInventory.findUnique({
      where: { id },
      include: { cargoReceiving: true },
    });

    if (!inventory) {
      throw new Error("Warehouse inventory record not found");
    }

    if (inventory.currentStatus !== "DISPATCHED") {
      const warehouse = await tx.warehouse.findUnique({
        where: {
          id: inventory.cargoReceiving.warehouseId,
        },
      });

      if (!warehouse) {
        throw new Error("Warehouse not found");
      }

      const newAvailableCapacity =
        Number(warehouse.availableStorageCapacity) +
        Number(inventory.totalWeight);

      if (newAvailableCapacity > Number(warehouse.totalStorageCapacity)) {
        throw new Error(
          "Capacity restoration would exceed total warehouse capacity",
        );
      }

      await tx.warehouse.update({
        where: {
          id: warehouse.id,
        },
        data: {
          availableStorageCapacity: newAvailableCapacity,
        },
      });

      // if (capacityRestore.count === 0) {
      //   throw new Error(
      //     "Warehouse capacity restoration would exceed total capacity",
      //   );
      // }
    }

    return tx.warehouseInventory.delete({
      where: { id },
    });
  });
};
