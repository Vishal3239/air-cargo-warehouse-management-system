import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  IconButton,
  MenuItem,
  Paper,
  LinearProgress,
  Snackbar,
  Stack,
  Tab,
  Tabs,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
  Tooltip,
} from "@mui/material";

import {
  Warehouse,
  Inventory2,
  Storage,
  Add,
  Edit,
  Delete,
  Refresh,
  SwapHoriz,
  Search,
  LocationOn,
  CheckCircle,
  Warning,
  LocalShipping,
  Dashboard,
  Category,
  Layers,
  Assignment,
} from "@mui/icons-material";

import api from "../services/api";

type AnyRecord = Record<string, any>;

const statusOptions = [
  "RECEIVED",
  "PENDING_INSPECTION",
  "UNDER_INSPECTION",
  "STORED",
  "READY_FOR_DISPATCH",
  "ON_HOLD",
  "DAMAGED",
];

const getArray = (response: any): AnyRecord[] => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.data)) return response.data.data;
  if (Array.isArray(response?.data?.items)) return response.data.items;
  if (Array.isArray(response?.items)) return response.items;
  return [];
};

const getErrorMessage = (error: any) =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  error?.message ||
  "Something went wrong";

const getId = (item: AnyRecord) => item?.id ?? "";

const getCargoReference = (item: AnyRecord) =>
  item?.cargoReferenceNumber ||
  item?.receivingReferenceNumber ||
  item?.cargoBookingReference ||
  item?.id ||
  "N/A";

const getLocationName = (item: AnyRecord) =>
  item?.storageLocation ||
  item?.locationName ||
  item?.warehouseSection ||
  "Unassigned";

const getZoneName = (item: AnyRecord) =>
  item?.zoneName || item?.name || "Unnamed Zone";

const getStatusColor = (status: string): any => {
  switch (status) {
    case "STORED":
    case "READY_FOR_DISPATCH":
    case "DISPATCHED":
      return "success";
    case "DAMAGED":
    case "ON_HOLD":
      return "error";
    case "UNDER_INSPECTION":
    case "PENDING_INSPECTION":
      return "warning";
    default:
      return "info";
  }
};

const StatCard = ({
  title,
  value,
  subtitle,
  icon,
  color,
}: {
  title: string;
  value: string | number;
  subtitle: string;
  icon: React.ReactNode;
  color: string;
}) => (
  <Card
    elevation={0}
    sx={{
      border: "1px solid #e5eaf2",
      borderRadius: "12px",
      height: "100%",
      background: "#fff",
    }}
  >
    <CardContent>
      <Stack
        direction="row"
        sx={{ justifyContent: "space-between", alignItems: "center" }}
      >
        <Box>
          <Typography
            sx={{ color: "text.secondary", fontSize: 13, fontWeight: 600 }}
          >
            {title}
          </Typography>
          <Typography variant="h4" sx={{ fontWeight: 800, mt: 1 }}>
            {value}
          </Typography>
          <Typography sx={{ color: "text.secondary", fontSize: 12, mt: 0.5 }}>
            {subtitle}
          </Typography>
        </Box>

        <Box
          sx={{
            width: 50,
            height: 50,
            flexShrink: 0,
            borderRadius: "10px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            bgcolor: `${color}15`,
            color,
          }}
        >
          {icon}
        </Box>
      </Stack>
    </CardContent>
  </Card>
);

export default function WarehouseStorage() {
  const [tab, setTab] = useState(0);

  const [warehouses, setWarehouses] = useState<AnyRecord[]>([]);
  const [zones, setZones] = useState<AnyRecord[]>([]);
  const [locations, setLocations] = useState<AnyRecord[]>([]);
  const [inventory, setInventory] = useState<AnyRecord[]>([]);
  const [receiving, setReceiving] = useState<AnyRecord[]>([]);
  const [movements, setMovements] = useState<AnyRecord[]>([]);

  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");

  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success" as "success" | "error",
  });

  const [zoneDialog, setZoneDialog] = useState(false);
  const [editingZone, setEditingZone] = useState<AnyRecord | null>(null);
  const [locationDialog, setLocationDialog] = useState(false);
  const [allocationDialog, setAllocationDialog] = useState(false);
  const [transferDialog, setTransferDialog] = useState(false);
  const [statusDialog, setStatusDialog] = useState(false);

  const [editingLocation, setEditingLocation] = useState<AnyRecord | null>(
    null,
  );

  const [selectedInventory, setSelectedInventory] = useState<AnyRecord | null>(
    null,
  );

  const [zoneForm, setZoneForm] = useState({
    zoneName: "",
    warehouseId: "",
  });

  const [locationForm, setLocationForm] = useState({
    storageLocation: "",
    warehouseSection: "",
    rack: "",
    zoneId: "",
  });

  const [allocationForm, setAllocationForm] = useState({
    cargoReceivingId: "",
    storageLocationId: "",
  });

  const [transferForm, setTransferForm] = useState({
    storageLocationId: "",
    responsibleEmployee: "",
  });

  const [statusForm, setStatusForm] = useState({
    currentStatus: "STORED",
  });

  const notify = (
    message: string,
    severity: "success" | "error" = "success",
  ) => {
    setSnackbar({ open: true, message, severity });
  };

  const loadData = async () => {
    setLoading(true);

    try {
      const results = await Promise.allSettled([
        api.get("/warehouses"),
        api.get("/warehouse-zones"),
        api.get("/storage-locations"),
        api.get("/warehouse-inventory"),
        api.get("/cargo-receiving"),
        api.get("/cargo-movements"),
      ]);

      const [
        warehouseResult,
        zoneResult,
        locationResult,
        inventoryResult,
        receivingResult,
        movementResult,
      ] = results;

      if (warehouseResult.status === "fulfilled")
        setWarehouses(getArray(warehouseResult.value.data));

      if (zoneResult.status === "fulfilled")
        setZones(getArray(zoneResult.value.data));

      if (locationResult.status === "fulfilled")
        setLocations(getArray(locationResult.value.data));

      if (inventoryResult.status === "fulfilled")
        setInventory(getArray(inventoryResult.value.data));

      if (receivingResult.status === "fulfilled")
        setReceiving(getArray(receivingResult.value.data));

      if (movementResult.status === "fulfilled")
        setMovements(getArray(movementResult.value.data));

      const failed = results.some((r) => r.status === "rejected");

      if (failed) {
        notify("Some data could not be loaded. Check backend APIs.", "error");
      }
    } catch (error) {
      notify(getErrorMessage(error), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const totalCapacity = warehouses.reduce(
    (sum, warehouse) => sum + Number(warehouse.totalStorageCapacity || 0),
    0,
  );

  const availableCapacity = warehouses.reduce(
    (sum, warehouse) => sum + Number(warehouse.availableStorageCapacity || 0),
    0,
  );

  const usedCapacity = Math.max(totalCapacity - availableCapacity, 0);

  const utilization =
    totalCapacity > 0 ? Math.min((usedCapacity / totalCapacity) * 100, 100) : 0;

  const storedCount = inventory.filter(
    (item) => item.currentStatus === "STORED",
  ).length;

  const filteredInventory = useMemo(() => {
    const query = search.toLowerCase().trim();

    if (!query) return inventory;

    return inventory.filter((item) =>
      [
        item.cargoReferenceNumber,
        item.bookingReferenceNumber,
        item.cargoDescription,
        item.warehouseName,
        item.currentStatus,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query),
    );
  }, [inventory, search]);

  const handleSaveZone = async () => {
    const zoneName = zoneForm.zoneName.trim();
    if (!zoneName || !zoneForm.warehouseId) {
      notify("Zone name and warehouse are required.", "error");
      return;
    }

    try {
      if (editingZone) {
        await api.put(`/warehouse-zones/${editingZone.id}`, {
          zoneName,
          warehouseId: zoneForm.warehouseId,
        });
        notify("Warehouse zone updated successfully.");
      } else {
        await api.post("/warehouse-zones", {
          zoneName,
          warehouseId: zoneForm.warehouseId,
        });
        notify("Warehouse zone created successfully.");
      }

      setZoneDialog(false);
      setEditingZone(null);
      setZoneForm({ zoneName: "", warehouseId: "" });
      await loadData();
    } catch (error) {
      notify(getErrorMessage(error), "error");
    }
  };

  const openEditZone = (zone: AnyRecord) => {
    setEditingZone(zone);
    setZoneForm({
      zoneName: zone.zoneName || zone.name || "",
      warehouseId: zone.warehouseId || zone.warehouse?.id || "",
    });
    setZoneDialog(true);
  };

  const handleDeleteZone = async (zone: AnyRecord) => {
    const zoneName = getZoneName(zone);
    if (
      !window.confirm(
        `Delete warehouse zone "${zoneName}"? This is allowed only when it has no storage locations.`,
      )
    ) {
      return;
    }

    try {
      await api.delete(`/warehouse-zones/${zone.id}`);
      notify("Warehouse zone deleted successfully.");
      await loadData();
    } catch (error) {
      notify(getErrorMessage(error), "error");
    }
  };

  const handleSaveLocation = async () => {
    if (
      !locationForm.storageLocation.trim() ||
      !locationForm.warehouseSection.trim() ||
      !locationForm.rack.trim() ||
      !locationForm.zoneId
    ) {
      notify("Please fill all storage location fields.", "error");
      return;
    }

    try {
      if (editingLocation) {
        await api.put(`/storage-locations/${editingLocation.id}`, locationForm);
        notify("Storage location updated.");
      } else {
        await api.post("/storage-locations", locationForm);
        notify("Storage location created.");
      }

      setLocationDialog(false);
      setEditingLocation(null);
      setLocationForm({
        storageLocation: "",
        warehouseSection: "",
        rack: "",
        zoneId: "",
      });

      loadData();
    } catch (error) {
      notify(getErrorMessage(error), "error");
    }
  };

  const openEditLocation = (location: AnyRecord) => {
    setEditingLocation(location);

    setLocationForm({
      storageLocation: location.storageLocation || "",
      warehouseSection: location.warehouseSection || "",
      rack: location.rack || "",
      zoneId: location.zoneId || "",
    });

    setLocationDialog(true);
  };

  const handleDeleteLocation = async (location: AnyRecord) => {
    if (
      !window.confirm(`Delete storage location "${getLocationName(location)}"?`)
    ) {
      return;
    }

    try {
      await api.delete(`/storage-locations/${location.id}`);
      notify("Storage location deleted.");
      loadData();
    } catch (error) {
      notify(getErrorMessage(error), "error");
    }
  };

  const handleAllocateCargo = async () => {
    if (!allocationForm.cargoReceivingId || !allocationForm.storageLocationId) {
      notify("Select cargo and storage location.", "error");
      return;
    }

    try {
      await api.post("/warehouse-inventory", allocationForm);

      notify("Cargo allocated successfully.");
      setAllocationDialog(false);
      setAllocationForm({
        cargoReceivingId: "",
        storageLocationId: "",
      });

      loadData();
    } catch (error) {
      notify(getErrorMessage(error), "error");
    }
  };

  const handleTransferCargo = async () => {
    if (!selectedInventory || !transferForm.storageLocationId) {
      notify("Select destination location.", "error");
      return;
    }

    if (!transferForm.responsibleEmployee.trim()) {
      notify("Responsible employee is required for cargo transfer.", "error");
      return;
    }

    try {
      await api.post("/cargo-movements", {
        cargoReceivingId: selectedInventory.cargoReceivingId,
        cargoReferenceNumber: selectedInventory.cargoReferenceNumber,
        sourceLocationId: selectedInventory.storageLocationId,
        destinationLocationId: transferForm.storageLocationId,
        responsibleEmployee: transferForm.responsibleEmployee.trim(),
      });

      notify("Cargo transfer recorded successfully.");
      setTransferDialog(false);
      setSelectedInventory(null);

      setTransferForm({
        storageLocationId: "",
        responsibleEmployee: "",
      });

      await loadData();
    } catch (error) {
      notify(getErrorMessage(error), "error");
    }
  };

  const handleUpdateStatus = async () => {
    if (!selectedInventory) return;

    try {
      await api.put(`/warehouse-inventory/${selectedInventory.id}`, {
        currentStatus: statusForm.currentStatus,
      });

      notify("Cargo status updated.");
      setStatusDialog(false);
      setSelectedInventory(null);
      loadData();
    } catch (error) {
      notify(getErrorMessage(error), "error");
    }
  };

  const getZoneLocationCount = (zoneId: string) =>
    locations.filter((location) => location.zoneId === zoneId).length;

  const getZoneWarehouse = (zone: AnyRecord) =>
    warehouses.find((warehouse) => warehouse.id === zone.warehouseId)
      ?.warehouseName || "N/A";

  const getLocationById = (locationId: string) =>
    locations.find((location) => location.id === locationId);

  const getReceivingById = (receivingId: string) =>
    receiving.find((item) => item.id === receivingId);

  const panelStyle = {
    border: "1px solid #e5eaf2",
    borderRadius: "12px",
    background: "#fff",
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        bgcolor: "#f5f7fb",
        p: { xs: 2, md: 3 },
      }}
    >
      {/* HEADER */}
      <Stack
        direction={{ xs: "column", md: "row" }}
        sx={{
          justifyContent: "space-between",
          alignItems: { xs: "flex-start", md: "center" },
          mb: 3,
        }}
        spacing={2}
      >
        <Box>
          <Typography sx={{ color: "text.secondary", mt: 0.5 }}>
            Manage warehouse capacity, cargo allocation, storage locations and
            movements.
          </Typography>
        </Box>

        <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
          <Button
            variant="outlined"
            startIcon={<Refresh />}
            onClick={loadData}
            disabled={loading}
          >
            Refresh
          </Button>

          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => setAllocationDialog(true)}
          >
            Allocate Cargo
          </Button>
        </Stack>
      </Stack>

      {loading && <LinearProgress sx={{ mb: 2, borderRadius: "8px" }} />}

      {/* DASHBOARD STATS */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            title="Total Warehouses"
            value={warehouses.length}
            subtitle="Registered warehouses"
            icon={<Warehouse />}
            color="#2563eb"
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            title="Total Cargo Inventory"
            value={inventory.length}
            subtitle="Cargo records in inventory"
            icon={<Inventory2 />}
            color="#7c3aed"
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            title="Stored Cargo"
            value={storedCount}
            subtitle="Currently marked as stored"
            icon={<CheckCircle />}
            color="#059669"
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            title="Available Capacity"
            value={`${availableCapacity.toLocaleString()} KG`}
            subtitle="Combined warehouse capacity"
            icon={<Storage />}
            color="#ea580c"
          />
        </Grid>
      </Grid>

      {/* CAPACITY OVERVIEW */}
      <Card elevation={0} sx={{ ...panelStyle, mb: 3 }}>
        <CardContent>
          <Stack
            direction={{ xs: "column", sm: "row" }}
            sx={{ justifyContent: "space-between", mb: 2 }}
            spacing={2}
          >
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>
                Warehouse Capacity Overview
              </Typography>
              <Typography sx={{ color: "text.secondary", fontSize: 13 }}>
                Combined storage capacity utilization
              </Typography>
            </Box>

            <Chip
              icon={utilization >= 90 ? <Warning /> : <CheckCircle />}
              label={`${utilization.toFixed(1)}% Utilized`}
              color={utilization >= 90 ? "warning" : "success"}
            />
          </Stack>

          <LinearProgress
            variant="determinate"
            value={utilization}
            color={utilization >= 90 ? "warning" : "primary"}
            sx={{
              height: 12,
              borderRadius: "8px",
              mb: 2,
            }}
          />

          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 4 }}>
              <Typography sx={{ color: "text.secondary", fontSize: 13 }}>
                Total Capacity
              </Typography>
              <Typography sx={{ fontWeight: 800 }}>
                {totalCapacity.toLocaleString()} KG
              </Typography>
            </Grid>

            <Grid size={{ xs: 12, sm: 4 }}>
              <Typography sx={{ color: "text.secondary", fontSize: 13 }}>
                Used Capacity
              </Typography>
              <Typography sx={{ fontWeight: 800 }}>
                {usedCapacity.toLocaleString()} KG
              </Typography>
            </Grid>

            <Grid size={{ xs: 12, sm: 4 }}>
              <Typography sx={{ color: "text.secondary", fontSize: 13 }}>
                Remaining Capacity
              </Typography>
              <Typography sx={{ fontWeight: 800, color: "success.main" }}>
                {availableCapacity.toLocaleString()} KG
              </Typography>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* MAIN TABS */}
      <Paper elevation={0} sx={{ ...panelStyle, overflow: "hidden" }}>
        <Tabs
          value={tab}
          onChange={(_, value) => setTab(value)}
          variant="scrollable"
          scrollButtons="auto"
          sx={{
            px: 2,
            borderBottom: "1px solid #e5eaf2",
          }}
        >
          <Tab icon={<Dashboard />} iconPosition="start" label="Overview" />
          <Tab
            icon={<Inventory2 />}
            iconPosition="start"
            label="Cargo Inventory"
          />
          <Tab
            icon={<Layers />}
            iconPosition="start"
            label="Zones & Locations"
          />
          <Tab
            icon={<LocalShipping />}
            iconPosition="start"
            label="Cargo Movements"
          />
        </Tabs>

        <Box sx={{ p: { xs: 2, md: 3 } }}>
          {/* TAB 0: OVERVIEW */}
          {tab === 0 && (
            <Box>
              <Stack
                direction={{ xs: "column", sm: "row" }}
                sx={{ justifyContent: "space-between", mb: 3 }}
                spacing={2}
              >
                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 800 }}>
                    Warehouse Overview
                  </Typography>
                  <Typography sx={{ color: "text.secondary", fontSize: 13 }}>
                    Warehouse-wise capacity and storage status
                  </Typography>
                </Box>

                <Button
                  variant="contained"
                  startIcon={<Add />}
                  onClick={() => setAllocationDialog(true)}
                >
                  Assign Cargo
                </Button>
              </Stack>

              <Grid container spacing={2}>
                {warehouses.map((warehouse) => {
                  const total = Number(warehouse.totalStorageCapacity || 0);

                  const available = Number(
                    warehouse.availableStorageCapacity || 0,
                  );

                  const used = Math.max(total - available, 0);

                  const percent =
                    total > 0 ? Math.min((used / total) * 100, 100) : 0;

                  return (
                    <Grid size={{ xs: 12, md: 6, xl: 4 }} key={warehouse.id}>
                      <Card
                        elevation={0}
                        sx={{
                          border: "1px solid #e5eaf2",
                          borderRadius: "12px",
                          height: "100%",
                        }}
                      >
                        <CardContent>
                          <Stack
                            direction="row"
                            sx={{
                              justifyContent: "space-between",
                              alignItems: "flex-start",
                            }}
                          >
                            <Box>
                              <Typography sx={{ fontWeight: 800 }} variant="h6">
                                {warehouse.warehouseName}
                              </Typography>

                              <Typography
                                sx={{ color: "text.secondary", fontSize: 12 }}
                              >
                                {warehouse.warehouseCode || "No Code"}
                              </Typography>
                            </Box>

                            <Chip
                              size="small"
                              label={warehouse.warehouseStatus || "ACTIVE"}
                              color={
                                warehouse.warehouseStatus === "INACTIVE"
                                  ? "default"
                                  : "success"
                              }
                            />
                          </Stack>

                          <Stack
                            direction="row"
                            sx={{ alignItems: "center", mt: 2 }}
                            spacing={1}
                          >
                            <LocationOn fontSize="small" color="action" />
                            <Typography sx={{ fontSize: 13 }}>
                              {warehouse.airportName ||
                                warehouse.warehouseLocation ||
                                "Location N/A"}
                            </Typography>
                          </Stack>

                          <Divider sx={{ my: 2 }} />

                          <Stack
                            direction="row"
                            sx={{ justifyContent: "space-between", mb: 1 }}
                          >
                            <Typography sx={{ fontSize: 13 }}>
                              Capacity Utilization
                            </Typography>

                            <Typography sx={{ fontWeight: 700, fontSize: 13 }}>
                              {percent.toFixed(1)}%
                            </Typography>
                          </Stack>

                          <LinearProgress
                            variant="determinate"
                            value={percent}
                            color={percent >= 90 ? "warning" : "primary"}
                            sx={{ height: 8, borderRadius: "8px" }}
                          />

                          <Grid container spacing={1} sx={{ mt: 1 }}>
                            <Grid size={{ xs: 6 }}>
                              <Typography
                                sx={{ color: "text.secondary", fontSize: 12 }}
                              >
                                Total Capacity
                              </Typography>
                              <Typography sx={{ fontWeight: 700 }}>
                                {total.toLocaleString()} KG
                              </Typography>
                            </Grid>

                            <Grid size={{ xs: 6 }}>
                              <Typography
                                sx={{ color: "text.secondary", fontSize: 12 }}
                              >
                                Available
                              </Typography>
                              <Typography
                                sx={{ fontWeight: 700, color: "success.main" }}
                              >
                                {available.toLocaleString()} KG
                              </Typography>
                            </Grid>
                          </Grid>

                          <Typography
                            sx={{
                              color: "text.secondary",
                              fontSize: 12,
                              mt: 2,
                            }}
                          >
                            Manager: {warehouse.warehouseManager || "N/A"}
                          </Typography>
                        </CardContent>
                      </Card>
                    </Grid>
                  );
                })}
              </Grid>

              {warehouses.length === 0 && (
                <Alert severity="info">
                  No warehouse records found. Create warehouses from the
                  Warehouse Management module.
                </Alert>
              )}
            </Box>
          )}

          {/* TAB 1: INVENTORY */}
          {tab === 1 && (
            <Box>
              <Stack
                direction={{ xs: "column", sm: "row" }}
                sx={{ justifyContent: "space-between", mb: 3 }}
                spacing={2}
              >
                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 800 }}>
                    Cargo Inventory
                  </Typography>
                  <Typography sx={{ color: "text.secondary", fontSize: 13 }}>
                    Track cargo location, weight and storage status
                  </Typography>
                </Box>

                <Stack direction="row" spacing={1}>
                  <TextField
                    size="small"
                    placeholder="Search cargo..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    slotProps={{
                      input: {
                        startAdornment: <Search sx={{ mr: 1 }} />,
                      },
                    }}
                  />

                  <Button
                    variant="contained"
                    startIcon={<Add />}
                    onClick={() => setAllocationDialog(true)}
                  >
                    Allocate
                  </Button>
                </Stack>
              </Stack>

              <TableContainer
                sx={{ border: "1px solid #e5eaf2", borderRadius: "8px" }}
              >
                <Table>
                  <TableHead>
                    <TableRow sx={{ bgcolor: "#f8fafc" }}>
                      <TableCell>
                        <b>Cargo Reference</b>
                      </TableCell>
                      <TableCell>
                        <b>Booking Reference</b>
                      </TableCell>
                      <TableCell>
                        <b>Description</b>
                      </TableCell>
                      <TableCell>
                        <b>Warehouse</b>
                      </TableCell>
                      <TableCell>
                        <b>Storage Location</b>
                      </TableCell>
                      <TableCell>
                        <b>Weight</b>
                      </TableCell>
                      <TableCell>
                        <b>Status</b>
                      </TableCell>
                      <TableCell align="right">
                        <b>Actions</b>
                      </TableCell>
                    </TableRow>
                  </TableHead>

                  <TableBody>
                    {filteredInventory.map((item) => {
                      const location = getLocationById(item.storageLocationId);

                      return (
                        <TableRow hover key={item.id}>
                          <TableCell>
                            <Typography sx={{ fontWeight: 700 }}>
                              {getCargoReference(item)}
                            </Typography>
                          </TableCell>

                          <TableCell>
                            {item.bookingReferenceNumber || "N/A"}
                          </TableCell>

                          <TableCell>
                            {item.cargoDescription || "N/A"}
                          </TableCell>

                          <TableCell>{item.warehouseName || "N/A"}</TableCell>

                          <TableCell>
                            {location
                              ? `${location.storageLocation} / ${location.rack}`
                              : item.storageLocation || "Unassigned"}
                          </TableCell>

                          <TableCell>
                            {Number(item.totalWeight || 0).toLocaleString()} KG
                          </TableCell>

                          <TableCell>
                            <Chip
                              size="small"
                              label={(
                                item.currentStatus || "RECEIVED"
                              ).replaceAll("_", " ")}
                              color={getStatusColor(item.currentStatus)}
                            />
                          </TableCell>

                          <TableCell align="right">
                            <Stack
                              direction="row"
                              sx={{ justifyContent: "flex-end" }}
                              spacing={0.5}
                            >
                              <Tooltip title="Transfer Cargo">
                                <IconButton
                                  color="primary"
                                  onClick={() => {
                                    setSelectedInventory(item);
                                    setTransferDialog(true);
                                  }}
                                >
                                  <SwapHoriz />
                                </IconButton>
                              </Tooltip>

                              <Tooltip title="Update Status">
                                <IconButton
                                  color="success"
                                  onClick={() => {
                                    setSelectedInventory(item);
                                    setStatusForm({
                                      currentStatus:
                                        item.currentStatus || "STORED",
                                    });
                                    setStatusDialog(true);
                                  }}
                                >
                                  <Edit />
                                </IconButton>
                              </Tooltip>
                            </Stack>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>

              {filteredInventory.length === 0 && (
                <Alert severity="info" sx={{ mt: 2 }}>
                  No cargo inventory found.
                </Alert>
              )}
            </Box>
          )}

          {/* TAB 2: ZONES AND LOCATIONS */}
          {tab === 2 && (
            <Box>
              <Stack
                direction={{ xs: "column", sm: "row" }}
                sx={{ justifyContent: "space-between", mb: 3 }}
                spacing={2}
              >
                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 800 }}>
                    Zones & Storage Locations
                  </Typography>
                  <Typography sx={{ color: "text.secondary", fontSize: 13 }}>
                    Manage warehouse zones, sections and rack locations
                  </Typography>
                </Box>

                <Stack direction="row" spacing={1}>
                  <Button
                    variant="outlined"
                    startIcon={<Add />}
                    onClick={() => setZoneDialog(true)}
                  >
                    Create Zone
                  </Button>

                  <Button
                    variant="contained"
                    startIcon={<Add />}
                    onClick={() => {
                      setEditingLocation(null);
                      setLocationForm({
                        storageLocation: "",
                        warehouseSection: "",
                        rack: "",
                        zoneId: "",
                      });
                      setLocationDialog(true);
                    }}
                  >
                    Add Location
                  </Button>
                </Stack>
              </Stack>

              <Typography sx={{ fontWeight: 800, mb: 2 }}>
                Warehouse Zones
              </Typography>

              <Grid container spacing={2} sx={{ mb: 4 }}>
                {zones.map((zone) => (
                  <Grid size={{ xs: 12, sm: 6, lg: 4 }} key={zone.id}>
                    <Card
                      elevation={0}
                      sx={{
                        border: "1px solid #e5eaf2",
                        borderRadius: "12px",
                      }}
                    >
                      <CardContent>
                        <Stack
                          direction="row"
                          sx={{
                            justifyContent: "space-between",
                            alignItems: "center",
                          }}
                        >
                          <Box
                            sx={{
                              width: 42,
                              height: 42,
                              borderRadius: "8px",
                              bgcolor: "#eff6ff",
                              color: "#2563eb",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            <Category />
                          </Box>

                          <Chip
                            size="small"
                            label={`${getZoneLocationCount(zone.id)} Locations`}
                          />
                        </Stack>

                        <Typography
                          variant="h6"
                          sx={{ fontWeight: 800, mt: 2 }}
                        >
                          {getZoneName(zone)}
                        </Typography>

                        <Typography
                          sx={{ color: "text.secondary", fontSize: 13 }}
                        >
                          Warehouse: {getZoneWarehouse(zone)}
                        </Typography>
                        <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<Edit />}
                            onClick={() => openEditZone(zone)}
                          >
                            Edit Zone
                          </Button>
                          <Button
                            size="small"
                            color="error"
                            variant="outlined"
                            startIcon={<Delete />}
                            onClick={() => handleDeleteZone(zone)}
                          >
                            Delete Zone
                          </Button>
                        </Stack>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>

              <Typography sx={{ fontWeight: 800, mb: 2 }}>
                Storage Locations
              </Typography>

              <TableContainer
                sx={{ border: "1px solid #e5eaf2", borderRadius: "8px" }}
              >
                <Table>
                  <TableHead>
                    <TableRow sx={{ bgcolor: "#f8fafc" }}>
                      <TableCell>
                        <b>Location</b>
                      </TableCell>
                      <TableCell>
                        <b>Section</b>
                      </TableCell>
                      <TableCell>
                        <b>Rack</b>
                      </TableCell>
                      <TableCell>
                        <b>Zone</b>
                      </TableCell>
                      <TableCell>
                        <b>Assigned Cargo</b>
                      </TableCell>
                      <TableCell align="right">
                        <b>Actions</b>
                      </TableCell>
                    </TableRow>
                  </TableHead>

                  <TableBody>
                    {locations.map((location) => {
                      const assigned = inventory.filter(
                        (item) => item.storageLocationId === location.id,
                      ).length;

                      const zone = zones.find(
                        (item) => item.id === location.zoneId,
                      );

                      return (
                        <TableRow hover key={location.id}>
                          <TableCell>
                            <Typography sx={{ fontWeight: 700 }}>
                              {getLocationName(location)}
                            </Typography>
                          </TableCell>

                          <TableCell>
                            {location.warehouseSection || "N/A"}
                          </TableCell>

                          <TableCell>{location.rack || "N/A"}</TableCell>

                          <TableCell>
                            {zone ? getZoneName(zone) : "N/A"}
                          </TableCell>

                          <TableCell>
                            <Chip
                              size="small"
                              label={`${assigned} Cargo`}
                              color={assigned > 0 ? "primary" : "default"}
                            />
                          </TableCell>

                          <TableCell align="right">
                            <IconButton
                              color="primary"
                              onClick={() => openEditLocation(location)}
                            >
                              <Edit />
                            </IconButton>

                            <IconButton
                              color="error"
                              onClick={() => handleDeleteLocation(location)}
                            >
                              <Delete />
                            </IconButton>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>

              {locations.length === 0 && (
                <Alert severity="info" sx={{ mt: 2 }}>
                  No storage locations created yet.
                </Alert>
              )}
            </Box>
          )}

          {/* TAB 3: MOVEMENTS */}
          {tab === 3 && (
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>
                Cargo Movement History
              </Typography>

              <Typography sx={{ color: "text.secondary", fontSize: 13, mb: 3 }}>
                View cargo transfers and destination locations
              </Typography>

              <TableContainer
                sx={{ border: "1px solid #e5eaf2", borderRadius: "8px" }}
              >
                <Table>
                  <TableHead>
                    <TableRow sx={{ bgcolor: "#f8fafc" }}>
                      <TableCell>
                        <b>Cargo Reference</b>
                      </TableCell>
                      <TableCell>
                        <b>Source Location</b>
                      </TableCell>
                      <TableCell>
                        <b>Destination Location</b>
                      </TableCell>
                      <TableCell>
                        <b>Movement Date</b>
                      </TableCell>
                      <TableCell>
                        <b>Responsible Employee</b>
                      </TableCell>
                      <TableCell>
                        <b>Current Location</b>
                      </TableCell>
                    </TableRow>
                  </TableHead>

                  <TableBody>
                    {movements.map((movement) => (
                      <TableRow hover key={movement.id}>
                        <TableCell>
                          <Typography sx={{ fontWeight: 700 }}>
                            {movement.cargoReferenceNumber || "N/A"}
                          </Typography>
                        </TableCell>

                        <TableCell>
                          {movement.sourceLocation?.storageLocation ||
                            movement.sourceLocation?.locationCode ||
                            "N/A"}
                        </TableCell>

                        <TableCell>
                          {movement.destinationLocation?.storageLocation ||
                            movement.destinationLocation?.locationCode ||
                            "N/A"}
                        </TableCell>

                        <TableCell>
                          {movement.movementDateTime
                            ? new Date(
                                movement.movementDateTime,
                              ).toLocaleString()
                            : "N/A"}
                        </TableCell>

                        <TableCell>
                          {movement.responsibleEmployee || "N/A"}
                        </TableCell>

                        <TableCell>
                          {movement.currentLocation || "N/A"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>

              {movements.length === 0 && (
                <Alert severity="info" sx={{ mt: 2 }}>
                  No cargo movements recorded yet.
                </Alert>
              )}
            </Box>
          )}
        </Box>
      </Paper>

      {/* CREATE ZONE DIALOG */}
      <Dialog
        open={zoneDialog}
        onClose={() => {
          setZoneDialog(false);
          setEditingZone(null);
        }}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle sx={{ fontWeight: 800 }}>
          {editingZone ? "Edit Warehouse Zone" : "Create Warehouse Zone"}
        </DialogTitle>

        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Zone Name"
              placeholder="Example: Cold Storage Zone"
              fullWidth
              value={zoneForm.zoneName}
              onChange={(e) =>
                setZoneForm({ ...zoneForm, zoneName: e.target.value })
              }
            />

            <TextField
              select
              label="Warehouse"
              fullWidth
              value={zoneForm.warehouseId}
              onChange={(e) =>
                setZoneForm({ ...zoneForm, warehouseId: e.target.value })
              }
            >
              {warehouses
                .filter((warehouse) => warehouse.warehouseStatus !== "INACTIVE")
                .map((warehouse) => (
                  <MenuItem key={warehouse.id} value={warehouse.id}>
                    {warehouse.warehouseName}
                  </MenuItem>
                ))}
            </TextField>
          </Stack>
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={() => {
              setZoneDialog(false);
              setEditingZone(null);
            }}
          >
            Cancel
          </Button>
          <Button variant="contained" onClick={handleSaveZone}>
            {editingZone ? "Save Changes" : "Create Zone"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* STORAGE LOCATION DIALOG */}
      <Dialog
        open={locationDialog}
        onClose={() => setLocationDialog(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle sx={{ fontWeight: 800 }}>
          {editingLocation ? "Edit Storage Location" : "Add Storage Location"}
        </DialogTitle>

        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 0.5 }}>
            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                label="Storage Location"
                placeholder="Example: A-101"
                value={locationForm.storageLocation}
                onChange={(e) =>
                  setLocationForm({
                    ...locationForm,
                    storageLocation: e.target.value,
                  })
                }
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                label="Warehouse Section"
                placeholder="Example: Section A"
                value={locationForm.warehouseSection}
                onChange={(e) =>
                  setLocationForm({
                    ...locationForm,
                    warehouseSection: e.target.value,
                  })
                }
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                label="Rack"
                placeholder="Example: Rack 01"
                value={locationForm.rack}
                onChange={(e) =>
                  setLocationForm({
                    ...locationForm,
                    rack: e.target.value,
                  })
                }
              />
            </Grid>

            <Grid size={{ xs: 12 }}>
              <TextField
                select
                fullWidth
                label="Warehouse Zone"
                value={locationForm.zoneId}
                onChange={(e) =>
                  setLocationForm({
                    ...locationForm,
                    zoneId: e.target.value,
                  })
                }
              >
                {zones.map((zone) => (
                  <MenuItem key={zone.id} value={zone.id}>
                    {getZoneName(zone)}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
          </Grid>
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setLocationDialog(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSaveLocation}>
            {editingLocation ? "Save Changes" : "Create Location"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* CARGO ALLOCATION DIALOG */}
      <Dialog
        open={allocationDialog}
        onClose={() => setAllocationDialog(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle sx={{ fontWeight: 800 }}>
          Allocate Cargo to Warehouse
        </DialogTitle>

        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <Alert severity="info">
              Select received cargo and its destination storage location.
              Backend should validate the available capacity before saving.
            </Alert>

            <TextField
              select
              fullWidth
              label="Cargo Receiving Record"
              value={allocationForm.cargoReceivingId}
              onChange={(e) =>
                setAllocationForm({
                  ...allocationForm,
                  cargoReceivingId: e.target.value,
                })
              }
            >
              {receiving
                .filter(
                  (item) =>
                    !inventory.some(
                      (record) => record.cargoReceivingId === item.id,
                    ),
                )
                .map((item) => (
                  <MenuItem key={item.id} value={item.id}>
                    {getCargoReference(item)} —{" "}
                    {item.cargoDescription || "Cargo"} (
                    {item.receivedWeightKG || 0} KG)
                  </MenuItem>
                ))}
            </TextField>

            <TextField
              select
              fullWidth
              label="Storage Location"
              value={allocationForm.storageLocationId}
              onChange={(e) =>
                setAllocationForm({
                  ...allocationForm,
                  storageLocationId: e.target.value,
                })
              }
            >
              {locations.map((location) => (
                <MenuItem key={location.id} value={location.id}>
                  {location.storageLocation} — {location.warehouseSection} —{" "}
                  {location.rack}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setAllocationDialog(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleAllocateCargo}>
            Assign Cargo
          </Button>
        </DialogActions>
      </Dialog>

      {/* TRANSFER CARGO DIALOG */}
      <Dialog
        open={transferDialog}
        onClose={() => setTransferDialog(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle sx={{ fontWeight: 800 }}>Transfer Cargo</DialogTitle>

        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <Alert severity="info">
              Cargo:{" "}
              {selectedInventory ? getCargoReference(selectedInventory) : ""}
            </Alert>

            <TextField
              select
              fullWidth
              label="Destination Storage Location"
              value={transferForm.storageLocationId}
              onChange={(e) =>
                setTransferForm({
                  ...transferForm,
                  storageLocationId: e.target.value,
                })
              }
            >
              {locations.map((location) => (
                <MenuItem
                  key={location.id}
                  value={location.id}
                  disabled={
                    location.id === selectedInventory?.storageLocationId
                  }
                >
                  {location.storageLocation} — {location.warehouseSection} —{" "}
                  {location.rack}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              fullWidth
              label="Responsible Employee"
              value={transferForm.responsibleEmployee}
              onChange={(e) =>
                setTransferForm({
                  ...transferForm,
                  responsibleEmployee: e.target.value,
                })
              }
            />
          </Stack>
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setTransferDialog(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleTransferCargo}>
            Confirm Transfer
          </Button>
        </DialogActions>
      </Dialog>

      {/* STATUS UPDATE DIALOG */}
      <Dialog
        open={statusDialog}
        onClose={() => setStatusDialog(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle sx={{ fontWeight: 800 }}>
          Update Cargo Storage Status
        </DialogTitle>

        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <Alert severity="info">
              Cargo:{" "}
              {selectedInventory ? getCargoReference(selectedInventory) : ""}
            </Alert>

            <TextField
              select
              fullWidth
              label="Cargo Status"
              value={statusForm.currentStatus}
              onChange={(e) =>
                setStatusForm({
                  currentStatus: e.target.value,
                })
              }
            >
              {statusOptions.map((status) => (
                <MenuItem key={status} value={status}>
                  {status.replaceAll("_", " ")}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setStatusDialog(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleUpdateStatus}>
            Update Status
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          severity={snackbar.severity}
          variant="filled"
          onClose={() => setSnackbar({ ...snackbar, open: false })}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
