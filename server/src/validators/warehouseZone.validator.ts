import { z } from "zod";

/**
 * Validates warehouse zone information.
 * Ensures the zone name and associated warehouse ID are provided.
 */
export const createWarehouseZoneSchema = z.object({
  zoneName: z.string().min(1, "Zone name is required"),
  warehouseId: z.string().uuid("A valid warehouse ID is required"),
});

/**
 * Defines validation rules for updating warehouse zone information.
 * Allows only supplied fields to be modified.
 */
export const updateWarehouseZoneSchema =
  createWarehouseZoneSchema.partial();