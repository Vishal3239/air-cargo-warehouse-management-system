import prisma from "../config/database.js";
import type { Prisma } from "@prisma/client";

/**
 * Registers incoming cargo in the warehouse receiving system.
 * The receiving reference number is generated automatically by the database schema.
 */
export const createCargoReceiving = async (
  cargoData: Prisma.CargoReceivingCreateInput
) => {
  return prisma.cargoReceiving.create({
    data: cargoData,
    include: {
      warehouse: true,
    },
  });
};

/**
 * Retrieves all cargo receiving records.
 * Includes warehouse information for each receiving record.
 */
export const getAllCargoReceiving = async () => {
  return prisma.cargoReceiving.findMany({
    include: {
      warehouse: true,
    },
    orderBy: {
      receivingDate: "desc",
    },
  });
};

/**
 * Retrieves a cargo receiving record by its unique database ID.
 * Includes the associated warehouse details.
 */
export const getCargoReceivingById = async (cargoReceivingId: string) => {
  return prisma.cargoReceiving.findUnique({
    where: {
      id: cargoReceivingId,
    },
    include: {
      warehouse: true,
    },
  });
};

/**
 * Updates an existing cargo receiving record.
 * Only the supplied fields are updated.
 */
export const updateCargoReceiving = async (
  cargoReceivingId: string,
  cargoData: Prisma.CargoReceivingUpdateInput
) => {
  return prisma.cargoReceiving.update({
    where: {
      id: cargoReceivingId,
    },
    data: cargoData,
    include: {
      warehouse: true,
    },
  });
};