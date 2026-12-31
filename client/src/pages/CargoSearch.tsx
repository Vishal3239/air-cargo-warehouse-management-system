// React hooks for state, side effects, and refs, plus event types
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
// Material UI components used to build the filter form and results table
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Grid,
  InputAdornment,
  MenuItem,
  Paper,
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
import SearchIcon from "@mui/icons-material/Search";
import FilterAltIcon from "@mui/icons-material/FilterAlt";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import Inventory2Icon from "@mui/icons-material/Inventory2";
// Service function that calls the cargo search API
import { searchCargo } from "../services/cargoSearchService";

// Type definitions for records, filters, pagination, and status values
import type {
  CargoSearchRecord,
  CargoSearchFilters,
  CargoSearchPagination,
  CargoStatus,
} from "../services/cargoSearchService";

// Status options shown in the "Cargo Status" dropdown
const cargoStatuses: CargoStatus[] = [
  "RECEIVED",
  "PENDING_INSPECTION",
  "UNDER_INSPECTION",
  "STORED",
  "READY_FOR_DISPATCH",
  "DISPATCHED",
  "ON_HOLD",
  "DAMAGED",
];

// Maps each cargo status to a Chip color
const statusColors: Record<
  CargoStatus,
  "default" | "info" | "warning" | "success" | "error"
> = {
  RECEIVED: "info",
  PENDING_INSPECTION: "warning",
  UNDER_INSPECTION: "warning",
  STORED: "success",
  READY_FOR_DISPATCH: "success",
  DISPATCHED: "default",
  ON_HOLD: "warning",
  DAMAGED: "error",
};

// Default filter, sorting, and pagination values (also used on reset)
const initialFilters: CargoSearchFilters = {
  cargoReferenceNumber: "",
  bookingReferenceNumber: "",
  warehouseName: "",
  currentStatus: "",
  storageLocation: "",
  receivingDate: "",
  cargoCategory: "",
  sortBy: "receivingDate",
  sortOrder: "desc",
  page: 1,
  limit: 10,
};

// Fields the results can be sorted by
const sortOptions = [
  { value: "receivingDate", label: "Receiving Date" },
  { value: "cargoReferenceNumber", label: "Cargo Reference" },
  { value: "bookingReferenceNumber", label: "Booking Reference" },
  { value: "warehouseName", label: "Warehouse Name" },
  { value: "totalWeight", label: "Total Weight" },
  { value: "totalPackages", label: "Total Packages" },
  { value: "currentStatus", label: "Cargo Status" },
];

// Plain text filters, rendered in a loop to avoid repeating markup
const textFilters = [
  { field: "bookingReferenceNumber", label: "Booking Reference Number" },
  { field: "warehouseName", label: "Warehouse Name" },
  { field: "storageLocation", label: "Storage Location" },
  { field: "cargoCategory", label: "Cargo Category" },
] as const;

// Radius is given in px so the theme's shape.borderRadius does not multiply it
const panelSx = {
  borderRadius: "14px",
  border: "1px solid #e5eaf2",
  boxShadow: "0 2px 12px rgba(15,23,42,0.04)",
};

// Shared style for the filter action buttons
const buttonSx = {
  borderRadius: "10px",
  px: 2.5,
  py: 1,
  fontWeight: 700,
  textTransform: "none",
};

// Table column headings
const columns = [
  "Cargo Reference",
  "Booking Reference",
  "Warehouse",
  "Storage Location",
  "Category",
  "Packages",
  "Weight (KG)",
  "Receiving Date",
  "Status",
];

// Converts a status like "ON_HOLD" into "ON HOLD"
const getStatusLabel = (status: string) => status.replaceAll("_", " ");

// Shortens long UUIDs for display; other references are shown as they are
const shortRef = (value = "") =>
  /^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(value)
    ? value.slice(0, 8).toUpperCase()
    : value;

// Cargo search page: filter, sort, and paginate cargo inventory records
export default function CargoSearch() {
  // filters = what is currently being typed in the form
  const [filters, setFilters] = useState<CargoSearchFilters>(initialFilters);
  // applied = what was actually searched (pagination works on this)
  const [applied, setApplied] = useState<CargoSearchFilters>(initialFilters);

  // Search results and pagination details returned by the server
  const [cargoRecords, setCargoRecords] = useState<CargoSearchRecord[]>([]);
  const [pagination, setPagination] = useState<CargoSearchPagination>({
    currentPage: 1,
    pageSize: 10,
    totalRecords: 0,
    totalPages: 0,
  });

  // Loading and error states
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Prevents an older (slow) request's response from overwriting newer results
  const latestRequest = useRef(0);

  // Fetches cargo records for the given filters
  const loadCargo = async (searchFilters: CargoSearchFilters) => {
    // Give every request a unique, increasing id
    const requestId = ++latestRequest.current;
    setLoading(true);
    setError("");

    try {
      const response = await searchCargo(searchFilters);
      // Ignore the response if a newer request has been made
      if (requestId !== latestRequest.current) return;

      setCargoRecords(response.records);
      setPagination(response.pagination);
    } catch (err) {
      // Ignore errors from outdated requests too
      if (requestId !== latestRequest.current) return;

      console.error("Cargo search failed:", err);
      // Clear old results and reset the counts
      setCargoRecords([]);
      setPagination((prev) => ({
        ...prev,
        currentPage: 1,
        totalRecords: 0,
        totalPages: 0,
      }));
      setError("Failed to load cargo records. Please check backend server.");
    } finally {
      // Only the latest request may turn off the loader
      if (requestId === latestRequest.current) setLoading(false);
    }
  };

  // Load the default results when the page first mounts
  useEffect(() => {
    loadCargo(initialFilters);
  }, []);

  // Saves the applied filters and runs the search with them
  const runSearch = (next: CargoSearchFilters) => {
    setApplied(next);
    loadCargo(next);
  };

  // Updates a single filter field as the user types
  const handleChange = (field: keyof CargoSearchFilters, value: string) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  // Applies the form filters, starting from the first page
  const handleSearch = (event: FormEvent) => {
    event.preventDefault(); // Pressing Enter also runs the search
    runSearch({ ...filters, page: 1 });
  };

  // Restores the default filters and reloads the results
  const handleReset = () => {
    setFilters(initialFilters);
    runSearch(initialFilters);
  };

  // Results update as soon as the sorting changes
  const handleSortChange = (
    field: "sortBy" | "sortOrder",
    value: string,
  ) => {
    handleChange(field, value);
    runSearch({ ...applied, [field]: value, page: 1 });
  };

  // MUI pages start at 0, while the API pages start at 1
  const handlePageChange = (_event: unknown, newPage: number) => {
    runSearch({ ...applied, page: newPage + 1 });
  };

  // Changes the page size and goes back to the first page
  const handleRowsPerPageChange = (
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    runSearch({ ...applied, page: 1, limit: Number(event.target.value) });
  };

  // Safe numeric values for the pagination component
  const totalRecords = Number(pagination.totalRecords) || 0;
  const pageSize = Number(applied.limit) || 10;
  // The page index must be 0 when there are no records
  const page = totalRecords
    ? Math.max(0, Number(pagination.currentPage) - 1)
    : 0;

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, bgcolor: "#f7f9fc", minHeight: "100%" }}>
      {/* Header (the title is already shown in the app's top bar) */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        sx={{
          justifyContent: "space-between",
          alignItems: { xs: "flex-start", sm: "center" },
          mb: 3,
        }}
      >
        <Typography sx={{ color: "text.secondary" }}>
          Search, filter and track cargo inventory records
        </Typography>

        {/* Total number of matching records */}
        <Chip
          icon={<Inventory2Icon />}
          label={`${totalRecords} Cargo Records`}
          color="primary"
          variant="outlined"
        />
      </Stack>

      {/* Filters */}
      <Paper
        component="form"
        onSubmit={handleSearch}
        elevation={0}
        sx={{ ...panelSx, p: { xs: 2, md: 3 }, mb: 3 }}
      >
        <Stack
          direction="row"
          spacing={1}
          sx={{ alignItems: "center", mb: 2.5 }}
        >
          <FilterAltIcon color="primary" />
          <Typography sx={{ fontSize: 18, fontWeight: 800 }}>
            Search Filters
          </Typography>
        </Stack>

        <Grid container spacing={2}>
          {/* Cargo reference field with a search icon */}
          <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
            <TextField
              fullWidth
              size="small"
              label="Cargo Reference Number"
              value={filters.cargoReferenceNumber}
              onChange={(e) =>
                handleChange("cargoReferenceNumber", e.target.value)
              }
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon fontSize="small" />
                    </InputAdornment>
                  ),
                },
              }}
            />
          </Grid>

          {/* Remaining text filters */}
          {textFilters.map(({ field, label }) => (
            <Grid key={field} size={{ xs: 12, sm: 6, lg: 4 }}>
              <TextField
                fullWidth
                size="small"
                label={label}
                value={filters[field]}
                onChange={(e) => handleChange(field, e.target.value)}
              />
            </Grid>
          ))}

          {/* Status dropdown */}
          <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Cargo Status"
              value={filters.currentStatus}
              onChange={(e) => handleChange("currentStatus", e.target.value)}
              slotProps={{
                // Show "All Statuses" even when the value is empty
                select: { displayEmpty: true },
                inputLabel: { shrink: true },
              }}
            >
              <MenuItem value="">All Statuses</MenuItem>
              {cargoStatuses.map((status) => (
                <MenuItem key={status} value={status}>
                  {getStatusLabel(status)}
                </MenuItem>
              ))}
            </TextField>
          </Grid>

          {/* Receiving date filter */}
          <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
            <TextField
              fullWidth
              size="small"
              type="date"
              label="Receiving Date"
              value={filters.receivingDate}
              onChange={(e) => handleChange("receivingDate", e.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
            />
          </Grid>

          {/* Sort field */}
          <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Sort By"
              value={filters.sortBy}
              onChange={(e) => handleSortChange("sortBy", e.target.value)}
            >
              {sortOptions.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </TextField>
          </Grid>

          {/* Sort direction */}
          <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Sort Order"
              value={filters.sortOrder}
              onChange={(e) => handleSortChange("sortOrder", e.target.value)}
            >
              <MenuItem value="asc">Ascending</MenuItem>
              <MenuItem value="desc">Descending</MenuItem>
            </TextField>
          </Grid>
        </Grid>

        {/* Reset and apply buttons */}
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1.5}
          sx={{ justifyContent: "flex-end", mt: 2.5 }}
        >
          <Button
            type="button"
            variant="outlined"
            color="inherit"
            startIcon={<RestartAltIcon />}
            onClick={handleReset}
            sx={buttonSx}
          >
            Reset Filters
          </Button>

          <Button
            type="submit"
            variant="contained"
            startIcon={<SearchIcon />}
            disabled={loading}
            sx={buttonSx}
          >
            Apply Filters
          </Button>
        </Stack>
      </Paper>

      {/* Results */}
      <Paper elevation={0} sx={{ ...panelSx, overflow: "hidden" }}>
        <Box sx={{ p: 2.5, borderBottom: "1px solid #e5eaf2" }}>
          <Typography sx={{ fontSize: 18, fontWeight: 800 }}>
            Cargo Search Results
          </Typography>
          <Typography sx={{ fontSize: 13, color: "text.secondary" }}>
            Showing matching cargo inventory records
          </Typography>
        </Box>

        {error && (
          <Alert severity="error" sx={{ m: 2 }}>
            {error}
          </Alert>
        )}

        {/* Show a spinner while loading, otherwise the table */}
        {loading ? (
          <Box sx={{ py: 8, display: "flex", justifyContent: "center" }}>
            <CircularProgress />
          </Box>
        ) : (
          <TableContainer>
            <Table sx={{ minWidth: 1000 }}>
              <TableHead>
                <TableRow sx={{ bgcolor: "#f8fafc" }}>
                  {columns.map((column) => (
                    <TableCell
                      key={column}
                      // Numeric columns are right-aligned
                      align={
                        column === "Packages" || column === "Weight (KG)"
                          ? "right"
                          : "left"
                      }
                      sx={{
                        fontWeight: 700,
                        color: "#475569",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {column}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>

              <TableBody>
                {/* Empty state when there are no results */}
                {cargoRecords.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={columns.length} align="center">
                      <Box sx={{ py: 5 }}>
                        <Inventory2Icon
                          sx={{ fontSize: 45, color: "#94a3b8", mb: 1 }}
                        />
                        <Typography sx={{ color: "text.secondary" }}>
                          No cargo records found
                        </Typography>
                      </Box>
                    </TableCell>
                  </TableRow>
                ) : (
                  cargoRecords.map((cargo) => (
                    <TableRow key={cargo.id} hover>
                      <TableCell sx={{ whiteSpace: "nowrap" }}>
                        {/* Hovering shows the full reference number */}
                        <Tooltip title={cargo.cargoReferenceNumber}>
                          <Typography
                            component="span"
                            sx={{
                              fontSize: 14,
                              fontWeight: 700,
                              color: "primary.main",
                            }}
                          >
                            {shortRef(cargo.cargoReferenceNumber)}
                          </Typography>
                        </Tooltip>
                      </TableCell>

                      <TableCell sx={{ whiteSpace: "nowrap" }}>
                        {cargo.bookingReferenceNumber}
                      </TableCell>
                      <TableCell>{cargo.warehouseName || "-"}</TableCell>
                      <TableCell>
                        {cargo.storageLocation?.storageLocation || "-"}
                      </TableCell>
                      <TableCell>
                        {cargo.cargoReceiving?.cargoCategory || "-"}
                      </TableCell>
                      <TableCell align="right">{cargo.totalPackages}</TableCell>
                      <TableCell align="right">
                        {/* Indian number formatting */}
                        {Number(cargo.totalWeight).toLocaleString("en-IN")}
                      </TableCell>
                      <TableCell sx={{ whiteSpace: "nowrap" }}>
                        {/* Date shown as day, short month, and year */}
                        {cargo.receivingDate
                          ? new Date(cargo.receivingDate).toLocaleDateString(
                              "en-IN",
                              {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              },
                            )
                          : "-"}
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={getStatusLabel(cargo.currentStatus)}
                          color={
                            statusColors[cargo.currentStatus] || "default"
                          }
                          size="small"
                          sx={{ fontWeight: 700 }}
                        />
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        {/* Pagination controls */}
        <TablePagination
          component="div"
          count={totalRecords}
          page={page}
          onPageChange={handlePageChange}
          rowsPerPage={pageSize}
          onRowsPerPageChange={handleRowsPerPageChange}
          rowsPerPageOptions={[5, 10, 25, 50, 100]}
        />
      </Paper>
    </Box>
  );
}