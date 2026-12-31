
import { z } from "zod";

/**
 * Warehouse Dispatch Management Validator
 *
 * Validates:
 * - Cargo Receiving ID
 * - Dispatch Date
 * - Dispatch Time
 * - Released By
 * - Received By
 * - Dispatch Remarks
 */

export const createCargoDispatchSchema = z.object({
  cargoReceivingId: z
    .string()
    .uuid("A valid cargo receiving ID is required"),

  dispatchDate: z.coerce.date(),

  dispatchTime: z
    .string()
    .trim()
    .min(1, "Dispatch time is required"),

  releasedBy: z
    .string()
    .trim()
    .min(1, "Released by employee name is required"),

  receivedBy: z
    .string()
    .trim()
    .min(1, "Receiver name is required"),

  dispatchRemarks: z
    .string()
    .trim()
    .optional(),
});

/**
 * Validation for updating dispatch information.
 */
export const updateCargoDispatchSchema =
  createCargoDispatchSchema
    .omit({
      cargoReceivingId: true,
    })
    .partial();
