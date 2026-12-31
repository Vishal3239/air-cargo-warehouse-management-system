import path from "node:path";
import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import morgan from "morgan";
import warehouseRouter from "./routes/warehouse.routes.js";
import cargoReceivingRouter from "./routes/cargoReceiving.routes.js";
import warehouseZoneRouter from "./routes/warehouseZone.routes.js";
import storageLocationRouter from "./routes/storageLocation.routes.js";
import warehouseInventoryRouter from "./routes/warehouseInventory.routes.js";
import cargoInspectionRouter from "./routes/cargoInspection.routes.js";
import cargoMovementRouter from "./routes/cargoMovement.routes.js";
import cargoDispatchRouter from "./routes/cargoDispatch.routes.js";
import cargoSearchRouter from "./routes/cargoSearch.routes.js";
import warehouseDashboardRouter from "./routes/warehouseDashboard.routes.js";

/**
 * Initializes and configures the Express application.
 *
 * @returns Configured Express application instance.
 */
function createApp(): Express {
  const app = express();

  // Apply security-related HTTP headers.
  app.use(helmet());

  // Enable cross-origin requests from the frontend.
  app.use(
    cors({
      origin: process.env.CLIENT_URL ?? "http://localhost:5173",
      credentials: true,
    }),
  );

  // Parse incoming JSON request bodies.
  app.use(express.json());

  // Parse URL-encoded request bodies.
  app.use(express.urlencoded({ extended: true }));

  // Log incoming HTTP requests during development.
  app.use(morgan("dev"));

  // Health check endpoint.
  app.get("/api/health", (_req, res) => {
    res.status(200).json({
      success: true,
      message: "Air Cargo Management API is running.",
      timestamp: new Date().toISOString(),
    });
  });

  // Register warehouse management API endpoints.
  app.use("/api/warehouses", warehouseRouter);

  // Register cargo receiving management API endpoints.
  app.use("/api/cargo-receiving", cargoReceivingRouter);

  // Register warehouse zone management API endpoints.
  app.use("/api/warehouse-zones", warehouseZoneRouter);

  // Register storage location management API endpoints.
  app.use("/api/storage-locations", storageLocationRouter);

  // Register warehouse inventory management API endpoints.
  app.use("/api/warehouse-inventory", warehouseInventoryRouter);

  // Register cargo inspection management API endpoints.
  app.use("/api/cargo-inspections", cargoInspectionRouter);

  // Register cargo movement history management API endpoints.
  app.use("/api/cargo-movements", cargoMovementRouter);

  // Register cargo dispatch management API endpoints.
  app.use("/api/cargo-dispatches", cargoDispatchRouter);

  
 // Registers API routes for cargo inventory search, filtering, sorting, and pagination.
  app.use("/api/cargo-search", cargoSearchRouter);

  /**
 * Registers API routes for warehouse dashboard statistics.
 */
 app.use("/api/warehouse-dashboard", warehouseDashboardRouter);

   const clientDist = path.join(__dirname, "../../../client/dist");
  app.use(express.static(clientDist));
  app.use((req, res, next) => {
    if (req.method !== "GET" || req.path.startsWith("/api")) return next();
    res.sendFile(path.join(clientDist, "index.html"));
  });

  return app;
}

export default createApp;