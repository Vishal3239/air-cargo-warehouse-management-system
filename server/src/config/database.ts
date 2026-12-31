import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

/**
 * Creates a PostgreSQL driver adapter using the database connection URL.
 * The adapter allows Prisma 7 to communicate with PostgreSQL directly.
 */
const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

/**
 * Initializes Prisma Client with the PostgreSQL driver adapter.
 * This instance is reused across backend services.
 */
const prisma = new PrismaClient({
  adapter,
});

/**
 * Exports the shared Prisma Client instance for database operations.
 */
export default prisma;