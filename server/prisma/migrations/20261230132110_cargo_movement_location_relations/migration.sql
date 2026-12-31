/*
  Warnings:

  - You are about to drop the column `destinationLocation` on the `CargoMovementHistory` table. All the data in the column will be lost.
  - You are about to drop the column `sourceLocation` on the `CargoMovementHistory` table. All the data in the column will be lost.
  - Added the required column `destinationLocationId` to the `CargoMovementHistory` table without a default value. This is not possible if the table is not empty.
  - Added the required column `sourceLocationId` to the `CargoMovementHistory` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "CargoMovementHistory" DROP COLUMN "destinationLocation",
DROP COLUMN "sourceLocation",
ADD COLUMN     "destinationLocationId" TEXT NOT NULL,
ADD COLUMN     "sourceLocationId" TEXT NOT NULL;

-- AddForeignKey
ALTER TABLE "CargoMovementHistory" ADD CONSTRAINT "CargoMovementHistory_sourceLocationId_fkey" FOREIGN KEY ("sourceLocationId") REFERENCES "StorageLocation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CargoMovementHistory" ADD CONSTRAINT "CargoMovementHistory_destinationLocationId_fkey" FOREIGN KEY ("destinationLocationId") REFERENCES "StorageLocation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
