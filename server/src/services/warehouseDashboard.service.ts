
import prisma from "../config/database.js";

/**
 * Retrieves warehouse dashboard statistics.
 * Provides warehouse capacity, cargo inventory counts, and cargo status summaries.
 */
export async function getWarehouseDashboardStatistics() {
  // Fetch warehouse capacity information.
  const warehouses = await prisma.warehouse.findMany({
    select: {
      id: true,
      warehouseName: true,
      totalStorageCapacity: true,
      availableStorageCapacity: true,
      warehouseStatus: true,
    },
  });

  // Calculate total and available warehouse capacity.
  const totalStorageCapacity = warehouses.reduce(
    (total, warehouse) => total + warehouse.totalStorageCapacity,
    0,
  );

  const availableStorageCapacity = warehouses.reduce(
    (total, warehouse) => total + warehouse.availableStorageCapacity,
    0,
  );

  const occupiedStorageCapacity =
    totalStorageCapacity - availableStorageCapacity;

  // Count total cargo receiving records.
  const totalCargoReceived = await prisma.cargoReceiving.count();

  const cargoStatusStatistics = await prisma.warehouseInventory.groupBy({
    by: ["currentStatus"],
    _count: {
      id: true,
    },
  });

  // Count total warehouses and active warehouses.
  const totalWarehouses = warehouses.length;

  const activeWarehouses = warehouses.filter(
    (warehouse) => warehouse.warehouseStatus === "ACTIVE",
  ).length;

  // Return dashboard statistics.
  return {
    warehouseStatistics: {
      totalWarehouses,
      activeWarehouses,
      inactiveWarehouses: totalWarehouses - activeWarehouses,
    },
    capacityStatistics: {
      totalStorageCapacity,
      availableStorageCapacity,
      occupiedStorageCapacity,
    },
    cargoStatistics: {
        // Total cargo received from CargoReceiving table.
        totalCargoReceived,

        // Inventory cargo count grouped by current status.
        cargoStatusStatistics: cargoStatusStatistics.map((item) => ({
            status: item.currentStatus,
            count: item._count.id,
        })),
    },
  };
}
