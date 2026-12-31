import { z } from "zod";

/**
 * Validates warehouse data received from the client.
 * Ensures all required warehouse fields follow the expected format.
 */
export const createWarehouseSchema = z.object({
  warehouseName: z.string().min(1, "Warehouse name is required"),
  warehouseCode: z.string().min(1, "Warehouse code is required"),
  airportName: z.string().min(1, "Airport name is required"),
  warehouseLocation: z.string().min(1, "Warehouse location is required"),
  warehouseType: z.string().min(1, "Warehouse type is required"),
  totalStorageCapacity: z.number().positive("Total capacity must be greater than zero"),
  availableStorageCapacity: z.number().min(0, "Available capacity cannot be negative"),
  warehouseManager: z.string().min(1, "Warehouse manager is required"),
  contactNumber: z.string().min(1, "Contact number is required"),
  emailAddress: z.string().email("Enter a valid email address"),
  warehouseStatus: z.enum(["ACTIVE", "INACTIVE"]).optional(),
});

/**
 * Defines the validation schema for updating warehouse information.
 * All fields are optional because an update may modify only selected fields.
 */
export const updateWarehouseSchema = createWarehouseSchema.partial();