import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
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

import SearchIcon from "@mui/icons-material/Search";
import FilterAltIcon from "@mui/icons-material/FilterAlt";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import Inventory2Icon from "@mui/icons-material/Inventory2";
import { searchCargo } from "../services/cargoSearchService";

import type {
  CargoSearchRecord,
  CargoSearchFilters,
  CargoSearchPagination,
  CargoStatus,
} from "../services/cargoSearchService";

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

const sortOptions = [
  { value: "receivingDate", label: "Receiving Date" },
  { value: "cargoReferenceNumber", label: "Cargo Reference" },
  { value: "bookingReferenceNumber", label: "Booking Reference" },
  { value: "warehouseName", label: "Warehouse Name" },
  { value: "totalWeight", label: "Total Weight" },
  { value: "totalPackages", label: "Total Packages" },
  { value: "currentStatus", label: "Cargo Status" },
];

const textFilters = [
  { field: "bookingReferenceNumber", label: "Booking Reference Number" },
  { field: "warehouseName", label: "Warehouse Name" },
  { field: "storageLocation", label: "Storage Location" },
  { field: "cargoCategory", label: "Cargo Category" },
] as const;

// Radius px me diya hai taaki theme ka shape.borderRadius multiply na ho
const panelSx = {
  borderRadius: "14px",
  border: "1px solid #e5eaf2",
  boxShadow: "0 2px 12px rgba(15,23,42,0.04)",
};

const buttonSx = {
  borderRadius: "10px",
  px: 2.5,
  py: 1,
  fontWeight: 700,
  textTransform: "none",
};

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

const getStatusLabel = (status: string) => status.replaceAll("_", " ");

// Lambi UUID ko chhota dikhane ke liye; baaki references as-is
const shortRef = (value = "") =>
  /^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(value)
    ? value.slice(0, 8).toUpperCase()
    : value;

export default function CargoSearch() {
  // filters = form me jo type ho raha hai
  const [filters, setFilters] = useState<CargoSearchFilters>(initialFilters);
  // applied = jo actually search hua hai (pagination isi par chalega)
  const [applied, setApplied] = useState<CargoSearchFilters>(initialFilters);

  const [cargoRecords, setCargoRecords] = useState<CargoSearchRecord[]>([]);
  const [pagination, setPagination] = useState<CargoSearchPagination>({
    currentPage: 1,
    pageSize: 10,
    totalRecords: 0,
    totalPages: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Purani (slow) request ka response naye result ko overwrite na kare
  const latestRequest = useRef(0);

  const loadCargo = async (searchFilters: CargoSearchFilters) => {
    const requestId = ++latestRequest.current;
    setLoading(true);
    setError("");

    try {
      const response = await searchCargo(searchFilters);
      if (requestId !== latestRequest.current) return;

      setCargoRecords(response.records);
      setPagination(response.pagination);
    } catch (err) {
      if (requestId !== latestRequest.current) return;

      console.error("Cargo search failed:", err);
      setCargoRecords([]);
      setPagination((prev) => ({
        ...prev,
        currentPage: 1,
        totalRecords: 0,
        totalPages: 0,
      }));
      setError("Failed to load cargo records. Please check backend server.");
    } finally {
      if (requestId === latestRequest.current) setLoading(false);
    }
  };

  useEffect(() => {
    loadCargo(initialFilters);
  }, []);

  const runSearch = (next: CargoSearchFilters) => {
    setApplied(next);
    loadCargo(next);
  };

  const handleChange = (field: keyof CargoSearchFilters, value: string) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const handleSearch = (event: FormEvent) => {
    event.preventDefault(); // Enter dabane par bhi search hoga
    runSearch({ ...filters, page: 1 });
  };

  const handleReset = () => {
    setFilters(initialFilters);
    runSearch(initialFilters);
  };

  // Sort badalte hi result update hoga
  const handleSortChange = (
    field: "sortBy" | "sortOrder",
    value: string,
  ) => {
    handleChange(field, value);
    runSearch({ ...applied, [field]: value, page: 1 });
  };

  const handlePageChange = (_event: unknown, newPage: number) => {
    runSearch({ ...applied, page: newPage + 1 });
  };

  const handleRowsPerPageChange = (
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    runSearch({ ...applied, page: 1, limit: Number(event.target.value) });
  };

  const totalRecords = Number(pagination.totalRecords) || 0;
  const pageSize = Number(applied.limit) || 10;
  const page = totalRecords
    ? Math.max(0, Number(pagination.currentPage) - 1)
    : 0;

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, bgcolor: "#f7f9fc", minHeight: "100%" }}>
      {/* Header (title app ke top bar me pehle se hai) */}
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

          <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Cargo Status"
              value={filters.currentStatus}
              onChange={(e) => handleChange("currentStatus", e.target.value)}
              slotProps={{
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
                        {Number(cargo.totalWeight).toLocaleString("en-IN")}
                      </TableCell>
                      <TableCell sx={{ whiteSpace: "nowrap" }}>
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