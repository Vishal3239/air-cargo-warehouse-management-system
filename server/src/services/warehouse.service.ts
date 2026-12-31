import prisma from "../config/database.js";
import type { Prisma } from "@prisma/client";

/**
 * Creates a new warehouse record in the database.
 * Warehouse code must be unique as defined in the database schema.
 */
export const createWarehouse = async (
  warehouseData: Prisma.WarehouseCreateInput
) => {
  return prisma.warehouse.create({
    data: warehouseData,
  });
};

/**
 * Retrieves all warehouse records from the database.
 * Returns warehouses ordered by their creation date.
 */
export const getAllWarehouses = async () => {
  return prisma.warehouse.findMany({
    orderBy: {
      createdAt: "desc",
    },
  });
};

/**
 * Retrieves a warehouse using its unique database ID.
 * Returns null if the warehouse does not exist.
 */
export const getWarehouseById = async (warehouseId: string) => {
  return prisma.warehouse.findUnique({
    where: {
      id: warehouseId,
    },
  });
};

/**
 * Updates the information of an existing warehouse.
 * Only the fields provided in the update data are modified.
 */
export const updateWarehouse = async (
  warehouseId: string,
  warehouseData: Prisma.WarehouseUpdateInput
) => {
  return prisma.warehouse.update({
    where: {
      id: warehouseId,
    },
    data: warehouseData,
  });
};

/**
 * Deletes a warehouse record using its unique database ID.
 */
export const deleteWarehouse = async (warehouseId: string) => {
  return prisma.warehouse.delete({
    where: {
      id: warehouseId,
    },
  });
};

/**
 * Updates the warehouse status to ACTIVE or INACTIVE.
 * This allows warehouses to be activated or deactivated without deletion.
 */
export const updateWarehouseStatus = async (
  warehouseId: string,
  warehouseStatus: "ACTIVE" | "INACTIVE"
) => {
  return prisma.warehouse.update({
    where: {
      id: warehouseId,
    },
    data: {
      warehouseStatus,
    },
  });
};