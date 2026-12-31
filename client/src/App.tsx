import { BrowserRouter, Routes, Route } from "react-router-dom";

// Main Dashboard Layout
import DashboardLayout from "./components/layout/DashboardLayout";

// Dashboard Page
import Dashboard from "./pages/Dashboard";

// Warehouse Management Module
import Warehouses from "./pages/Warehouses";

// Cargo Receiving Module
import CargoReceiving from "./pages/CargoReceiving";

// Warehouse Storage Module
import WarehouseStorage from "./pages/WarehouseStorage";

// Inventory Management Module
import InventoryManagement from "./pages/InventoryManagement";

// Cargo Inspection Module
import CargoInspection from "./pages/CargoInspection";

// Cargo Movement Module
import CargoMovement from "./pages/CargoMovement";

// Cargo Dispatch Module
import CargoDispatch from "./pages/CargoDispatch";

// Cargo Search and Filter Module
import CargoSearch from "./pages/CargoSearch";

function App() {
  return (
    // Enable client-side routing
    <BrowserRouter>
      <Routes>
        {/* Main Dashboard Layout - All modules will render inside this layout */}
        <Route element={<DashboardLayout />}>

          {/* Dashboard Home Page */}
          <Route path="/" element={<Dashboard />} />

          {/* Warehouse Management */}
          <Route path="/warehouses" element={<Warehouses />} />

          {/* Cargo Receiving Management */}
          <Route path="/cargo-receiving" element={<CargoReceiving />} />

          {/* Warehouse Storage Management */}
          <Route path="/warehouse-storage" element={<WarehouseStorage />} />

          {/* Cargo Inventory Management */}
          <Route
            path="/inventory-management"
            element={<InventoryManagement />}
          />

          {/* Cargo Inspection Management */}
          <Route
            path="/cargo-inspection"
            element={<CargoInspection />}
          />

          {/* Cargo Movement Tracking */}
          <Route
            path="/cargo-movement"
            element={<CargoMovement />}
          />

          {/* Cargo Dispatch Management */}
          <Route
            path="/cargo-dispatch"
            element={<CargoDispatch />}
          />

          {/* Cargo Search and Filter */}
          <Route
            path="/cargo-search"
            element={<CargoSearch />}
          />

        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;