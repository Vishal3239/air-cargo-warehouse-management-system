// React hooks for state and side effects
import { useEffect, useState } from "react";

// Material UI components used to build the dashboard layout
import {
  Box,
  Card,
  CardContent,
  Typography,
  CircularProgress,
  Alert,
  LinearProgress,
  Chip,
} from "@mui/material";

// Material UI icons used in the summary cards and section titles
import {
  Warehouse,
  Inventory2,
  LocalShipping,
  FactCheck,
  CheckCircle,
  Storage,
} from "@mui/icons-material";

// API service function and response type for dashboard statistics
import { getWarehouseDashboardStatistics } from "../services/dashboard.service";
import type { WarehouseDashboardStatistics } from "../services/dashboard.service";

/**
 * Dashboard component displays warehouse and cargo operational statistics.
 * It retrieves real-time summary data from the backend dashboard API.
 */
const Dashboard = () => {
  // Store dashboard API data, loading state, and error information.
  const [statistics, setStatistics] =
    useState<WarehouseDashboardStatistics | null>(null);

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");

  /**
   * Fetch dashboard statistics when the component is first rendered.
   * Loading and error states are updated based on the API response.
   */
  useEffect(() => {
    // An inner async function is used because useEffect cannot be async itself.
    const fetchStatistics = async (): Promise<void> => {
      try {
        setLoading(true);
        setError("");

        const response = await getWarehouseDashboardStatistics();

        setStatistics(response);
      } catch (error: unknown) {
        console.error("Dashboard statistics loading failed:", error);

        setError(
          "Unable to load dashboard statistics. Please check the backend server."
        );
      } finally {
        // Stop the loader whether the request succeeds or fails.
        setLoading(false);
      }
    };

    fetchStatistics();
  }, []);

  // Display a loading indicator while dashboard data is being fetched.
  if (loading) {
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          minHeight: "300px",
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  // Display an error message when the API request fails.
  if (error) {
    return <Alert severity="error">{error}</Alert>;
  }

  // Handle cases where the API returns no dashboard data.
  if (!statistics) {
    return (
      <Alert severity="info">
        No dashboard statistics are currently available.
      </Alert>
    );
  }

  // Extract warehouse, capacity, and cargo statistics from the API response.
  const warehouseStats = statistics.warehouseStatistics;
  const capacityStats = statistics.capacityStatistics;
  const cargoStats = statistics.cargoStatistics;

  /**
   * Returns the number of cargo records matching a specific status.
   * The explicit item type prevents TypeScript callback inference issues.
   */
  const getCargoStatusCount = (status: string): number => {
    return (
      cargoStats.cargoStatusStatistics.find(
        (item: { status: string; count: number }) => item.status === status
      )?.count ?? 0 // Default to 0 if the status is not in the response.
    );
  };

  // Calculate cargo counts for the main operational categories.
  const pendingInspection =
    getCargoStatusCount("PENDING_INSPECTION") +
    getCargoStatusCount("UNDER_INSPECTION");

  const storedCargo = getCargoStatusCount("STORED");
  const readyForDispatch = getCargoStatusCount("READY_FOR_DISPATCH");

  // Calculate the percentage of warehouse capacity currently occupied.
  // The check above zero avoids division by zero.
  const occupiedPercentage =
    capacityStats.totalStorageCapacity > 0
      ? (capacityStats.occupiedStorageCapacity /
          capacityStats.totalStorageCapacity) *
        100
      : 0;

  // Define reusable summary cards for the dashboard overview.
  const statCards = [
    {
      title: "Total Warehouses",
      value: warehouseStats.totalWarehouses,
      icon: <Warehouse />,
      color: "#2563eb",
    },
    {
      title: "Active Warehouses",
      value: warehouseStats.activeWarehouses,
      icon: <CheckCircle />,
      color: "#16a34a",
    },
    {
      // Display total cargo received from the warehouse receiving module.
      title: "Total Cargo Received",
      value: cargoStats.totalCargoReceived,
      icon: <Inventory2 />,
      color: "#7c3aed",
    },
    {
      title: "Ready for Dispatch",
      value: readyForDispatch,
      icon: <LocalShipping />,
      color: "#ea580c",
    },
  ];

  return (
    <Box sx={{ width: "100%" }}>
      {/* Dashboard heading and introductory description. */}
      <Box sx={{ mb: 3 }}>
        <Typography
          variant="body2"
          sx={{
            color: "text.secondary",
          }}
        >
          Overview of warehouse operations, cargo inventory, and storage
          capacity.
        </Typography>
      </Box>

      {/* Responsive summary cards showing key warehouse statistics. */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(2, 1fr)",
            lg: "repeat(4, 1fr)",
          },
          gap: 2,
          mb: 3,
        }}
      >
        {statCards.map((card) => (
          <Card
            key={card.title}
            sx={{
              borderRadius: "12px",
              border: "1px solid #e5eaf2",
              boxShadow: "none",
            }}
          >
            <CardContent sx={{ p: 3 }}>
              {/* Display the card title and its associated icon. */}
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  mb: 2,
                }}
              >
                <Typography
                  variant="body2"
                  sx={{ color: "text.secondary" }}
                >
                  {card.title}
                </Typography>

                <Box
                  sx={{
                    // Appending "15" to the hex color creates a light tint.
                    backgroundColor: `${card.color}15`,
                    color: card.color,
                    p: 1,
                    borderRadius: "10px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {card.icon}
                </Box>
              </Box>

              {/* Display the numeric value of the summary statistic. */}
              <Typography
                variant="h4"
                sx={{
                  fontWeight: 700,
                  color: "#123b72",
                }}
              >
                {card.value}
              </Typography>
            </CardContent>
          </Card>
        ))}
      </Box>

      {/* Storage capacity section with a visual usage progress bar. */}
      <Card
        sx={{
          borderRadius: "12px",
          border: "1px solid #e5eaf2",
          mb: 3,
          boxShadow: "none",
        }}
      >
        <CardContent sx={{ p: 3 }}>
          {/* Storage section title and icon. */}
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
              mb: 3,
            }}
          >
            <Storage sx={{ color: "#2563eb" }} />

            <Typography
              variant="h6"
              sx={{ fontWeight: 700 }}
            >
              Storage Capacity Overview
            </Typography>
          </Box>

          {/* Display total, available, and occupied storage capacity. */}
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                sm: "repeat(3, 1fr)",
              },
              gap: 3,
              mb: 3,
            }}
          >
            {/* Total capacity */}
            <Box>
              <Typography
                variant="body2"
                sx={{ color: "text.secondary" }}
              >
                Total Capacity
              </Typography>

              <Typography
                variant="h5"
                sx={{ fontWeight: 700, mt: 1 }}
              >
                {Number(capacityStats.totalStorageCapacity).toLocaleString()} kg
              </Typography>
            </Box>

            {/* Available capacity */}
            <Box>
              <Typography
                variant="body2"
                sx={{ color: "text.secondary" }}
              >
                Available Capacity
              </Typography>

              <Typography
                variant="h5"
                sx={{
                  fontWeight: 700,
                  mt: 1,
                  color: "success.main",
                }}
              >
                {Number(capacityStats.availableStorageCapacity).toLocaleString()} kg
              </Typography>
            </Box>

            {/* Occupied capacity */}
            <Box>
              <Typography
                variant="body2"
                sx={{ color: "text.secondary" }}
              >
                Occupied Capacity
              </Typography>

              <Typography
                variant="h5"
                sx={{
                  fontWeight: 700,
                  mt: 1,
                  color: "primary.main",
                }}
              >
                {Number(capacityStats.occupiedStorageCapacity).toLocaleString()} kg
              </Typography>
            </Box>
          </Box>

          {/* Visualize the percentage of warehouse capacity in use. */}
          <LinearProgress
            variant="determinate"
            // Clamp the value between 0 and 100.
            value={Math.min(Math.max(occupiedPercentage, 0), 100)}
            sx={{
              height: 10,
              borderRadius: "8px",
              backgroundColor: "#e8eef7",
              "& .MuiLinearProgress-bar": {
                borderRadius: "8px",
                backgroundColor: "#2563eb",
              },
            }}
          />

          {/* Display the calculated capacity usage percentage. */}
          <Typography
            variant="body2"
            sx={{
              mt: 1,
              color: "text.secondary",
            }}
          >
            {occupiedPercentage.toFixed(1)}% of total storage capacity is
            occupied.
          </Typography>
        </CardContent>
      </Card>

      {/* Responsive cargo operations and warehouse status sections. */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            md: "repeat(2, 1fr)",
          },
          gap: 2,
        }}
      >
        {/* Cargo operational status summary. */}
        <Card
          sx={{
            borderRadius: "12px",
            border: "1px solid #e5eaf2",
            boxShadow: "none",
          }}
        >
          <CardContent sx={{ p: 3 }}>
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1,
                mb: 3,
              }}
            >
              <FactCheck sx={{ color: "#2563eb" }} />

              <Typography
                variant="h6"
                sx={{ fontWeight: 700 }}
              >
                Cargo Operations
              </Typography>
            </Box>

            {/* Display the count of cargo currently stored. */}
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                mb: 2,
              }}
            >
              <Typography sx={{ color: "text.secondary" }}>
                Stored Cargo
              </Typography>

              <Chip
                label={storedCargo}
                color="success"
                size="small"
              />
            </Box>

            {/* Display cargo waiting for inspection or being inspected. */}
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                mb: 2,
              }}
            >
              <Typography sx={{ color: "text.secondary" }}>
                Pending Inspection
              </Typography>

              <Chip
                label={pendingInspection}
                color="warning"
                size="small"
              />
            </Box>

            {/* Display cargo that is ready to be dispatched. */}
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <Typography sx={{ color: "text.secondary" }}>
                Ready for Dispatch
              </Typography>

              <Chip
                label={readyForDispatch}
                color="primary"
                size="small"
              />
            </Box>
          </CardContent>
        </Card>

        {/* Warehouse activity summary showing active and inactive records. */}
        <Card
          sx={{
            borderRadius: "12px",
            border: "1px solid #e5eaf2",
            boxShadow: "none",
          }}
        >
          <CardContent sx={{ p: 3 }}>
            <Typography
              variant="h6"
              sx={{
                fontWeight: 700,
                mb: 3,
              }}
            >
              Warehouse Status
            </Typography>

            {/* Show the number of active warehouse facilities. */}
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                mb: 2,
              }}
            >
              <Typography sx={{ color: "text.secondary" }}>
                Active Warehouses
              </Typography>

              <Chip
                label={warehouseStats.activeWarehouses}
                color="success"
                size="small"
              />
            </Box>

            {/* Show the number of inactive warehouse facilities. */}
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                mb: 2,
              }}
            >
              <Typography sx={{ color: "text.secondary" }}>
                Inactive Warehouses
              </Typography>

              <Chip
                label={warehouseStats.inactiveWarehouses}
                color="default"
                size="small"
              />
            </Box>

            {/* Show the total number of cargo inventory records. */}
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <Typography sx={{ color: "text.secondary" }}>
                Total Cargo Received
              </Typography>

              <Chip
                label={cargoStats.totalCargoReceived}
                color="primary"
                size="small"
              />
            </Box>
          </CardContent>
        </Card>
      </Box>
    </Box>
  );
};

export default Dashboard;