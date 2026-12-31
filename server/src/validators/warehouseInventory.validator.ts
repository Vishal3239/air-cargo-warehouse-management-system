import { z } from "zod";

/**
 * Validates warehouse inventory information.
 * Ensures cargo receiving and storage location references are valid.
 */
export const createWarehouseInventorySchema = z.object({
  cargoReceivingId: z.string().uuid("A valid cargo receiving ID is required"),
  storageLocationId: z.string().uuid("A valid storage location ID is required"),
});

/**
 * Defines validation rules for updating warehouse inventory.
 * Allows only supplied fields to be modified.
 */
export const updateWarehouseInventorySchema = z.object({
  storageLocationId: z.string().uuid("A valid storage location ID is required").optional(),
  currentStatus: z.enum([
    "RECEIVED",
    "PENDING_INSPECTION",
    "UNDER_INSPECTION",
    "STORED",
    "READY_FOR_DISPATCH",
    "DISPATCHED",
    "ON_HOLD",
    "DAMAGED",
  ]).optional(),
});