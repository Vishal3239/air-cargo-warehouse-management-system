import { useEffect, useMemo, useState } from "react";
import api from "../services/api";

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
  Grid,
  IconButton,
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

import Add from "@mui/icons-material/Add";
import Assignment from "@mui/icons-material/Assignment";
import CheckCircle from "@mui/icons-material/CheckCircle";
import Close from "@mui/icons-material/Close";
import Delete from "@mui/icons-material/Delete";
import EditOutlined from "@mui/icons-material/EditOutlined";
import FactCheckOutlined from "@mui/icons-material/FactCheckOutlined";
import Inventory2Outlined from "@mui/icons-material/Inventory2Outlined";
import Refresh from "@mui/icons-material/Refresh";
import Search from "@mui/icons-material/Search";
import VisibilityOutlined from "@mui/icons-material/VisibilityOutlined";
import WarningAmberOutlined from "@mui/icons-material/WarningAmberOutlined";
import CancelOutlined from "@mui/icons-material/CancelOutlined";

// ---------- Types and constants ----------

// Possible states of an inspection
type InspectionStatus = "PENDING" | "APPROVED" | "REJECTED";

// Cargo receiving record
interface CargoReceiving {
  id: string;
  receivingReferenceNumber: string;
  cargoBookingReference: string;
  shipperName: string;
  consigneeName: string;
  cargoDescription: string;
  cargoCategory: string;
  totalPackages: number;
  receivedWeightKG: number;
  receivingDate: string;
  receivingTime: string;
  receivedBy: string;
  conditionOfCargo: string;
  remarks?: string;
}

// Inspection record returned by the backend
interface CargoInspection {
  id: string;
  inspectionReferenceNumber: string;
  cargoReferenceNumber: string;
  cargoReceivingId: string;
  inspectionDate: string;
  inspectorName: string;
  packageCondition: string;
  weightVerification: number;
  damageDetails?: string | null;
  inspectionRemarks?: string | null;
  inspectionStatus: InspectionStatus;
  cargoReceiving?: CargoReceiving;
  createdAt?: string;
  updatedAt?: string;
}

// Values held by the create/edit form (weight is kept as text while typing)
interface InspectionForm {
  cargoReceivingId: string;
  inspectorName: string;
  packageCondition: string;
  weightVerification: string;
  damageDetails: string;
  inspectionRemarks: string;
  inspectionStatus: InspectionStatus;
}

// Default values for a new inspection
const INITIAL_FORM: InspectionForm = {
  cargoReceivingId: "",
  inspectorName: "",
  packageCondition: "GOOD",
  weightVerification: "",
  damageDetails: "",
  inspectionRemarks: "",
  inspectionStatus: "PENDING",
};

// Options for the status dropdowns
const STATUS_OPTIONS: InspectionStatus[] = [
  "PENDING",
  "APPROVED",
  "REJECTED",
];

// Options for the package condition dropdown
const CONDITION_OPTIONS = [
  "GOOD",
  "DAMAGED",
  "PARTIALLY_DAMAGED",
  "WET",
  "BROKEN",
  "MISSING_PACKAGES",
  "OTHER",
];

// Returns the chip colour for an inspection status
const getStatusColor = (
  status: InspectionStatus,
): "warning" | "success" | "error" => {
  switch (status) {
    case "APPROVED":
      return "success";
    case "REJECTED":
      return "error";
    default:
      return "warning";
  }
};

// Replaces underscores with spaces, e.g. PARTIALLY_DAMAGED -> PARTIALLY DAMAGED
const formatStatus = (status: string) =>
  status.replaceAll("_", " ");

// Formats a date as, for example, 31 Dec 2026
const formatDate = (date?: string) => {
  if (!date) return "-";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

// The backend sends UUIDs, so show a shortened form in the table
const shortRef = (ref?: string) =>
  ref && /^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(ref)
    ? ref.slice(0, 8).toUpperCase()
    : (ref ?? "-");

// Prefers the receiving reference number over the cargo reference
const getCargoRef = (item: CargoInspection) =>
  item.cargoReceiving?.receivingReferenceNumber ??
  shortRef(item.cargoReferenceNumber);

// Returns up to two initials for the inspector's avatar
const getInitials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

export default function CargoInspection() {
  const [inspections, setInspections] = useState<CargoInspection[]>([]);
  const [receivings, setReceivings] = useState<CargoReceiving[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const [formOpen, setFormOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const [selectedInspection, setSelectedInspection] =
    useState<CargoInspection | null>(null);

  const [form, setForm] = useState<InspectionForm>(INITIAL_FORM);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // ---------- API calls ----------

  // Loads all inspection records
  const fetchInspections = async () => {
    try {
      setLoading(true);

      const response = await api.get("/cargo-inspections");

      setInspections(response.data.data ?? []);
    } catch (err) {
      console.error(err);
      setError("Unable to load cargo inspections.");
    } finally {
      setLoading(false);
    }
  };

  // Loads receiving records for the form dropdown
  const fetchReceivings = async () => {
    try {
      const response = await api.get("/cargo-receiving");

      setReceivings(response.data.data ?? []);
    } catch (err) {
      console.error(err);
    }
  };

  // Load data when the page first opens
  useEffect(() => {
    fetchInspections();
    fetchReceivings();
  }, []);

  // ---------- Statistics: record counts by inspection status ----------

  const stats = useMemo(() => {
    return {
      total: inspections.length,

      pending: inspections.filter(
        (item) => item.inspectionStatus === "PENDING",
      ).length,

      approved: inspections.filter(
        (item) => item.inspectionStatus === "APPROVED",
      ).length,

      rejected: inspections.filter(
        (item) => item.inspectionStatus === "REJECTED",
      ).length,
    };
  }, [inspections]);

  // ---------- Search, status filter and pagination ----------

  const filteredInspections = useMemo(() => {
    return inspections.filter((item) => {
      const keyword = search.toLowerCase().trim();

      const matchesSearch =
        item.inspectionReferenceNumber?.toLowerCase().includes(keyword) ||
        item.cargoReferenceNumber?.toLowerCase().includes(keyword) ||
        item.inspectorName?.toLowerCase().includes(keyword) ||
        item.cargoReceiving?.receivingReferenceNumber
          ?.toLowerCase()
          .includes(keyword) ||
        item.cargoReceiving?.shipperName?.toLowerCase().includes(keyword) ||
        item.cargoReceiving?.cargoBookingReference
          ?.toLowerCase()
          .includes(keyword);

      const matchesStatus =
        statusFilter === "ALL" ||
        item.inspectionStatus === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [inspections, search, statusFilter]);

  // Stay on a valid page when rows are deleted or filtered out
  const lastPage = Math.max(
    Math.ceil(filteredInspections.length / rowsPerPage) - 1,
    0,
  );
  const currentPage = Math.min(page, lastPage);

  const paginatedInspections = filteredInspections.slice(
    currentPage * rowsPerPage,
    currentPage * rowsPerPage + rowsPerPage,
  );

  // ---------- Create and edit form ----------

  // Opens an empty form for a new inspection
  const handleAdd = () => {
    setSelectedInspection(null);
    setForm(INITIAL_FORM);
    setFormOpen(true);
    setError("");
  };

  // Opens the form pre-filled with the selected inspection
  const handleEdit = (inspection: CargoInspection) => {
    setSelectedInspection(inspection);

    setForm({
      cargoReceivingId: inspection.cargoReceivingId,
      inspectorName: inspection.inspectorName,
      packageCondition: inspection.packageCondition,
      weightVerification: String(inspection.weightVerification),
      damageDetails: inspection.damageDetails ?? "",
      inspectionRemarks: inspection.inspectionRemarks ?? "",
      inspectionStatus: inspection.inspectionStatus,
    });

    setFormOpen(true);
    setError("");
  };

  // Validates the form, then creates or updates the inspection
  const handleSave = async () => {
    setError("");
    setMessage("");

    if (!selectedInspection && !form.cargoReceivingId) {
      setError("Please select a cargo receiving record.");
      return;
    }

    if (!form.inspectorName.trim()) {
      setError("Inspector name is required.");
      return;
    }

    if (!form.packageCondition) {
      setError("Package condition is required.");
      return;
    }

    const weight = Number(form.weightVerification);

    if (!Number.isFinite(weight) || weight <= 0) {
      setError("Weight verification must be a positive number.");
      return;
    }

    // The receiving record is sent only when creating a new inspection
    const payload = {
      ...(selectedInspection
        ? {}
        : { cargoReceivingId: form.cargoReceivingId }),

      inspectorName: form.inspectorName.trim(),
      packageCondition: form.packageCondition,
      weightVerification: weight,
      damageDetails: form.damageDetails.trim(),
      inspectionRemarks: form.inspectionRemarks.trim(),
      inspectionStatus: form.inspectionStatus,
    };

    try {
      setSaving(true);

      if (selectedInspection) {
        await api.put(
          `/cargo-inspections/${selectedInspection.id}`,
          payload,
        );

        setMessage("Inspection updated successfully.");
      } else {
        await api.post("/cargo-inspections", payload);

        setMessage("Cargo inspection created successfully.");
      }

      setFormOpen(false);

      await fetchInspections();
    } catch (err: any) {
      console.error(err);

      setError(
        err?.response?.data?.message ??
          "Unable to save inspection record.",
      );
    } finally {
      setSaving(false);
    }
  };

  // Closes the form and clears any error
  const closeForm = () => {
    setFormOpen(false);
    setError("");
  };

  // ---------- Status update ----------

  // Approves or rejects an inspection directly from the table
  const updateStatus = async (
    inspection: CargoInspection,
    status: InspectionStatus,
  ) => {
    try {
      setError("");
      setMessage("");

      await api.put(`/cargo-inspections/${inspection.id}`, {
        inspectionStatus: status,
      });

      setMessage(
        `Inspection marked as ${formatStatus(status)}.`,
      );

      await fetchInspections();
    } catch (err: any) {
      console.error(err);

      setError(
        err?.response?.data?.message ??
          "Unable to update inspection status.",
      );
    }
  };

  // ---------- Delete ----------

  // Deletes the selected inspection after confirmation
  const handleDelete = async () => {
    if (!selectedInspection) return;

    try {
      setSaving(true);

      await api.delete(
        `/cargo-inspections/${selectedInspection.id}`,
      );

      setDeleteOpen(false);
      setSelectedInspection(null);

      setMessage("Inspection deleted successfully.");

      await fetchInspections();
    } catch (err: any) {
      console.error(err);

      setError(
        err?.response?.data?.message ??
          "Unable to delete inspection.",
      );
    } finally {
      setSaving(false);
    }
  };

  // ---------- User interface ----------

  return (
    <Box
      sx={{
        p: { xs: 2, md: 3 },
        bgcolor: "#f5f7fb",
        minHeight: "100vh",
      }}
    >
      {/* Page actions (the page title is already shown in the top bar) */}

      <Stack direction="row" sx={{ justifyContent: "flex-end", mb: 2 }}>
        <Stack direction="row" spacing={1}>
          <Button
            variant="outlined"
            startIcon={<Refresh />}
            onClick={() => {
              fetchInspections();
              fetchReceivings();
            }}
            sx={{
              borderRadius: "8px",
              textTransform: "none",
              fontWeight: 650,
              bgcolor: "#fff",
            }}
          >
            Refresh
          </Button>

          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={handleAdd}
            sx={{
              px: 2.5,
              py: 1.2,
              borderRadius: "8px",
              textTransform: "none",
              fontWeight: 700,
              boxShadow: "0 4px 12px rgba(37,99,235,0.18)",
            }}
          >
            New Inspection
          </Button>
        </Stack>
      </Stack>

      {/* Success and error messages */}

      {message && (
        <Alert
          severity="success"
          sx={{ mb: 2, borderRadius: "8px" }}
          onClose={() => setMessage("")}
        >
          {message}
        </Alert>
      )}

      {error && !formOpen && (
        <Alert
          severity="error"
          sx={{ mb: 2, borderRadius: "8px" }}
          onClose={() => setError("")}
        >
          {error}
        </Alert>
      )}

      {/* Summary statistic cards */}

      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            title="Total Inspections"
            value={stats.total}
            icon={<FactCheckOutlined />}
            color="#2563eb"
            bg="#dbeafe"
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            title="Pending Review"
            value={stats.pending}
            icon={<WarningAmberOutlined />}
            color="#d97706"
            bg="#fef3c7"
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            title="Approved"
            value={stats.approved}
            icon={<CheckCircle />}
            color="#059669"
            bg="#d1fae5"
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            title="Rejected"
            value={stats.rejected}
            icon={<CancelOutlined />}
            color="#dc2626"
            bg="#fee2e2"
          />
        </Grid>
      </Grid>

      {/* Inspection records: search, filter, table and pagination */}

      <Paper
        elevation={0}
        sx={{
          border: "1px solid #e5eaf2",
          borderRadius: "12px",
          overflow: "hidden",
          bgcolor: "#fff",
        }}
      >
        <Box sx={{ p: { xs: 2, md: 3 } }}>
          <Stack
            direction={{ xs: "column", md: "row" }} sx={{ justifyContent: "space-between", alignItems: { xs: "flex-start", md: "center" } }}
            spacing={2}
          >
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>
                Inspection Records
              </Typography>

              <Typography variant="body2" sx={{ color: "text.secondary", mt: 0.5 }}>
                Review cargo inspections and their current approval status.
              </Typography>
            </Box>

            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={1.5} sx={{ width: { xs: "100%", md: "auto" } }}
            >
              <TextField
                size="small"
                placeholder="Search inspections..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(0);
                }}
                sx={{
                  minWidth: { sm: 260 },
                  "& .MuiOutlinedInput-root": {
                    borderRadius: "8px",
                  },
                }}
                slotProps={{
                  input: {
                    startAdornment: (
                    <InputAdornment position="start">
                      <Search fontSize="small" />
                    </InputAdornment>
                  ),
                  },
                }}
              />

              <TextField
                select
                size="small"
                label="Status"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(0);
                }}
                sx={{
                  minWidth: 150,
                  "& .MuiOutlinedInput-root": {
                    borderRadius: "8px",
                  },
                }}
              >
                <MenuItem value="ALL">All Status</MenuItem>

                {STATUS_OPTIONS.map((status) => (
                  <MenuItem key={status} value={status}>
                    {formatStatus(status)}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>
          </Stack>
        </Box>

        <Divider />

        {loading ? (
          <Box sx={{ py: 8, display: "flex", justifyContent: "center" }}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            <TableContainer sx={{ overflowX: "auto" }}>
              <Table sx={{ minWidth: 900, "& .MuiTableCell-root": { px: 1.5 } }}>
                <TableHead>
                  <TableRow
                    sx={{
                      bgcolor: "#f8fafc",
                      "& th": {
                        fontWeight: 750,
                        color: "#475569",
                        fontSize: 13,
                        py: 2,
                      },
                    }}
                  >
                    <TableCell>Inspection Reference</TableCell>
                    <TableCell>Cargo Reference</TableCell>
                    <TableCell>Inspector</TableCell>
                    <TableCell>Package Condition</TableCell>
                    <TableCell>Verified Weight</TableCell>
                    <TableCell>Inspection Date</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>

                <TableBody>
                  {paginatedInspections.map((inspection) => (
                    <TableRow
                      key={inspection.id}
                      hover
                      sx={{
                        "& td": {
                          py: 2,
                          borderBottom: "1px solid #f1f5f9",
                        },
                      }}
                    >
                      <TableCell>
                        <Typography sx={{ fontWeight: 700, color: "#1d4ed8" }}
                          variant="body2"
                        >
                          <span title={inspection.inspectionReferenceNumber}>
                            {shortRef(inspection.inspectionReferenceNumber)}
                          </span>
                        </Typography>

                        <Typography variant="caption" sx={{ color: "text.secondary" }}>
                          {inspection.cargoReceiving?.cargoBookingReference ??
                            "Cargo Inspection"}
                        </Typography>
                      </TableCell>

                      <TableCell>
                        <Typography sx={{ fontWeight: 650 }} variant="body2">
                          {getCargoRef(inspection)}
                        </Typography>

                        <Typography variant="caption" sx={{ color: "text.secondary" }}>
                          {inspection.cargoReceiving?.cargoDescription ?? "-"}
                        </Typography>
                      </TableCell>

                      <TableCell>
                        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                          <Avatar
                            sx={{
                              width: 32,
                              height: 32,
                              bgcolor: "#e0e7ff",
                              color: "#3730a3",
                              fontSize: 12,
                              fontWeight: 750,
                            }}
                          >
                            {getInitials(inspection.inspectorName)}
                          </Avatar>

                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {inspection.inspectorName}
                          </Typography>
                        </Stack>
                      </TableCell>

                      <TableCell>
                        <Chip
                          size="small"
                          label={formatStatus(inspection.packageCondition)}
                          variant="outlined"
                          sx={{
                            borderRadius: "6px",
                            fontWeight: 600,
                          }}
                        />
                      </TableCell>

                      <TableCell>
                        <Typography variant="body2" sx={{ fontWeight: 700 }}>
                          {Number(inspection.weightVerification).toLocaleString("en-IN")} kg
                        </Typography>
                      </TableCell>

                      <TableCell>
                        <Typography variant="body2">
                          {formatDate(inspection.inspectionDate)}
                        </Typography>
                      </TableCell>

                      <TableCell>
                        <Chip
                          label={formatStatus(inspection.inspectionStatus)}
                          color={getStatusColor(inspection.inspectionStatus)}
                          size="small"
                          sx={{
                            fontWeight: 700,
                            borderRadius: "6px",
                          }}
                        />
                      </TableCell>

                      <TableCell align="right">
                        <Stack
                          direction="row"
                          spacing={0.5} sx={{ justifyContent: "flex-end" }}
                        >
                          <Tooltip title="View Details">
                            <IconButton
                              size="small"
                              onClick={() => {
                                setSelectedInspection(inspection);
                                setViewOpen(true);
                              }}
                              sx={{
                                bgcolor: "#eff6ff",
                                color: "#2563eb",
                                "&:hover": { bgcolor: "#dbeafe" },
                              }}
                            >
                              <VisibilityOutlined fontSize="small" />
                            </IconButton>
                          </Tooltip>

                          <Tooltip title="Edit Inspection">
                            <IconButton
                              size="small"
                              onClick={() => handleEdit(inspection)}
                              sx={{
                                bgcolor: "#f1f5f9",
                                color: "#475569",
                                "&:hover": { bgcolor: "#e2e8f0" },
                              }}
                            >
                              <EditOutlined fontSize="small" />
                            </IconButton>
                          </Tooltip>

                          {inspection.inspectionStatus !== "APPROVED" && (
                            <Tooltip title="Approve Inspection">
                              <IconButton
                                size="small"
                                color="success"
                                onClick={() =>
                                  updateStatus(inspection, "APPROVED")
                                }
                                sx={{
                                  bgcolor: "#ecfdf5",
                                  "&:hover": { bgcolor: "#d1fae5" },
                                }}
                              >
                                <CheckCircle fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}

                          {inspection.inspectionStatus !== "REJECTED" && (
                            <Tooltip title="Reject Inspection">
                              <IconButton
                                size="small"
                                color="error"
                                onClick={() =>
                                  updateStatus(inspection, "REJECTED")
                                }
                                sx={{
                                  bgcolor: "#fef2f2",
                                  "&:hover": { bgcolor: "#fee2e2" },
                                }}
                              >
                                <CancelOutlined fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}

                          <Tooltip title="Delete Inspection">
                            <IconButton
                              size="small"
                              color="error"
                              onClick={() => {
                                setSelectedInspection(inspection);
                                setDeleteOpen(true);
                              }}
                              sx={{
                                bgcolor: "#fff1f2",
                                "&:hover": { bgcolor: "#ffe4e6" },
                              }}
                            >
                              <Delete fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))}

                  {paginatedInspections.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={8}>
                        <Box sx={{ py: 6, textAlign: "center" }}>
                          <Inventory2Outlined
                            sx={{
                              fontSize: 48,
                              color: "#94a3b8",
                              mb: 1,
                            }}
                          />

                          <Typography sx={{ fontWeight: 700 }}>
                            No inspection records found
                          </Typography>

                          <Typography sx={{ color: "text.secondary", mt: 0.5 }}
                            variant="body2"
                          >
                            Try changing your search or create a new inspection.
                          </Typography>
                        </Box>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>

            <TablePagination
              component="div"
              count={filteredInspections.length}
              page={currentPage}
              onPageChange={(_, newPage) => setPage(newPage)}
              rowsPerPage={rowsPerPage}
              onRowsPerPageChange={(e) => {
                setRowsPerPage(Number(e.target.value));
                setPage(0);
              }}
              rowsPerPageOptions={[5, 10, 25, 50]}
            />
          </>
        )}
      </Paper>

      {/* Dialog: create or edit an inspection */}

      <Dialog
        open={formOpen}
        onClose={closeForm}
        fullWidth
        maxWidth="md"
        slotProps={{ paper: { sx: { borderRadius: "12px" } } }}
      >
        <DialogTitle component="div">
          <Stack
            direction="row" sx={{ justifyContent: "space-between", alignItems: "center" }}
          >
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>
                {selectedInspection
                  ? "Update Cargo Inspection"
                  : "Create Cargo Inspection"}
              </Typography>

              <Typography variant="body2" sx={{ color: "text.secondary", mt: 0.5 }}>
                Enter cargo quality and verification information.
              </Typography>
            </Box>

            <IconButton onClick={closeForm}>
              <Close />
            </IconButton>
          </Stack>
        </DialogTitle>

        <Divider />

        <DialogContent sx={{ pt: 3 }}>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <Grid container spacing={2.5}>
            {!selectedInspection && (
              <Grid size={{ xs: 12 }}>
                <TextField
                  select
                  fullWidth
                  label="Cargo Receiving Record *"
                  value={form.cargoReceivingId}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      cargoReceivingId: e.target.value,
                    })
                  }
                >
                  {receivings.map((cargo) => (
                    <MenuItem key={cargo.id} value={cargo.id}>
                      {cargo.receivingReferenceNumber} —{" "}
                      {cargo.cargoBookingReference} —{" "}
                      {cargo.shipperName}
                    </MenuItem>
                  ))}
                </TextField>

                {receivings.length === 0 && (
                  <Typography variant="caption" sx={{ color: "error", mt: 1 }}>
                    No cargo receiving records available. Add a receiving record first.
                  </Typography>
                )}
              </Grid>
            )}

            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                label="Inspector Name *"
                value={form.inspectorName}
                onChange={(e) =>
                  setForm({
                    ...form,
                    inspectorName: e.target.value,
                  })
                }
              />
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                select
                fullWidth
                label="Package Condition *"
                value={form.packageCondition}
                onChange={(e) =>
                  setForm({
                    ...form,
                    packageCondition: e.target.value,
                  })
                }
              >
                {CONDITION_OPTIONS.map((condition) => (
                  <MenuItem key={condition} value={condition}>
                    {formatStatus(condition)}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                type="number"
                label="Weight Verification (KG) *"
                value={form.weightVerification}
                onChange={(e) =>
                  setForm({
                    ...form,
                    weightVerification: e.target.value,
                  })
                }
                slotProps={{ htmlInput: { min: 0.01, step: 0.01 } }}
                helperText="Enter the physically verified cargo weight."
              />
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                select
                fullWidth
                label="Inspection Status"
                value={form.inspectionStatus}
                onChange={(e) =>
                  setForm({
                    ...form,
                    inspectionStatus: e.target.value as InspectionStatus,
                  })
                }
              >
                {STATUS_OPTIONS.map((status) => (
                  <MenuItem key={status} value={status}>
                    {formatStatus(status)}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                multiline
                minRows={3}
                label="Damage Details"
                placeholder="Describe any visible damage, leakage, broken packaging or missing items..."
                value={form.damageDetails}
                onChange={(e) =>
                  setForm({
                    ...form,
                    damageDetails: e.target.value,
                  })
                }
              />
            </Grid>

            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                multiline
                minRows={3}
                label="Inspection Remarks"
                placeholder="Additional inspection observations and recommendations..."
                value={form.inspectionRemarks}
                onChange={(e) =>
                  setForm({
                    ...form,
                    inspectionRemarks: e.target.value,
                  })
                }
              />
            </Grid>
          </Grid>
        </DialogContent>

        <Divider />

        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button
            variant="outlined"
            onClick={closeForm}
            disabled={saving}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            onClick={handleSave}
            disabled={saving || (!selectedInspection && receivings.length === 0)}
            startIcon={
              saving ? <CircularProgress size={16} /> : <Assignment />
            }
          >
            {saving
              ? "Saving..."
              : selectedInspection
                ? "Update Inspection"
                : "Create Inspection"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog: view inspection details */}

      <Dialog
        open={viewOpen}
        onClose={() => setViewOpen(false)}
        fullWidth
        maxWidth="md"
        slotProps={{ paper: { sx: { borderRadius: "12px" } } }}
      >
        <DialogTitle component="div">
          <Stack
            direction="row" sx={{ justifyContent: "space-between", alignItems: "center" }}
          >
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>
                Inspection Details
              </Typography>

              <Typography variant="body2" sx={{ color: "text.secondary", mt: 0.5 }}>
                Complete inspection and cargo receiving information.
              </Typography>
            </Box>

            <IconButton onClick={() => setViewOpen(false)}>
              <Close />
            </IconButton>
          </Stack>
        </DialogTitle>

        <Divider />

        <DialogContent sx={{ py: 3 }}>
          {selectedInspection && (
            <Stack spacing={3}>
              <Paper
                variant="outlined"
                sx={{
                  p: 2.5,
                  borderRadius: "10px",
                  bgcolor: "#f8fafc",
                }}
              >
                <Stack
                  direction={{ xs: "column", sm: "row" }} sx={{ justifyContent: "space-between" }}
                  spacing={2}
                >
                  <Box>
                    <Typography variant="caption" sx={{ color: "text.secondary" }}>
                      Inspection Reference Number
                    </Typography>

                    <Typography sx={{ fontWeight: 800, mt: 0.5 }}>
                      {selectedInspection.inspectionReferenceNumber}
                    </Typography>
                  </Box>

                  <Chip
                    label={formatStatus(selectedInspection.inspectionStatus)}
                    color={getStatusColor(selectedInspection.inspectionStatus)}
                  />
                </Stack>
              </Paper>

              <Box>
                <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 2 }}>
                  Inspection Information
                </Typography>

                <Grid container spacing={2.5}>
                  <DetailItem
                    label="Cargo Reference"
                    value={getCargoRef(selectedInspection)}
                  />

                  <DetailItem
                    label="Inspector"
                    value={selectedInspection.inspectorName}
                  />

                  <DetailItem
                    label="Inspection Date"
                    value={formatDate(selectedInspection.inspectionDate)}
                  />

                  <DetailItem
                    label="Package Condition"
                    value={formatStatus(selectedInspection.packageCondition)}
                  />

                  <DetailItem
                    label="Verified Weight"
                    value={`${selectedInspection.weightVerification} KG`}
                  />

                  <DetailItem
                    label="Inspection Status"
                    value={formatStatus(selectedInspection.inspectionStatus)}
                  />

                  <DetailItem
                    label="Damage Details"
                    value={
                      selectedInspection.damageDetails ||
                      "No damage details provided"
                    }
                    fullWidth
                  />

                  <DetailItem
                    label="Inspection Remarks"
                    value={
                      selectedInspection.inspectionRemarks ||
                      "No remarks provided"
                    }
                    fullWidth
                  />
                </Grid>
              </Box>

              <Divider />

              <Box>
                <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 2 }}>
                  Cargo Receiving Information
                </Typography>

                <Grid container spacing={2.5}>
                  <DetailItem
                    label="Receiving Reference"
                    value={
                      selectedInspection.cargoReceiving?.receivingReferenceNumber
                    }
                  />

                  <DetailItem
                    label="Booking Reference"
                    value={
                      selectedInspection.cargoReceiving?.cargoBookingReference
                    }
                  />

                  <DetailItem
                    label="Shipper"
                    value={selectedInspection.cargoReceiving?.shipperName}
                  />

                  <DetailItem
                    label="Consignee"
                    value={selectedInspection.cargoReceiving?.consigneeName}
                  />

                  <DetailItem
                    label="Cargo Category"
                    value={selectedInspection.cargoReceiving?.cargoCategory}
                  />

                  <DetailItem
                    label="Total Packages"
                    value={selectedInspection.cargoReceiving?.totalPackages}
                  />

                  <DetailItem
                    label="Received Weight"
                    value={`${selectedInspection.cargoReceiving?.receivedWeightKG ?? "-"} KG`}
                  />

                  <DetailItem
                    label="Received By"
                    value={selectedInspection.cargoReceiving?.receivedBy}
                  />

                  <DetailItem
                    label="Cargo Description"
                    value={selectedInspection.cargoReceiving?.cargoDescription}
                    fullWidth
                  />
                </Grid>
              </Box>
            </Stack>
          )}
        </DialogContent>

        <Divider />

        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setViewOpen(false)} variant="outlined">
            Close
          </Button>

          {selectedInspection && (
            <Button
              variant="contained"
              startIcon={<EditOutlined />}
              onClick={() => {
                setViewOpen(false);
                handleEdit(selectedInspection);
              }}
            >
              Edit Inspection
            </Button>
          )}
        </DialogActions>
      </Dialog>

      {/* Dialog: confirm deletion */}

      <Dialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        maxWidth="xs"
        fullWidth
        slotProps={{ paper: { sx: { borderRadius: "12px" } } }}
      >
        <DialogTitle component="div" sx={{ fontWeight: 800 }}>
          Delete Inspection
        </DialogTitle>

        <DialogContent>
          <Typography sx={{ color: "text.secondary" }}>
            Are you sure you want to delete this inspection record? This action cannot be undone.
          </Typography>

          {selectedInspection && (
            <Typography sx={{ mt: 2, fontWeight: 700 }}>
              {selectedInspection.inspectionReferenceNumber}
            </Typography>
          )}
        </DialogContent>

        <DialogActions sx={{ p: 2.5 }}>
          <Button
            onClick={() => setDeleteOpen(false)}
            variant="outlined"
            disabled={saving}
          >
            Cancel
          </Button>

          <Button
            color="error"
            variant="contained"
            onClick={handleDelete}
            disabled={saving}
          >
            {saving ? "Deleting..." : "Delete Inspection"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

// ---------- Card showing a single statistic ----------

function StatCard({
  title,
  value,
  icon,
  color,
  bg,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  color: string;
  bg: string;
}) {
  return (
    <Card
      elevation={0}
      sx={{
        height: "100%",
        border: "1px solid #e5eaf2",
        borderRadius: "12px",
        transition: "all 0.2s ease",
        "&:hover": {
          transform: "translateY(-3px)",
          boxShadow: "0 8px 24px rgba(15,23,42,0.06)",
        },
      }}
    >
      <CardContent sx={{ p: 2.5, "&:last-child": { pb: 2.5 } }}>
        <Stack
          direction="row" sx={{ alignItems: "center", justifyContent: "space-between" }}
        >
          <Box>
            <Typography variant="body2" sx={{ color: "text.secondary", fontWeight: 600 }}>
              {title}
            </Typography>

            <Typography variant="h4" sx={{ fontWeight: 850, mt: 1, color: "#0f172a" }}>
              {value}
            </Typography>
          </Box>

          <Avatar
            variant="rounded"
            sx={{
              width: 52,
              height: 52,
              bgcolor: bg,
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
}

// ---------- Label and value pair used in the details dialog ----------

function DetailItem({
  label,
  value,
  fullWidth = false,
}: {
  label: string;
  value?: string | number | null;
  fullWidth?: boolean;
}) {
  return (
    <Grid size={{ xs: 12, md: fullWidth ? 12 : 6 }}>
      <Box>
        <Typography
          variant="caption" sx={{ color: "text.secondary", fontWeight: 650 }}
        >
          {label}
        </Typography>

        <Typography
          variant="body2"
          sx={{ fontWeight: 600, mt: 0.75, overflowWrap: "anywhere", lineHeight: 1.7 }}
        >
          {value ?? "-"}
        </Typography>
      </Box>
    </Grid>
  );
}