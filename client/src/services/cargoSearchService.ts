import axios from "axios";

// const API_BASE_URL = "http://localhost:5000/api/cargo-search";
const API_BASE_URL = import.meta.env.DEV ? "http://localhost:5000/api/cargo-search" : "/api/cargo-search";

// Cargo inventory status types
export type CargoStatus =
  | "RECEIVED"
  | "PENDING_INSPECTION"
  | "UNDER_INSPECTION"
  | "STORED"
  | "READY_FOR_DISPATCH"
  | "DISPATCHED"
  | "ON_HOLD"
  | "DAMAGED";

// Cargo search record interface
export interface CargoSearchRecord {
  id: string;
  cargoReceivingId: string;
  cargoReferenceNumber: string;
  bookingReferenceNumber: string;
  warehouseName: string;
  storageLocationId: string;
  cargoDescription: string;
  totalPackages: number;
  totalWeight: number;
  receivingDate: string;
  currentStatus: CargoStatus;

  storageLocation?: {
    id: string;
    storageLocation: string;
    locationType?: string;
  };

  cargoReceiving?: {
    id: string;
    cargoCategory: string;
    shipperName: string;
    consigneeName: string;
    cargoDescription: string;
  };
}

// Pagination interface
export interface CargoSearchPagination {
  currentPage: number;
  pageSize: number;
  totalRecords: number;
  totalPages: number;
}

// Search filters interface
export interface CargoSearchFilters {
  cargoReferenceNumber?: string;
  bookingReferenceNumber?: string;
  warehouseName?: string;
  currentStatus?: CargoStatus | "";
  storageLocation?: string;
  receivingDate?: string;
  cargoCategory?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  page?: number;
  limit?: number;
}

// API response interface
interface CargoSearchResponse {
  success: boolean;
  message: string;
  data: {
    records: CargoSearchRecord[];
    pagination: CargoSearchPagination;
  };
}

// Search Cargo API
export async function searchCargo(
  filters: CargoSearchFilters,
): Promise<CargoSearchResponse["data"]> {
  const response = await axios.get<CargoSearchResponse>(API_BASE_URL, {
    params: filters,
  });

  return response.data.data;
}