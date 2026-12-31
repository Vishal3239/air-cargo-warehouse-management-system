
import prisma from "../config/database.js";

/**
 * Searches and filters cargo inventory records.
 * Supports cargo reference, booking reference, warehouse name,
 * cargo status, storage location, receiving date, and cargo category.
 * Includes sorting and pagination for efficient data retrieval.
 */
export async function searchCargo(query: Record<string, unknown>) {
  const {
    cargoReferenceNumber,
    bookingReferenceNumber,
    warehouseName,
    currentStatus,
    storageLocation,
    receivingDate,
    cargoCategory,
    sortBy = "receivingDate",
    sortOrder = "desc",
    page = "1",
    limit = "10",
  } = query;

  // Configure pagination values and prevent invalid page numbers.
  const pageNumber = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(limit) || 10));

  // Allow sorting only by supported inventory fields.
  const allowedSortFields = [
    "receivingDate",
    "cargoReferenceNumber",
    "bookingReferenceNumber",
    "warehouseName",
    "totalWeight",
    "totalPackages",
    "currentStatus",
  ];

  const selectedSortField = allowedSortFields.includes(String(sortBy))
    ? String(sortBy)
    : "receivingDate";

  const selectedSortOrder = sortOrder === "asc" ? "asc" : "desc";

  // Build search conditions dynamically according to supplied filters.
  const where: any = {};

  if (cargoReferenceNumber) {
    where.cargoReferenceNumber = {
      contains: String(cargoReferenceNumber),
      mode: "insensitive",
    };
  }

  if (bookingReferenceNumber) {
    where.bookingReferenceNumber = {
      contains: String(bookingReferenceNumber),
      mode: "insensitive",
    };
  }

  if (warehouseName) {
    where.warehouseName = {
      contains: String(warehouseName),
      mode: "insensitive",
    };
  }

  if (currentStatus) {
    where.currentStatus = String(currentStatus);
  }

  if (storageLocation) {
    where.storageLocation = {
      storageLocation: {
        contains: String(storageLocation),
        mode: "insensitive",
      },
    };
  }

  if (receivingDate) {
    const startDate = new Date(
      `${String(receivingDate)}T00:00:00.000Z`,
    );

    const endDate = new Date(
      startDate.getTime() + 24 * 60 * 60 * 1000,
    );

    where.receivingDate = {
      gte: startDate,
      lt: endDate,
    };
  }

  if (cargoCategory) {
    where.cargoReceiving = {
      cargoCategory: {
        contains: String(cargoCategory),
        mode: "insensitive",
      },
    };
  }

  // Fetch matching records and total count in a single transaction.
  const [cargoRecords, totalRecords] = await prisma.$transaction([
    prisma.warehouseInventory.findMany({
      where,
      include: {
        storageLocation: true,
        cargoReceiving: true,
      },
      orderBy: {
        [selectedSortField]: selectedSortOrder,
      },
      skip: (pageNumber - 1) * pageSize,
      take: pageSize,
    }),

    prisma.warehouseInventory.count({
      where,
    }),
  ]);

  // Return search results along with pagination information.
  return {
    records: cargoRecords,
    pagination: {
      currentPage: pageNumber,
      pageSize,
      totalRecords,
      totalPages: Math.ceil(totalRecords / pageSize),
    },
  };
}
