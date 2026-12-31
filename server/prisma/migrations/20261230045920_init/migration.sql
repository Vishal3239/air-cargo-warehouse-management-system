-- CreateEnum
CREATE TYPE "WarehouseStatus" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateEnum
CREATE TYPE "CargoStatus" AS ENUM ('RECEIVED', 'PENDING_INSPECTION', 'UNDER_INSPECTION', 'STORED', 'READY_FOR_DISPATCH', 'DISPATCHED', 'ON_HOLD', 'DAMAGED');

-- CreateEnum
CREATE TYPE "InspectionStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateTable
CREATE TABLE "Warehouse" (
    "id" TEXT NOT NULL,
    "warehouseName" TEXT NOT NULL,
    "warehouseCode" TEXT NOT NULL,
    "airportName" TEXT NOT NULL,
    "warehouseLocation" TEXT NOT NULL,
    "warehouseType" TEXT NOT NULL,
    "totalStorageCapacity" DOUBLE PRECISION NOT NULL,
    "availableStorageCapacity" DOUBLE PRECISION NOT NULL,
    "warehouseManager" TEXT NOT NULL,
    "contactNumber" TEXT NOT NULL,
    "emailAddress" TEXT NOT NULL,
    "warehouseStatus" "WarehouseStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Warehouse_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WarehouseZone" (
    "id" TEXT NOT NULL,
    "zoneName" TEXT NOT NULL,
    "warehouseId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WarehouseZone_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StorageLocation" (
    "id" TEXT NOT NULL,
    "storageLocation" TEXT NOT NULL,
    "warehouseSection" TEXT NOT NULL,
    "rack" TEXT NOT NULL,
    "zoneId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StorageLocation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CargoReceiving" (
    "id" TEXT NOT NULL,
    "receivingReferenceNumber" TEXT NOT NULL,
    "cargoBookingReference" TEXT NOT NULL,
    "shipperName" TEXT NOT NULL,
    "consigneeName" TEXT NOT NULL,
    "cargoDescription" TEXT NOT NULL,
    "cargoCategory" TEXT NOT NULL,
    "totalPackages" INTEGER NOT NULL,
    "receivedWeightKG" DOUBLE PRECISION NOT NULL,
    "receivingDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "receivingTime" TIMESTAMP(3) NOT NULL,
    "receivedBy" TEXT NOT NULL,
    "warehouseId" TEXT NOT NULL,
    "conditionOfCargo" TEXT NOT NULL,
    "remarks" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CargoReceiving_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WarehouseInventory" (
    "id" TEXT NOT NULL,
    "cargoReceivingId" TEXT NOT NULL,
    "cargoReferenceNumber" TEXT NOT NULL,
    "bookingReferenceNumber" TEXT NOT NULL,
    "warehouseName" TEXT NOT NULL,
    "storageLocationId" TEXT NOT NULL,
    "cargoDescription" TEXT NOT NULL,
    "totalPackages" INTEGER NOT NULL,
    "totalWeight" DOUBLE PRECISION NOT NULL,
    "receivingDate" TIMESTAMP(3) NOT NULL,
    "currentStatus" "CargoStatus" NOT NULL DEFAULT 'RECEIVED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WarehouseInventory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CargoInspection" (
    "id" TEXT NOT NULL,
    "inspectionReferenceNumber" TEXT NOT NULL,
    "cargoReferenceNumber" TEXT NOT NULL,
    "cargoReceivingId" TEXT NOT NULL,
    "inspectionDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "inspectorName" TEXT NOT NULL,
    "packageCondition" TEXT NOT NULL,
    "weightVerification" DOUBLE PRECISION NOT NULL,
    "damageDetails" TEXT,
    "inspectionRemarks" TEXT,
    "inspectionStatus" "InspectionStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CargoInspection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CargoMovementHistory" (
    "id" TEXT NOT NULL,
    "cargoReferenceNumber" TEXT NOT NULL,
    "cargoReceivingId" TEXT NOT NULL,
    "sourceLocation" TEXT NOT NULL,
    "destinationLocation" TEXT NOT NULL,
    "movementDateTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "responsibleEmployee" TEXT NOT NULL,
    "currentLocation" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CargoMovementHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CargoDispatch" (
    "id" TEXT NOT NULL,
    "dispatchReferenceNumber" TEXT NOT NULL,
    "cargoReferenceNumber" TEXT NOT NULL,
    "cargoBookingReference" TEXT NOT NULL,
    "cargoReceivingId" TEXT NOT NULL,
    "totalPackages" INTEGER NOT NULL,
    "totalWeight" DOUBLE PRECISION NOT NULL,
    "dispatchDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dispatchTime" TIMESTAMP(3) NOT NULL,
    "releasedBy" TEXT NOT NULL,
    "receivedBy" TEXT NOT NULL,
    "dispatchRemarks" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CargoDispatch_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Warehouse_warehouseCode_key" ON "Warehouse"("warehouseCode");

-- CreateIndex
CREATE UNIQUE INDEX "WarehouseZone_warehouseId_zoneName_key" ON "WarehouseZone"("warehouseId", "zoneName");

-- CreateIndex
CREATE UNIQUE INDEX "CargoReceiving_receivingReferenceNumber_key" ON "CargoReceiving"("receivingReferenceNumber");

-- CreateIndex
CREATE UNIQUE INDEX "WarehouseInventory_cargoReceivingId_key" ON "WarehouseInventory"("cargoReceivingId");

-- CreateIndex
CREATE UNIQUE INDEX "CargoInspection_inspectionReferenceNumber_key" ON "CargoInspection"("inspectionReferenceNumber");

-- CreateIndex
CREATE UNIQUE INDEX "CargoDispatch_dispatchReferenceNumber_key" ON "CargoDispatch"("dispatchReferenceNumber");

-- AddForeignKey
ALTER TABLE "WarehouseZone" ADD CONSTRAINT "WarehouseZone_warehouseId_fkey" FOREIGN KEY ("warehouseId") REFERENCES "Warehouse"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StorageLocation" ADD CONSTRAINT "StorageLocation_zoneId_fkey" FOREIGN KEY ("zoneId") REFERENCES "WarehouseZone"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CargoReceiving" ADD CONSTRAINT "CargoReceiving_warehouseId_fkey" FOREIGN KEY ("warehouseId") REFERENCES "Warehouse"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WarehouseInventory" ADD CONSTRAINT "WarehouseInventory_cargoReceivingId_fkey" FOREIGN KEY ("cargoReceivingId") REFERENCES "CargoReceiving"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WarehouseInventory" ADD CONSTRAINT "WarehouseInventory_storageLocationId_fkey" FOREIGN KEY ("storageLocationId") REFERENCES "StorageLocation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CargoInspection" ADD CONSTRAINT "CargoInspection_cargoReceivingId_fkey" FOREIGN KEY ("cargoReceivingId") REFERENCES "CargoReceiving"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CargoMovementHistory" ADD CONSTRAINT "CargoMovementHistory_cargoReceivingId_fkey" FOREIGN KEY ("cargoReceivingId") REFERENCES "CargoReceiving"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CargoDispatch" ADD CONSTRAINT "CargoDispatch_cargoReceivingId_fkey" FOREIGN KEY ("cargoReceivingId") REFERENCES "CargoReceiving"("id") ON DELETE CASCADE ON UPDATE CASCADE;
