import { z } from "zod";

/**
 * Validates cargo receiving information submitted by the client.
 * Ensures required cargo details are provided in the expected format.
 */
export const createCargoReceivingSchema = z.object({
  cargoBookingReference: z.string().min(1, "Cargo booking reference is required"),
  shipperName: z.string().min(1, "Shipper name is required"),
  consigneeName: z.string().min(1, "Consignee name is required"),
  cargoDescription: z.string().min(1, "Cargo description is required"),
  cargoCategory: z.string().min(1, "Cargo category is required"),
  totalPackages: z.number().int().positive("Total packages must be greater than zero"),
  receivedWeightKG: z.number().positive("Received weight must be greater than zero"),
  receivingDate: z.coerce.date(),
  receivingTime: z.coerce.date(),
  receivedBy: z.string().min(1, "Received by is required"),
  warehouseId: z.string().uuid("A valid warehouse ID is required"),
  conditionOfCargo: z.string().min(1, "Condition of cargo is required"),
  remarks: z.string().optional(),
});

/**
 * Defines validation rules for updating cargo receiving records.
 * Allows only supplied fields to be modified.
 */
export const updateCargoReceivingSchema =
  createCargoReceivingSchema.partial();