// React hooks for state and side effects, plus the type for form submit events
import { useEffect, useState, type FormEvent } from "react";

// Material UI components used to build the page layout, table, menu, and dialogs
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  Menu,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";

// Material UI icons used in buttons, summary cards, and the action menu
import {
  Add,
  Refresh,
  Inventory2,
  Visibility,
  Edit,
  MoreVert,
} from "@mui/icons-material";

// Pre-configured API client used for all backend requests
import api from "../services/api";

// Defines the structure of cargo receiving records returned by the backend.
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
  warehouseId: string;
  // Related warehouse details (may be missing)
  warehouse?: {
    warehouseName: string;
  };
  conditionOfCargo: string;
  remarks?: string;
}

// Defines the warehouse information used in the selection dropdown.
interface Warehouse {
  id: string;
  warehouseName: string;
  warehouseStatus: string;
}

// Defines the cargo receiving form fields.
// Numeric fields are kept as strings because input values are strings.
interface CargoReceivingForm {
  cargoBookingReference: string;
  shipperName: string;
  consigneeName: string;
  cargoDescription: string;
  cargoCategory: string;
  totalPackages: string;
  receivedWeightKG: string;
  receivingDate: string;
  receivingTime: string;
  receivedBy: string;
  warehouseId: string;
  conditionOfCargo: string;
  remarks: string;
}

// Formats a date as YYYY-MM-DD in local time (toISOString() would give the UTC date).
const toDateInput = (date: Date) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");

// Provides default values for a new cargo receiving form.
const initialForm: CargoReceivingForm = {
  cargoBookingReference: "",
  shipperName: "",
  consigneeName: "",
  cargoDescription: "",
  cargoCategory: "",
  totalPackages: "",
  receivedWeightKG: "",
  receivingDate: toDateInput(new Date()),
  // Current local time in HH:MM format
  receivingTime: new Date().toTimeString().slice(0, 5),
  receivedBy: "",
  warehouseId: "",
  conditionOfCargo: "GOOD",
  remarks: "",
};

// Cargo Receiving Management page component.
const CargoReceiving = () => {
  // Stores cargo receiving records fetched from the backend.
  const [records, setRecords] = useState<CargoReceiving[]>([]);

  // Stores active warehouses for the warehouse dropdown.
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);

  // Stores the current form values.
  const [form, setForm] = useState<CargoReceivingForm>(initialForm);

  // Controls the create and edit form dialog.
  const [dialogOpen, setDialogOpen] = useState(false);

  // Stores the selected record for viewing details.
  const [viewRecord, setViewRecord] = useState<CargoReceiving | null>(null);

  // Stores the selected record while editing.
  const [editRecord, setEditRecord] = useState<CargoReceiving | null>(null);

  // Controls loading and saving states.
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Stores API error and success messages.
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Stores the search input value.
  const [search, setSearch] = useState("");

  // Controls the three-dot action menu.
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const [menuRecord, setMenuRecord] = useState<CargoReceiving | null>(null);

  // Loads cargo receiving records and active warehouses from the backend.
  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      // Run both requests in parallel
      const [cargoResponse, warehouseResponse] = await Promise.all([
        api.get("/cargo-receiving"),
        api.get("/warehouses"),
      ]);

      setRecords(cargoResponse.data.data ?? []);

      // Keep only active warehouses
      setWarehouses(
        (warehouseResponse.data.data ?? []).filter(
          (warehouse: Warehouse) => warehouse.warehouseStatus === "ACTIVE"
        )
      );
    } catch (err: any) {
      console.error("Cargo receiving data loading error:", err);

      // Prefer the server's error message when available
      setError(
        err?.response?.data?.message ??
          "Unable to load cargo receiving data. Please check the backend."
      );
    } finally {
      setLoading(false);
    }
  };

  // Fetches data when the page is first loaded.
  useEffect(() => {
    void loadData();
  }, []);

  // Updates a single form field.
  const handleChange = (field: keyof CargoReceivingForm, value: string) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  // Opens the form for registering new incoming cargo.
  const openCreateForm = () => {
    setEditRecord(null);
    // Reset the form with a fresh date and time
    setForm({
      ...initialForm,
      receivingDate: toDateInput(new Date()),
      receivingTime: new Date().toTimeString().slice(0, 5),
    });
    setDialogOpen(true);
    setError("");
    setSuccess("");
  };

  // Opens the form with the selected record's existing information.
  const openEditForm = (record: CargoReceiving) => {
    setEditRecord(record);

    // Convert numbers and dates into the string formats the inputs expect
    setForm({
      cargoBookingReference: record.cargoBookingReference,
      shipperName: record.shipperName,
      consigneeName: record.consigneeName,
      cargoDescription: record.cargoDescription,
      cargoCategory: record.cargoCategory,
      totalPackages: String(record.totalPackages),
      receivedWeightKG: String(record.receivedWeightKG),
      receivingDate: toDateInput(new Date(record.receivingDate)),
      receivingTime: new Date(record.receivingTime)
        .toTimeString()
        .slice(0, 5),
      receivedBy: record.receivedBy,
      warehouseId: record.warehouseId,
      conditionOfCargo: record.conditionOfCargo,
      remarks: record.remarks ?? "",
    });

    setDialogOpen(true);
    setError("");
    setSuccess("");
  };

  // Opens the action menu for the selected cargo receiving record.
  const handleMenuOpen = (
    event: React.MouseEvent<HTMLElement>,
    record: CargoReceiving
  ) => {
    setMenuAnchor(event.currentTarget);
    setMenuRecord(record);
  };

  // Closes the action menu.
  const handleMenuClose = () => {
    setMenuAnchor(null);
  };

  // Opens the selected record in the details dialog.
  const handleViewRecord = () => {
    if (menuRecord) {
      setViewRecord(menuRecord);
    }

    handleMenuClose();
  };

  // Opens the selected record in the edit form.
  const handleEditRecord = () => {
    if (menuRecord) {
      openEditForm(menuRecord);
    }

    handleMenuClose();
  };

  // Submits the form to create a new record or update an existing one.
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    // Stop the browser from reloading the page on submit
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      // Converts form values into the format expected by the backend API.
      const payload = {
        cargoBookingReference: form.cargoBookingReference.trim(),
        shipperName: form.shipperName.trim(),
        consigneeName: form.consigneeName.trim(),
        cargoDescription: form.cargoDescription.trim(),
        cargoCategory: form.cargoCategory.trim(),
        totalPackages: Number(form.totalPackages),
        receivedWeightKG: Number(form.receivedWeightKG),
        // Local midnight of the selected date, sent as an ISO (UTC) string
        receivingDate: new Date(
          `${form.receivingDate}T00:00:00`
        ).toISOString(),
        // Selected date and time combined, sent as an ISO (UTC) string
        receivingTime: new Date(
          `${form.receivingDate}T${form.receivingTime}:00`
        ).toISOString(),
        receivedBy: form.receivedBy.trim(),
        warehouseId: form.warehouseId,
        conditionOfCargo: form.conditionOfCargo,
        remarks: form.remarks.trim(),
      };

      // Sends a PUT request when editing an existing record.
      if (editRecord) {
        await api.put(`/cargo-receiving/${editRecord.id}`, payload);

        setSuccess("Cargo receiving record updated successfully.");
      } else {
        // Sends a POST request to register new incoming cargo.
        await api.post("/cargo-receiving", payload);

        setSuccess("Incoming cargo registered successfully.");
      }

      setDialogOpen(false);

      // Refreshes the records table after a successful save.
      await loadData();
    } catch (err: any) {
      console.error("Cargo receiving save error:", err);

      setError(
        err?.response?.data?.message ??
          "Failed to save cargo receiving record. Please verify the form."
      );
    } finally {
      setSaving(false);
    }
  };

  // Filters cargo records by receiving reference, booking reference,
  // shipper name, consignee name and cargo description.
  const filteredRecords = records.filter((record) =>
    [
      record.receivingReferenceNumber,
      record.cargoBookingReference,
      record.shipperName,
      record.consigneeName,
      record.cargoDescription,
    ]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase().trim())
  );

  // Shared border style for the summary cards and table container
  const cardStyle = {
    border: "1px solid #e5eaf2",
    borderRadius: "12px",
  };

  return (
    <Box sx={{ p: { xs: 1, sm: 2 } }}>
      {/* Page heading and primary actions. */}
      <Stack
        sx={{
          mb: 3,
          display: "flex",
          flexDirection: { xs: "column", sm: "row" },
          justifyContent: "space-between",
          alignItems: { xs: "flex-start", sm: "center" },
          gap: 2,
        }}
      >
        <Box>
          <Typography color="text.secondary">
            Register incoming cargo and maintain receiving records.
          </Typography>
        </Box>

        <Stack
          sx={{
            display: "flex",
            flexDirection: "row",
            gap: 1,
          }}
        >
          {/* Reload records and warehouses */}
          <Button
            variant="outlined"
            startIcon={<Refresh />}
            onClick={() => void loadData()}
          >
            Refresh
          </Button>

          {/* Open the form for new cargo */}
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={openCreateForm}
            sx={{
              bgcolor: "#2858c7",
              "&:hover": { bgcolor: "#1946a2" },
            }}
          >
            Receive Cargo
          </Button>
        </Stack>
      </Stack>

      {/* Summary cards displaying receiving records, packages and weight. */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {/* Card 1: total number of records */}
        <Grid size={{ xs: 12, sm: 4 }}>
          <Paper elevation={0} sx={{ ...cardStyle, p: 2.5, height: "100%" }}>
            <Stack
              sx={{
                display: "flex",
                flexDirection: "row",
                alignItems: "center",
                gap: 2,
              }}
            >
              <Inventory2 sx={{ color: "#2858c7", fontSize: 36 }} />

              <Box>
                <Typography color="text.secondary" variant="body2">
                  Total Receiving Records
                </Typography>

                <Typography
                  variant="h4"
                  sx={{ fontWeight: 700, color: "#172b4d" }}
                >
                  {records.length}
                </Typography>
              </Box>
            </Stack>
          </Paper>
        </Grid>

        {/* Card 2: sum of packages across all records */}
        <Grid size={{ xs: 12, sm: 4 }}>
          <Paper elevation={0} sx={{ ...cardStyle, p: 2.5, height: "100%" }}>
            <Typography color="text.secondary" variant="body2">
              Total Packages Received
            </Typography>

            <Typography
              variant="h4"
              sx={{ mt: 1, fontWeight: 700, color: "#16803d" }}
            >
              {records.reduce(
                (total, record) => total + Number(record.totalPackages),
                0
              )}
            </Typography>
          </Paper>
        </Grid>

        {/* Card 3: sum of received weight across all records */}
        <Grid size={{ xs: 12, sm: 4 }}>
          <Paper elevation={0} sx={{ ...cardStyle, p: 2.5, height: "100%" }}>
            <Typography color="text.secondary" variant="body2">
              Total Received Weight
            </Typography>

            <Typography
              variant="h4"
              sx={{ mt: 1, fontWeight: 700, color: "#7c3aed" }}
            >
              {records
                .reduce(
                  (total, record) => total + Number(record.receivedWeightKG),
                  0
                )
                .toLocaleString()}{" "}
              KG
            </Typography>
          </Paper>
        </Grid>
      </Grid>

      {/* Displays error and success messages from API operations. */}
      {error && !dialogOpen && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 2 }}>
          {success}
        </Alert>
      )}

      {/* Search input and cargo receiving records table. */}
      <Paper elevation={0} sx={{ ...cardStyle, p: 2 }}>
        <TextField
          fullWidth
          placeholder="Search receiving reference, booking reference, shipper or consignee..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          sx={{ mb: 2 }}
        />

        {loading ? (
          // Displays a loading indicator while records are being fetched.
          <Box
            sx={{
              display: "flex",
              justifyContent: "center",
              py: 6,
            }}
          >
            <CircularProgress />
          </Box>
        ) : (
          <TableContainer
            sx={{ border: "1px solid #e5eaf2", borderRadius: "8px" }}
          >
            <Table sx={{ "& .MuiTableCell-root": { whiteSpace: "nowrap" } }}>
              {/* Table headings. */}
              <TableHead>
                <TableRow sx={{ bgcolor: "#f4f7fb" }}>
                  <TableCell sx={{ fontWeight: 700 }}>
                    Receiving Reference
                  </TableCell>

                  <TableCell sx={{ fontWeight: 700 }}>
                    Booking Reference
                  </TableCell>

                  <TableCell sx={{ fontWeight: 700 }}>Shipper</TableCell>

                  <TableCell sx={{ fontWeight: 700 }}>Consignee</TableCell>

                  <TableCell sx={{ fontWeight: 700 }}>Packages</TableCell>

                  <TableCell sx={{ fontWeight: 700 }}>Weight (KG)</TableCell>

                  <TableCell sx={{ fontWeight: 700 }}>Condition</TableCell>

                  <TableCell sx={{ fontWeight: 700 }}>Date</TableCell>

                  <TableCell sx={{ fontWeight: 700 }} align="center">
                    Actions
                  </TableCell>
                </TableRow>
              </TableHead>

              {/* Table body displaying cargo receiving records. */}
              <TableBody>
                {/* Show an empty message when nothing matches */}
                {filteredRecords.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} align="center">
                      <Typography color="text.secondary" sx={{ py: 4 }}>
                        No cargo receiving records found.
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredRecords.map((record) => (
                    <TableRow key={record.id} hover>
                      {/* Receiving reference remains on a single line. */}
                      <TableCell>
                        <Typography
                          sx={{
                            fontWeight: 600,
                            color: "#2858c7",
                          }}
                        >
                          {record.receivingReferenceNumber}
                        </Typography>
                      </TableCell>

                      <TableCell>{record.cargoBookingReference}</TableCell>

                      <TableCell>{record.shipperName}</TableCell>

                      <TableCell>{record.consigneeName}</TableCell>

                      <TableCell>{record.totalPackages}</TableCell>

                      <TableCell>
                        {Number(record.receivedWeightKG).toLocaleString()}
                      </TableCell>

                      {/* Displays cargo condition using a status badge. */}
                      <TableCell>
                        <Chip
                          label={record.conditionOfCargo.replaceAll("_", " ")}
                          color={
                            record.conditionOfCargo.toLowerCase() === "good"
                              ? "success"
                              : "warning"
                          }
                          size="small"
                        />
                      </TableCell>

                      <TableCell>
                        {new Date(record.receivingDate).toLocaleDateString()}
                      </TableCell>

                      {/* View and Edit actions are available in the three-dot menu. */}
                      <TableCell align="center">
                        <IconButton
                          size="small"
                          onClick={(event) => handleMenuOpen(event, record)}
                          aria-label="Cargo record actions"
                        >
                          <MoreVert />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      {/* Three-dot menu containing View and Edit actions. */}
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={handleMenuClose}
      >
        <MenuItem onClick={handleViewRecord}>
          <Visibility sx={{ mr: 1.5, fontSize: 20 }} />
          View Details
        </MenuItem>

        <MenuItem onClick={handleEditRecord}>
          <Edit sx={{ mr: 1.5, fontSize: 20 }} />
          Edit Record
        </MenuItem>
      </Menu>

      {/* Create and edit cargo receiving form dialog. */}
      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        fullWidth
        maxWidth="md"
      >
        {/* The Box renders as a form so the submit button triggers handleSubmit */}
        <Box
          component="form"
          onSubmit={handleSubmit}
          sx={{ display: "flex", flexDirection: "column", minHeight: 0 }}
        >
          <DialogTitle sx={{ fontWeight: 700, color: "#172b4d" }}>
            {editRecord ? "Edit Cargo Receiving" : "Register Incoming Cargo"}
          </DialogTitle>

          <DialogContent dividers>
            {/* Receiving reference is generated automatically by the backend. */}
            <Alert severity="info" sx={{ mb: 2 }}>
              Receiving Reference Number will be generated automatically by the
              backend.
            </Alert>

            {/* Form fields: two columns on larger screens, one on mobile */}
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  required
                  label="Cargo Booking Reference"
                  value={form.cargoBookingReference}
                  onChange={(event) =>
                    handleChange("cargoBookingReference", event.target.value)
                  }
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  required
                  label="Shipper Name"
                  value={form.shipperName}
                  onChange={(event) =>
                    handleChange("shipperName", event.target.value)
                  }
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  required
                  label="Consignee Name"
                  value={form.consigneeName}
                  onChange={(event) =>
                    handleChange("consigneeName", event.target.value)
                  }
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  required
                  label="Cargo Description"
                  value={form.cargoDescription}
                  onChange={(event) =>
                    handleChange("cargoDescription", event.target.value)
                  }
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  required
                  label="Cargo Category"
                  value={form.cargoCategory}
                  onChange={(event) =>
                    handleChange("cargoCategory", event.target.value)
                  }
                />
              </Grid>

              {/* Whole number, at least 1 */}
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  required
                  type="number"
                  label="Total Packages"
                  value={form.totalPackages}
                  onChange={(event) =>
                    handleChange("totalPackages", event.target.value)
                  }
                  slotProps={{
                    htmlInput: {
                      min: 1,
                      step: 1,
                    },
                  }}
                />
              </Grid>

              {/* Decimal weight, at least 0.01 KG */}
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  required
                  type="number"
                  label="Received Weight (KG)"
                  value={form.receivedWeightKG}
                  onChange={(event) =>
                    handleChange("receivedWeightKG", event.target.value)
                  }
                  slotProps={{
                    htmlInput: {
                      min: 0.01,
                      step: 0.01,
                    },
                  }}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  required
                  type="date"
                  label="Receiving Date"
                  value={form.receivingDate}
                  onChange={(event) =>
                    handleChange("receivingDate", event.target.value)
                  }
                  slotProps={{
                    // Keep the label above the field so it does not overlap
                    inputLabel: {
                      shrink: true,
                    },
                  }}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  required
                  type="time"
                  label="Receiving Time"
                  value={form.receivingTime}
                  onChange={(event) =>
                    handleChange("receivingTime", event.target.value)
                  }
                  slotProps={{
                    inputLabel: {
                      shrink: true,
                    },
                  }}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  required
                  label="Received By"
                  value={form.receivedBy}
                  onChange={(event) =>
                    handleChange("receivedBy", event.target.value)
                  }
                />
              </Grid>

              {/* Only active warehouses are listed */}
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  required
                  select
                  label="Warehouse Name"
                  value={form.warehouseId}
                  onChange={(event) =>
                    handleChange("warehouseId", event.target.value)
                  }
                >
                  {warehouses.map((warehouse) => (
                    <MenuItem key={warehouse.id} value={warehouse.id}>
                      {warehouse.warehouseName}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  required
                  select
                  label="Condition of Cargo"
                  value={form.conditionOfCargo}
                  onChange={(event) =>
                    handleChange("conditionOfCargo", event.target.value)
                  }
                >
                  <MenuItem value="GOOD">GOOD</MenuItem>
                  <MenuItem value="DAMAGED">DAMAGED</MenuItem>
                  <MenuItem value="PARTIALLY_DAMAGED">
                    PARTIALLY DAMAGED
                  </MenuItem>
                  <MenuItem value="MISSING_PACKAGES">
                    MISSING PACKAGES
                  </MenuItem>
                </TextField>
              </Grid>

              {/* Optional notes */}
              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  multiline
                  minRows={3}
                  label="Remarks"
                  value={form.remarks}
                  onChange={(event) =>
                    handleChange("remarks", event.target.value)
                  }
                />
              </Grid>
            </Grid>
          </DialogContent>

          {/* Form actions and submission status. */}
          <DialogActions sx={{ p: 2 }}>
            <Button
              onClick={() => setDialogOpen(false)}
              color="inherit"
              disabled={saving}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              variant="contained"
              disabled={saving}
              startIcon={
                saving ? <CircularProgress size={18} /> : undefined
              }
            >
              {/* Button text depends on the saving state and form mode */}
              {saving
                ? "Saving..."
                : editRecord
                  ? "Update Cargo"
                  : "Register Cargo"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      {/* Displays complete details for the selected receiving record. */}
      <Dialog
        open={Boolean(viewRecord)}
        onClose={() => setViewRecord(null)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle sx={{ fontWeight: 700 }}>
          Cargo Receiving Details
        </DialogTitle>

        <DialogContent dividers>
          {viewRecord && (
            <Stack
              sx={{
                display: "flex",
                flexDirection: "column",
                gap: 2,
              }}
            >
              {/* Build label-value pairs and render each as one row */}
              {[
                ["Receiving Reference", viewRecord.receivingReferenceNumber],
                ["Booking Reference", viewRecord.cargoBookingReference],
                ["Shipper Name", viewRecord.shipperName],
                ["Consignee Name", viewRecord.consigneeName],
                ["Cargo Description", viewRecord.cargoDescription],
                ["Cargo Category", viewRecord.cargoCategory],
                ["Total Packages", String(viewRecord.totalPackages)],
                ["Received Weight (KG)", String(viewRecord.receivedWeightKG)],
                [
                  "Receiving Date",
                  new Date(viewRecord.receivingDate).toLocaleDateString(),
                ],
                [
                  "Receiving Time",
                  new Date(viewRecord.receivingTime).toLocaleTimeString(),
                ],
                ["Received By", viewRecord.receivedBy],
                [
                  "Warehouse Name",
                  viewRecord.warehouse?.warehouseName ?? "Warehouse",
                ],
                ["Condition of Cargo", viewRecord.conditionOfCargo.replaceAll("_", " ")],
                ["Remarks", viewRecord.remarks ?? "—"],
              ].map(([label, value]) => (
                <Box
                  key={label}
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 2,
                    borderBottom: "1px solid #edf0f5",
                    pb: 1,
                  }}
                >
                  <Typography color="text.secondary">{label}</Typography>

                  <Typography sx={{ fontWeight: 600, textAlign: "right" }}>
                    {value}
                  </Typography>
                </Box>
              ))}
            </Stack>
          )}
        </DialogContent>

        <DialogActions>
          <Button onClick={() => setViewRecord(null)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default CargoReceiving;