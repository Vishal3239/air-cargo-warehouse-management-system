import prisma from "../config/database.js";

/**
 * Creates a cargo inspection record linked to cargo receiving.
 */
export const createCargoInspection = async (data: {
  cargoReceivingId: string;
  inspectorName: string;
  packageCondition: string;
  weightVerification: number;
  damageDetails?: string;
  inspectionRemarks?: string;
  inspectionStatus?: "PENDING" | "APPROVED" | "REJECTED";
}) => {
  const cargoReceiving = await prisma.cargoReceiving.findUnique({
    where: {
      id: data.cargoReceivingId,
    },
  });

  if (!cargoReceiving) {
    throw new Error("Cargo receiving record not found");
  }

  return prisma.cargoInspection.create({
    data: {
      cargoReferenceNumber: cargoReceiving.receivingReferenceNumber,
      cargoReceivingId: cargoReceiving.id,
      inspectorName: data.inspectorName,
      packageCondition: data.packageCondition,
      weightVerification: data.weightVerification,
      damageDetails: data.damageDetails,
      inspectionRemarks: data.inspectionRemarks,
      inspectionStatus: data.inspectionStatus ?? "PENDING",
    },
    include: {
      cargoReceiving: true,
    },
  });
};

/**
 * Retrieves all cargo inspection records with cargo receiving details.
 */
export const getAllCargoInspections = async () => {
  return prisma.cargoInspection.findMany({
    include: {
      cargoReceiving: true,
    },
  });
};

/**
 * Retrieves a cargo inspection record by ID.
 */
export const getCargoInspectionById = async (id: string) => {
  return prisma.cargoInspection.findUnique({
    where: {
      id,
    },
    include: {
      cargoReceiving: true,
    },
  });
};


/**
 * Updates an existing cargo inspection record.
 * If inspection is approved, cargo inventory becomes READY_FOR_DISPATCH.
 */
export const updateCargoInspection = async (
  id: string,
  data: {
    inspectorName?: string;
    packageCondition?: string;
    weightVerification?: number;
    damageDetails?: string;
    inspectionRemarks?: string;
    inspectionStatus?: "PENDING" | "APPROVED" | "REJECTED";
  },
) => {
  return prisma.$transaction(async (tx) => {
    // Find existing inspection
    const inspection = await tx.cargoInspection.findUnique({
      where: { id },
    });

    if (!inspection) {
      throw new Error("Cargo inspection record not found");
    }

    // Update inspection
    const updatedInspection = await tx.cargoInspection.update({
      where: { id },
      data,
    });

    // If inspection is approved, mark inventory ready for dispatch
    if (data.inspectionStatus === "APPROVED") {
      await tx.warehouseInventory.updateMany({
        where: {
          cargoReceivingId: inspection.cargoReceivingId,
        },
        data: {
          currentStatus: "READY_FOR_DISPATCH",
        },
      });
    }

    // If inspection is rejected, put cargo on hold
    if (data.inspectionStatus === "REJECTED") {
      await tx.warehouseInventory.updateMany({
        where: {
          cargoReceivingId: inspection.cargoReceivingId,
        },
        data: {
          currentStatus: "ON_HOLD",
        },
      });
    }

    return updatedInspection;
  });
};
/**
 * Deletes a cargo inspection record by ID.
 */
export const deleteCargoInspection = async (id: string) => {
  return prisma.cargoInspection.delete({
    where: {
      id,
    },
  });
};