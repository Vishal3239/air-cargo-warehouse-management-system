import { z } from "zod";

/**
 * Validates cargo inspection information.
 * Ensures cargo reference, inspector, condition, and verification details are provided.
 */
export const createCargoInspectionSchema = z.object({
  cargoReceivingId: z.string().uuid("A valid cargo receiving ID is required"),
  inspectorName: z.string().min(1, "Inspector name is required"),
  packageCondition: z.string().min(1, "Package condition is required"),
  weightVerification: z.number().positive("Weight verification must be positive"),
  damageDetails: z.string().optional(),
  inspectionRemarks: z.string().optional(),
  inspectionStatus: z.enum(["PENDING", "APPROVED", "REJECTED"]).optional(),
});

/**
 * Defines validation rules for updating cargo inspection details.
 */
export const updateCargoInspectionSchema = createCargoInspectionSchema
  .omit({ cargoReceivingId: true })
  .partial();