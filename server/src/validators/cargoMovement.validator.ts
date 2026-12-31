import { z } from "zod";

/**
 * Validates cargo movement information.
 */
export const createCargoMovementSchema = z.object({
  cargoReceivingId: z
    .string()
    .uuid("A valid cargo receiving ID is required"),

  sourceLocationId: z
    .string()
    .uuid("A valid source storage location ID is required"),

  destinationLocationId: z
    .string()
    .uuid("A valid destination storage location ID is required"),

  responsibleEmployee: z
    .string()
    .trim()
    .min(1, "Responsible employee is required"),

});

/**
 * Defines validation rules for updating cargo movement details.
 */
export const updateCargoMovementSchema =
  createCargoMovementSchema.partial();