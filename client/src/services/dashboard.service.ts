import api from "./api";

/**
 * Defines the warehouse dashboard statistics response structure.
 */
export interface WarehouseDashboardStatistics {
  warehouseStatistics: {
    totalWarehouses: number;
    activeWarehouses: number;
    inactiveWarehouses: number;
  };

  capacityStatistics: {
    totalStorageCapacity: number;
    availableStorageCapacity: number;
    occupiedStorageCapacity: number;
  };

  cargoStatistics: {
    // Total cargo receiving records from the receiving module.
    totalCargoReceived: number;

    // Cargo inventory records grouped by current status.
    cargoStatusStatistics: {
      status: string;
      count: number;
    }[];
  };
}

/**
 * Fetches warehouse dashboard statistics from the backend API.
 */
export const getWarehouseDashboardStatistics =
  async (): Promise<WarehouseDashboardStatistics> => {
    const response = await api.get("/warehouse-dashboard");

    return response.data.data;
  };