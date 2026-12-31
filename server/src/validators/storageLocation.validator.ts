import { z } from "zod";

/**
 * Reusable non-empty trimmed string validator.
 */
const requiredString = (fieldName: string) =>
  z
    .string()
    .trim()
    .min(1, `${fieldName} is required`);

/**
 * Validates storage location information.
 */
export const createStorageLocationSchema = z.object({
  storageLocation: requiredString("Storage location"),
  warehouseSection: requiredString("Warehouse section"),
  rack: requiredString("Rack"),
  zoneId: z
    .string()
    .uuid("A valid warehouse zone ID is required"),
});

/**
 * Validates updates.
 * Supplied fields cannot be empty.
 */
export const updateStorageLocationSchema = z
  .object({
    storageLocation: requiredString("Storage location").optional(),
    warehouseSection: requiredString("Warehouse section").optional(),
    rack: requiredString("Rack").optional(),
    zoneId: z
      .string()
      .uuid("A valid warehouse zone ID is required")
      .optional(),
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    {
      message: "At least one field is required for update",
    },
  );