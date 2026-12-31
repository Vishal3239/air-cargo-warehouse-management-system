// React hooks for state, side effects, and memoized values
import { useEffect, useMemo, useState } from "react";
// axios is imported here to detect Axios errors
import axios from "axios";
// Pre-configured API client used for all backend requests
import api from "../services/api";
// Material UI components used to build the cards, table, filters, and dialogs
import {
  Alert,
  Avatar,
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
  FormControl,
  Grid,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Snackbar,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";

// Material UI icons
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import SearchOutlinedIcon from "@mui/icons-material/SearchOutlined";
import RefreshOutlinedIcon from "@mui/icons-material/RefreshOutlined";
import WarehouseOutlinedIcon from "@mui/icons-material/WarehouseOutlined";
import ScaleOutlinedIcon from "@mui/icons-material/ScaleOutlined";
import PendingActionsOutlinedIcon from "@mui/icons-material/PendingActionsOutlined";
import CheckCircleOutlineOutlinedIcon from "@mui/icons-material/CheckCircleOutlineOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import WarningAmberOutlinedIcon from "@mui/icons-material/WarningAmberOutlined";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import LocationOnOutlinedIcon from "@mui/icons-material/LocationOnOutlined";
import InventoryOutlinedIcon from "@mui/icons-material/InventoryOutlined";

// All possible inventory statuses (used in the filter and edit dropdowns)
const STATUS_OPTIONS = [
  "RECEIVED",
  "PENDING_INSPECTION",
  "UNDER_INSPECTION",
  "STORED",
  "READY_FOR_DISPATCH",
  "DISPATCHED",
  "ON_HOLD",
  "DAMAGED",
] as const;

// Union type built from the STATUS_OPTIONS values
type InventoryStatus = (typeof STATUS_OPTIONS)[number];

// Shape of a warehouse inventory record returned by the backend
interface InventoryRecord {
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
  currentStatus: InventoryStatus;
  // Details captured when the cargo was received
  cargoReceiving?: {
    id?: string;
    receivingReferenceNumber?: string;
    cargoBookingReference?: string;
    shipperName?: string;
    consigneeName?: string;
    cargoDescription?: string;
    cargoCategory?: string;
    totalPackages?: number;
    receivedWeightKG?: number;
    receivingDate?: string;
    receivingTime?: string;
    receivedBy?: string;
    conditionOfCargo?: string;
    remarks?: string;
    warehouseId?: string;
  };
  // Where the cargo is stored, including its zone and warehouse
  storageLocation?: {
    id?: string;
    storageLocation?: string;
    warehouseSection?: string;
    rack?: string;
    zone?: {
      id?: string;
      zoneName?: string;
      warehouseId?: string;
      warehouse?: {
        id?: string;
        warehouseName?: string;
        warehouseCode?: string;
      };
    };
  };
}

// A storage location that can be chosen while editing
interface StorageLocation {
  id: string;
  storageLocation: string;
  warehouseSection?: string;
  rack?: string;
  zoneId: string;
  zone?: {
    zoneName?: string;
    warehouseId?: string;
    warehouse?: {
      id?: string;
      warehouseName?: string;
    };
  };
}

// Maps each status to a Chip color
const STATUS_COLORS: Record<
  InventoryStatus,
  "default" | "info" | "warning" | "success" | "error" | "secondary"
> = {
  RECEIVED: "info",
  PENDING_INSPECTION: "warning",
  UNDER_INSPECTION: "warning",
  STORED: "success",
  READY_FOR_DISPATCH: "success",
  DISPATCHED: "secondary",
  ON_HOLD: "warning",
  DAMAGED: "error",
};

// Maps each status to a readable label
const STATUS_LABELS: Record<InventoryStatus, string> = {
  RECEIVED: "Received",
  PENDING_INSPECTION: "Pending Inspection",
  UNDER_INSPECTION: "Under Inspection",
  STORED: "Stored",
  READY_FOR_DISPATCH: "Ready for Dispatch",
  DISPATCHED: "Dispatched",
  ON_HOLD: "On Hold",
  DAMAGED: "Damaged",
};

// Returns the Chip color for a status, with a fallback for unknown values
const getStatusColor = (status: InventoryStatus) =>
  STATUS_COLORS[status] || "default";

// Returns the readable label, or the raw status if it is unknown
const getStatusLabel = (status: InventoryStatus) =>
  STATUS_LABELS[status] || status;

// Formats a weight using Indian number formatting, e.g. "1,25,000 KG"
const formatWeight = (weight: number | undefined) =>
  `${Number(weight || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })} KG`;

// Formats a date as day, short month, and year
const formatDate = (date: string | undefined) => {
  if (!date) return "-";

  const parsed = new Date(date);

  // If the date is invalid, show the original string
  if (Number.isNaN(parsed.getTime())) return date;

  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

// Prefers the receiving reference number, then the cargo reference number
const getCargoRef = (item: InventoryRecord) =>
  item.cargoReceiving?.receivingReferenceNumber ||
  item.cargoReferenceNumber ||
  "-";

// Builds a "Zone / Section / Rack / Location" string, skipping empty parts
const getLocationName = (item: InventoryRecord) => {
  const location = item.storageLocation;

  if (!location) return "Location unavailable";

  return [
    location.zone?.zoneName,
    location.warehouseSection,
    location.rack,
    location.storageLocation,
  ]
    .filter(Boolean)
    .join(" / ");
};

// Extracts a readable message from an Axios error or a normal error
const getErrorMessage = (error: unknown) => {
  if (axios.isAxiosError(error)) {
    return (
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.message
    );
  }

  return error instanceof Error ? error.message : "Something went wrong";
};

// Reusable summary card with a title, value, subtitle, and colored icon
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
      height: "100%",
      border: "1px solid #E8EDF4",
      borderRadius: "12px",
      transition: "0.2s",
      // Slight lift effect on hover
      "&:hover": {
        boxShadow: "0 8px 24px rgba(20,40,80,0.07)",
        transform: "translateY(-2px)",
      },
    }}
  >
    <CardContent sx={{ p: 2.5 }}>
      <Stack
        direction="row"
        sx={{ justifyContent: "space-between", alignItems: "flex-start" }}
        spacing={2}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography
            variant="body2"
            sx={{ color: "text.secondary", fontWeight: 500 }}
          >
            {title}
          </Typography>

          <Typography
            variant="h4"
            sx={{
              fontWeight: 800,
              color: "#172B4D",
              mt: 1,
              fontSize: 24,
              whiteSpace: "nowrap",
            }}
          >
            {value}
          </Typography>

          <Typography
            variant="caption"
            sx={{ color: "text.secondary", display: "block", mt: 1 }}
          >
            {subtitle}
          </Typography>
        </Box>

        <Avatar
          sx={{
            width: 48,
            height: 48,
            bgcolor: `${color}15`,
            color,
            borderRadius: "10px",
          }}
        >
          {icon}
        </Avatar>
      </Stack>
    </CardContent>
  </Card>
);

// Main page: view, search, filter, update, and delete inventory records
export default function InventoryManagement() {
  // Data fetched from the server
  const [inventory, setInventory] = useState<InventoryRecord[]>([]);
  const [locations, setLocations] = useState<StorageLocation[]>([]);

  // Loading flags for the inventory and the storage locations
  const [loading, setLoading] = useState(true);
  const [locationLoading, setLocationLoading] = useState(false);

  // Search and filter values
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [warehouseFilter, setWarehouseFilter] = useState("ALL");

  // Pagination values (page index starts at 0)
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Record chosen for viewing, editing, or deleting
  const [selectedItem, setSelectedItem] = useState<InventoryRecord | null>(
    null,
  );

  // Dialog visibility flags
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  // Edit form values; "saving" is shared by update and delete
  const [editLocation, setEditLocation] = useState("");
  const [editStatus, setEditStatus] = useState<InventoryStatus>("STORED");
  const [saving, setSaving] = useState(false);

  // Popup notification state
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success" as "success" | "error" | "info",
  });

  // Shows a snackbar notification
  const showMessage = (
    message: string,
    severity: "success" | "error" | "info" = "success",
  ) => {
    setSnackbar({
      open: true,
      message,
      severity,
    });
  };

  // Fetches all inventory records
  const fetchInventory = async () => {
    try {
      setLoading(true);

      const response = await api.get("/warehouse-inventory");

      const records = response.data?.data;

      // Guard against a response that is not an array
      setInventory(Array.isArray(records) ? records : []);
    } catch (error) {
      showMessage(getErrorMessage(error), "error");
    } finally {
      setLoading(false);
    }
  };

  // Fetches all storage locations for the edit dropdown
  const fetchLocations = async () => {
    try {
      setLocationLoading(true);

      const response = await api.get("/storage-locations");

      const records = response.data?.data;

      setLocations(Array.isArray(records) ? records : []);
    } catch (error) {
      showMessage(getErrorMessage(error), "error");
    } finally {
      setLocationLoading(false);
    }
  };

  // Load data once when the page first mounts
  useEffect(() => {
    fetchInventory();
    fetchLocations();
  }, []);

  // Unique warehouse names for the warehouse filter
  const warehouseNames = useMemo(
    () =>
      Array.from(
        new Set(
          inventory
            .map((item) => item.warehouseName)
            .filter((name): name is string => Boolean(name)),
        ),
      ),
    [inventory],
  );

  // Records matching the search text and both filters
  const filteredInventory = useMemo(() => {
    const query = search.toLowerCase().trim();

    return inventory.filter((item) => {
      const matchesSearch =
        !query ||
        getCargoRef(item).toLowerCase().includes(query) ||
        item.cargoReferenceNumber?.toLowerCase().includes(query) ||
        item.bookingReferenceNumber?.toLowerCase().includes(query) ||
        item.cargoDescription?.toLowerCase().includes(query) ||
        item.warehouseName?.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "ALL" || item.currentStatus === statusFilter;

      const matchesWarehouse =
        warehouseFilter === "ALL" || item.warehouseName === warehouseFilter;

      return matchesSearch && matchesStatus && matchesWarehouse;
    });
  }, [inventory, search, statusFilter, warehouseFilter]);

  // Summary figures for the stat cards (based on all records, not filtered ones)
  const totalWeight = inventory.reduce(
    (sum, item) => sum + Number(item.totalWeight || 0),
    0,
  );

  const storedCount = inventory.filter(
    (item) => item.currentStatus === "STORED",
  ).length;

  const pendingCount = inventory.filter(
    (item) =>
      item.currentStatus === "PENDING_INSPECTION" ||
      item.currentStatus === "UNDER_INSPECTION",
  ).length;

  const damagedCount = inventory.filter(
    (item) => item.currentStatus === "DAMAGED",
  ).length;

  // Opens the edit dialog with the record's current values
  const handleEdit = (item: InventoryRecord) => {
    setSelectedItem(item);
    setEditLocation(item.storageLocationId);
    setEditStatus(item.currentStatus);
    setEditOpen(true);
  };

  // Locations belonging to the selected cargo's warehouse. IDs are compared
  // first because two warehouses can share the same name.
  const editableLocations = locations.filter((location) => {
    if (!selectedItem) return false;
    // Always keep the current location in the list
    if (location.id === selectedItem.storageLocationId) return true;

    const itemWarehouseId =
      selectedItem.storageLocation?.zone?.warehouseId ??
      selectedItem.cargoReceiving?.warehouseId;
    const locationWarehouseId =
      location.zone?.warehouseId ?? location.zone?.warehouse?.id;

    if (itemWarehouseId && locationWarehouseId) {
      return itemWarehouseId === locationWarehouseId;
    }

    // Fall back to the warehouse name when an ID is missing
    return (
      location.zone?.warehouse?.warehouseName === selectedItem.warehouseName
    );
  });

  // Saves the new location and status of the selected record
  const handleUpdate = async () => {
    if (!selectedItem) return;

    try {
      setSaving(true);

      await api.put(`/warehouse-inventory/${selectedItem.id}`, {
        storageLocationId: editLocation,
        currentStatus: editStatus,
      });

      showMessage("Inventory updated successfully");
      setEditOpen(false);

      // Refresh the table with the latest data
      await fetchInventory();
    } catch (error) {
      showMessage(getErrorMessage(error), "error");
    } finally {
      setSaving(false);
    }
  };

  // Deletes the selected inventory record
  const handleDelete = async () => {
    if (!selectedItem) return;

    try {
      setSaving(true);

      await api.delete(`/warehouse-inventory/${selectedItem.id}`);

      showMessage("Inventory record deleted successfully");
      setDeleteOpen(false);
      setSelectedItem(null);

      await fetchInventory();
    } catch (error) {
      showMessage(getErrorMessage(error), "error");
    } finally {
      setSaving(false);
    }
  };

  // Stay on a valid page when rows are deleted or filtered out.
  const lastPage = Math.max(
    Math.ceil(filteredInventory.length / rowsPerPage) - 1,
    0,
  );
  const currentPage = Math.min(page, lastPage);

  // Rows visible on the current page
  const paginatedInventory = filteredInventory.slice(
    currentPage * rowsPerPage,
    currentPage * rowsPerPage + rowsPerPage,
  );

  return (
    <Box
      sx={{
        width: "100%",
        minWidth: 0,
        p: { xs: 2, md: 3 },
        bgcolor: "#F5F7FB",
        minHeight: "100%",
      }}
    >
      {/* Page actions (the title is shown in the top bar) */}
      <Stack direction="row" sx={{ mb: 2, justifyContent: "flex-end" }}>
        <Stack direction="row" spacing={1}>
          <Button
            variant="outlined"
            startIcon={<RefreshOutlinedIcon />}
            // Reload both inventory and locations
            onClick={() => {
              fetchInventory();
              fetchLocations();
            }}
            sx={{
              borderRadius: "8px",
              textTransform: "none",
              fontWeight: 600,
              bgcolor: "#fff",
            }}
          >
            Refresh
          </Button>
        </Stack>
      </Stack>

      {/* Dashboard Cards */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            title="Total Inventory"
            value={inventory.length}
            subtitle="Cargo inventory records"
            icon={<Inventory2OutlinedIcon />}
            color="#3563C7"
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            title="Stored Cargo"
            value={storedCount}
            subtitle="Currently stored in warehouse"
            icon={<CheckCircleOutlineOutlinedIcon />}
            color="#11996D"
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            title="Pending Inspection"
            value={pendingCount}
            subtitle="Waiting for inspection"
            icon={<PendingActionsOutlinedIcon />}
            color="#D78A18"
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            title="Total Inventory Weight"
            value={formatWeight(totalWeight)}
            subtitle={`${damagedCount} damaged cargo records`}
            icon={<ScaleOutlinedIcon />}
            color="#7B4DC5"
          />
        </Grid>
      </Grid>

      {/* Main Table */}
      <Paper
        elevation={0}
        sx={{
          border: "1px solid #E7ECF3",
          borderRadius: "12px",
          overflow: "hidden",
        }}
      >
        {/* Table header: heading, search box, and filters */}
        <Box
          sx={{
            p: 2.5,
            borderBottom: "1px solid #EDF0F5",
          }}
        >
          <Stack
            direction={{ xs: "column", lg: "row" }}
            sx={{
              justifyContent: "space-between",
              alignItems: { xs: "stretch", lg: "center" },
            }}
            spacing={2}
          >
            <Box>
              <Typography
                variant="h6"
                sx={{ fontWeight: 750, color: "#172B4D" }}
              >
                Cargo Inventory
              </Typography>

              <Typography variant="body2" sx={{ color: "text.secondary" }}>
                Manage and track all warehouse inventory records
              </Typography>
            </Box>

            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={1.5}
              sx={{ minWidth: { lg: 600 } }}
            >
              <TextField
                size="small"
                fullWidth
                placeholder="Search cargo, booking, warehouse..."
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  // Go back to the first page whenever the search changes
                  setPage(0);
                }}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchOutlinedIcon color="action" />
                      </InputAdornment>
                    ),
                  },
                }}
              />

              {/* Status filter */}
              <FormControl size="small" sx={{ minWidth: 165 }}>
                <InputLabel>Status</InputLabel>

                <Select
                  value={statusFilter}
                  label="Status"
                  onChange={(event) => {
                    setStatusFilter(event.target.value);
                    setPage(0);
                  }}
                >
                  <MenuItem value="ALL">All Statuses</MenuItem>

                  {STATUS_OPTIONS.map((status) => (
                    <MenuItem key={status} value={status}>
                      {getStatusLabel(status)}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              {/* Warehouse filter */}
              <FormControl size="small" sx={{ minWidth: 165 }}>
                <InputLabel>Warehouse</InputLabel>

                <Select
                  value={warehouseFilter}
                  label="Warehouse"
                  onChange={(event) => {
                    setWarehouseFilter(event.target.value);
                    setPage(0);
                  }}
                >
                  <MenuItem value="ALL">All Warehouses</MenuItem>

                  {warehouseNames.map((warehouse) => (
                    <MenuItem key={warehouse} value={warehouse}>
                      {warehouse}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Stack>
          </Stack>
        </Box>

        {/* Inventory table */}
        <TableContainer sx={{ overflowX: "auto" }}>
          <Table sx={{ minWidth: 860, "& .MuiTableCell-root": { px: 1.5 } }}>
            <TableHead>
              <TableRow
                sx={{
                  bgcolor: "#F8FAFD",
                  "& th": {
                    color: "#52627A",
                    fontWeight: 700,
                    fontSize: 12,
                    whiteSpace: "nowrap",
                    py: 1.8,
                  },
                }}
              >
                <TableCell>CARGO / BOOKING REF</TableCell>
                <TableCell>WAREHOUSE / LOCATION</TableCell>
                <TableCell>DESCRIPTION</TableCell>
                <TableCell align="right">WEIGHT / PKGS</TableCell>
                <TableCell>RECEIVING DATE</TableCell>
                <TableCell>STATUS</TableCell>
                <TableCell align="center">ACTIONS</TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {/* Three cases: loading, no results, or data rows */}
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 7 }}>
                    <CircularProgress size={32} />

                    <Typography
                      variant="body2"
                      sx={{ color: "text.secondary", mt: 1.5 }}
                    >
                      Loading inventory records...
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : paginatedInventory.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 7 }}>
                    <Avatar
                      sx={{
                        width: 58,
                        height: 58,
                        mx: "auto",
                        bgcolor: "#EDF2FC",
                        color: "#5072B9",
                      }}
                    >
                      <InventoryOutlinedIcon fontSize="large" />
                    </Avatar>

                    <Typography sx={{ fontWeight: 700, mt: 2 }}>
                      No inventory records found
                    </Typography>

                    <Typography
                      variant="body2"
                      sx={{ color: "text.secondary" }}
                    >
                      Try changing your search or filters.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                paginatedInventory.map((item) => (
                  <TableRow
                    key={item.id}
                    hover
                    sx={{
                      "& td": {
                        py: 1.7,
                        borderColor: "#F0F2F6",
                      },
                    }}
                  >
                    {/* Cargo and booking references */}
                    <TableCell>
                      <Typography
                        sx={{ fontWeight: 700, color: "#2857B8", fontSize: 13 }}
                      >
                        {getCargoRef(item)}
                      </Typography>

                      <Typography sx={{ fontSize: 13, fontWeight: 600 }}>
                        {item.bookingReferenceNumber || "-"}
                      </Typography>
                    </TableCell>

                    {/* Warehouse name and storage location */}
                    <TableCell sx={{ minWidth: 190 }}>
                      <Stack
                        direction="row"
                        spacing={1}
                        sx={{ alignItems: "center" }}
                      >
                        <Avatar
                          sx={{
                            width: 32,
                            height: 32,
                            bgcolor: "#EEF2FA",
                            color: "#506A9B",
                          }}
                        >
                          <WarehouseOutlinedIcon fontSize="small" />
                        </Avatar>

                        <Box>
                          <Typography sx={{ fontWeight: 650, fontSize: 13 }}>
                            {item.warehouseName || "-"}
                          </Typography>

                          <Typography
                            variant="caption"
                            sx={{
                              color: "text.secondary",
                              display: "block",
                              maxWidth: 220,
                            }}
                          >
                            {getLocationName(item)}
                          </Typography>
                        </Box>
                      </Stack>
                    </TableCell>

                    {/* Long descriptions are cut off with "..." */}
                    <TableCell sx={{ maxWidth: 160 }}>
                      <Typography
                        sx={{
                          fontSize: 13,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {item.cargoDescription || "-"}
                      </Typography>
                    </TableCell>

                    {/* Weight and package count */}
                    <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                      <Typography sx={{ fontWeight: 650, fontSize: 13 }}>
                        {formatWeight(item.totalWeight)}
                      </Typography>
                      <Typography
                        variant="caption"
                        sx={{ color: "text.secondary" }}
                      >
                        {Number(item.totalPackages || 0).toLocaleString(
                          "en-IN",
                        )}{" "}
                        pkgs
                      </Typography>
                    </TableCell>

                    <TableCell sx={{ whiteSpace: "nowrap" }}>
                      <Stack
                        direction="row"
                        spacing={0.7}
                        sx={{ alignItems: "center" }}
                      >
                        <CalendarMonthOutlinedIcon
                          sx={{ fontSize: 16, color: "#8391A7" }}
                        />

                        <Typography sx={{ fontSize: 13 }}>
                          {formatDate(item.receivingDate)}
                        </Typography>
                      </Stack>
                    </TableCell>

                    <TableCell>
                      <Chip
                        size="small"
                        color={getStatusColor(item.currentStatus)}
                        label={getStatusLabel(item.currentStatus)}
                        sx={{
                          fontWeight: 650,
                          fontSize: 11,
                          borderRadius: "6px",
                        }}
                      />
                    </TableCell>

                    {/* View, edit, and delete actions */}
                    <TableCell align="center">
                      <Stack
                        direction="row"
                        spacing={0.5}
                        sx={{ justifyContent: "center" }}
                      >
                        <Tooltip title="View Details">
                          <IconButton
                            size="small"
                            onClick={() => {
                              setSelectedItem(item);
                              setDetailsOpen(true);
                            }}
                            sx={{ color: "#4265B4" }}
                          >
                            <VisibilityOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>

                        <Tooltip title="Edit Inventory">
                          <IconButton
                            size="small"
                            onClick={() => handleEdit(item)}
                            sx={{ color: "#D28A22" }}
                          >
                            <EditOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>

                        <Tooltip title="Delete Inventory">
                          <IconButton
                            size="small"
                            onClick={() => {
                              setSelectedItem(item);
                              setDeleteOpen(true);
                            }}
                            sx={{ color: "#D44747" }}
                          >
                            <DeleteOutlineOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>

        {/* Pagination controls */}
        <TablePagination
          component="div"
          count={filteredInventory.length}
          page={currentPage}
          onPageChange={(_, newPage) => setPage(newPage)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(event) => {
            setRowsPerPage(parseInt(event.target.value, 10));
            setPage(0);
          }}
          rowsPerPageOptions={[5, 10, 25, 50]}
        />
      </Paper>

      {/* Details Dialog */}
      <Dialog
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        fullWidth
        maxWidth="md"
      >
        <DialogTitle component="div" sx={{ pb: 1 }}>
          <Stack direction="row" sx={{ justifyContent: "space-between" }}>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>
                Cargo Inventory Details
              </Typography>

              <Typography variant="body2" sx={{ color: "text.secondary" }}>
                {selectedItem && getCargoRef(selectedItem)}
              </Typography>
            </Box>

            <IconButton onClick={() => setDetailsOpen(false)}>
              <CloseOutlinedIcon />
            </IconButton>
          </Stack>
        </DialogTitle>

        <DialogContent dividers>
          {selectedItem && (
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <DetailItem
                  label="Cargo Reference Number"
                  value={getCargoRef(selectedItem)}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <DetailItem
                  label="Booking Reference Number"
                  value={selectedItem.bookingReferenceNumber}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <DetailItem
                  label="Warehouse Name"
                  value={selectedItem.warehouseName}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <DetailItem
                  label="Storage Location"
                  value={getLocationName(selectedItem)}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <DetailItem
                  label="Cargo Description"
                  value={selectedItem.cargoDescription}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <DetailItem
                  label="Cargo Category"
                  value={selectedItem.cargoReceiving?.cargoCategory}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <DetailItem
                  label="Shipper Name"
                  value={selectedItem.cargoReceiving?.shipperName}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <DetailItem
                  label="Consignee Name"
                  value={selectedItem.cargoReceiving?.consigneeName}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <DetailItem
                  label="Total Packages"
                  value={selectedItem.totalPackages}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <DetailItem
                  label="Total Weight"
                  value={formatWeight(selectedItem.totalWeight)}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <DetailItem
                  label="Receiving Date"
                  value={formatDate(selectedItem.receivingDate)}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <DetailItem
                  label="Received By"
                  value={selectedItem.cargoReceiving?.receivedBy}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <DetailItem
                  label="Cargo Condition"
                  value={selectedItem.cargoReceiving?.conditionOfCargo}
                />
              </Grid>

              <Grid size={{ xs: 12 }}>
                <DetailItem
                  label="Remarks"
                  value={selectedItem.cargoReceiving?.remarks}
                />
              </Grid>
            </Grid>
          )}
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button
            variant="outlined"
            onClick={() => setDetailsOpen(false)}
            sx={{ textTransform: "none" }}
          >
            Close
          </Button>

          {selectedItem && (
            <Button
              variant="contained"
              startIcon={<EditOutlinedIcon />}
              // Switch from the details dialog to the edit dialog
              onClick={() => {
                setDetailsOpen(false);
                handleEdit(selectedItem);
              }}
              sx={{ textTransform: "none" }}
            >
              Edit Inventory
            </Button>
          )}
        </DialogActions>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog
        open={editOpen}
        // Prevent closing while saving
        onClose={() => !saving && setEditOpen(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle component="div">
          <Typography variant="h6" sx={{ fontWeight: 800 }}>
            Update Inventory
          </Typography>

          <Typography variant="body2" sx={{ color: "text.secondary" }}>
            Update storage location or cargo status
          </Typography>
        </DialogTitle>

        <DialogContent dividers>
          <Stack spacing={2.5} sx={{ pt: 1 }}>
            {/* Read-only summary of the cargo being edited */}
            <Paper
              variant="outlined"
              sx={{ p: 2, borderRadius: "8px", bgcolor: "#F8FAFD" }}
            >
              <Typography variant="caption" sx={{ color: "text.secondary" }}>
                Cargo Reference
              </Typography>

              <Typography sx={{ fontWeight: 750 }}>
                {selectedItem && getCargoRef(selectedItem)}
              </Typography>

              <Typography
                variant="body2"
                sx={{ color: "text.secondary", mt: 1 }}
              >
                {selectedItem?.cargoDescription}
              </Typography>
            </Paper>

            {/* Storage location (same warehouse only) */}
            <FormControl fullWidth>
              <InputLabel>Storage Location</InputLabel>

              <Select
                value={editLocation}
                label="Storage Location"
                onChange={(event) => setEditLocation(event.target.value)}
                disabled={locationLoading}
              >
                {editableLocations.map((location) => (
                  <MenuItem key={location.id} value={location.id}>
                    {[
                      location.zone?.zoneName,
                      location.warehouseSection,
                      location.rack,
                      location.storageLocation,
                    ]
                      .filter(Boolean)
                      .join(" / ")}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {/* Inventory status */}
            <FormControl fullWidth>
              <InputLabel>Inventory Status</InputLabel>

              <Select
                value={editStatus}
                label="Inventory Status"
                onChange={(event) =>
                  setEditStatus(event.target.value as InventoryStatus)
                }
              >
                {STATUS_OPTIONS.map((status) => (
                  <MenuItem key={status} value={status}>
                    {getStatusLabel(status)}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {/* Tells the user to use Cargo Movement for another warehouse */}
            <Alert severity="info">
              To move cargo to another warehouse, use the Cargo Movement module.
              In this update, the location must belong to the same warehouse.
            </Alert>
          </Stack>
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={() => setEditOpen(false)}
            disabled={saving}
            sx={{ textTransform: "none" }}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            onClick={handleUpdate}
            disabled={saving || !editLocation}
            sx={{ textTransform: "none" }}
          >
            {saving ? "Saving..." : "Save Changes"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog
        open={deleteOpen}
        onClose={() => !saving && setDeleteOpen(false)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle component="div">
          <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
            <Avatar
              sx={{
                bgcolor: "#FDECEC",
                color: "#C83E3E",
                width: 40,
                height: 40,
              }}
            >
              <WarningAmberOutlinedIcon />
            </Avatar>

            <Typography variant="h6" sx={{ fontWeight: 800 }}>
              Delete Inventory Record?
            </Typography>
          </Stack>
        </DialogTitle>

        <DialogContent>
          <Typography variant="body2" sx={{ color: "text.secondary" }}>
            Are you sure you want to delete cargo record{" "}
            <strong>{selectedItem && getCargoRef(selectedItem)}</strong>? This
            action cannot be undone.
          </Typography>

          <Alert severity="warning" sx={{ mt: 2 }}>
            Backend service may restore warehouse capacity when this record is
            deleted.
          </Alert>
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={() => setDeleteOpen(false)}
            disabled={saving}
            sx={{ textTransform: "none" }}
          >
            Cancel
          </Button>

          <Button
            color="error"
            variant="contained"
            onClick={handleDelete}
            disabled={saving}
            startIcon={<DeleteOutlineOutlinedIcon />}
            sx={{ textTransform: "none" }}
          >
            {saving ? "Deleting..." : "Delete Record"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar */}
      <Snackbar
        open={snackbar.open}
        // Closes automatically after 4 seconds
        autoHideDuration={4000}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          severity={snackbar.severity}
          variant="filled"
          onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
          sx={{ width: "100%" }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}

// Small labeled box used in the details dialog
function DetailItem({
  label,
  value,
}: {
  label: string;
  value: string | number | undefined | null;
}) {
  return (
    <Box
      sx={{
        p: 2,
        border: "1px solid #E8EDF4",
        borderRadius: "8px",
        height: "100%",
      }}
    >
      <Typography
        variant="caption"
        sx={{
          color: "text.secondary",
          fontWeight: 600,
          display: "block",
          mb: 0.7,
        }}
      >
        {label}
      </Typography>

      <Typography
        sx={{ fontWeight: 650, color: "#243B5A", overflowWrap: "anywhere" }}
      >
        {value ?? "-"}
      </Typography>
    </Box>
  );
}
