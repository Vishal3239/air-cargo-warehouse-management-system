import { useEffect, useState } from "react";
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
  InputAdornment,
  Menu,
  MenuItem,
  Paper,
  Snackbar,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import {
  Add,
  MoreVert,
  Visibility,
  Edit,
  Delete,
  Refresh,
  Search,
  Close,
} from "@mui/icons-material";

import api from "../services/api";

// Defines the structure of warehouse data received from the backend API.
interface Warehouse {
  id: string;
  warehouseName: string;
  warehouseCode: string;
  airportName: string;
  warehouseLocation: string;
  warehouseType: string;
  totalStorageCapacity: number;
  availableStorageCapacity: number;
  warehouseManager: string;
  contactNumber: string;
  emailAddress: string;
  warehouseStatus: "ACTIVE" | "INACTIVE";
}

// Defines the warehouse form data used for creating and updating warehouses.
interface WarehouseForm {
  warehouseName: string;
  warehouseCode: string;
  airportName: string;
  warehouseLocation: string;
  warehouseType: string;
  totalStorageCapacity: number;
  availableStorageCapacity: number;
  warehouseManager: string;
  contactNumber: string;
  emailAddress: string;
  warehouseStatus: "ACTIVE" | "INACTIVE";
}

// Provides default values for the warehouse creation form.
const initialForm: WarehouseForm = {
  warehouseName: "",
  warehouseCode: "",
  airportName: "",
  warehouseLocation: "",
  warehouseType: "",
  totalStorageCapacity: 0,
  availableStorageCapacity: 0,
  warehouseManager: "",
  contactNumber: "",
  emailAddress: "",
  warehouseStatus: "ACTIVE",
};

// Reusable component for displaying individual warehouse details.
function WarehouseDetail({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <Box sx={{ mb: 2 }}>
      {/* Displays the label of the warehouse information field. */}
      <Typography
        variant="body2"
        color="text.secondary"
        sx={{ mb: 0.5 }}
      >
        {label}
      </Typography>

      {/* Displays the actual warehouse information value. */}
      <Typography
        variant="body1"
        sx={{ fontWeight: 600, color: "#1e293b" }}
      >
        {value}
      </Typography>
    </Box>
  );
}

export default function Warehouses() {
  // Stores the list of warehouses fetched from the backend.
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);

  // Tracks loading and saving states for API operations.
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Stores the search input used to filter warehouse records.
  const [search, setSearch] = useState("");

  // Controls the visibility of the create/edit form and details dialog.
  const [formOpen, setFormOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);

  // Stores the ID of the warehouse currently being edited.
  const [editingId, setEditingId] = useState<string | null>(null);

  // Stores the warehouse selected for viewing its details.
  const [selectedWarehouse, setSelectedWarehouse] =
    useState<Warehouse | null>(null);

  // Maintains the current values of the warehouse form.
  const [form, setForm] = useState<WarehouseForm>({
    ...initialForm,
  });

  // Controls the warehouse action menu and its selected record.
  const [menuAnchor, setMenuAnchor] = useState<null | HTMLElement>(null);
  const [menuWarehouse, setMenuWarehouse] = useState<Warehouse | null>(null);

  // Stores notification messages and their display status.
  const [notification, setNotification] = useState({
    open: false,
    message: "",
    severity: "success" as "success" | "error",
  });

  // Displays success or error notifications to the user.
  const notify = (
    message: string,
    severity: "success" | "error" = "success"
  ) => {
    setNotification({
      open: true,
      message,
      severity,
    });
  };

  // Fetches all warehouse records from the backend API.
  const loadWarehouses = async () => {
    setLoading(true);

    try {
      const response = await api.get("/warehouses");

      // Updates the warehouse list using the API response.
      setWarehouses(response.data.data ?? []);
    } catch (error) {
      console.error("Failed to load warehouses:", error);

      // Displays an error notification if the request fails.
      notify("Failed to load warehouse data.", "error");
    } finally {
      setLoading(false);
    }
  };

  // Loads warehouse data automatically when the component is mounted.
  useEffect(() => {
    void loadWarehouses();
  }, []);

  // Handles form input changes and converts capacity values to numbers.
  const handleChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]:
        name === "totalStorageCapacity" ||
        name === "availableStorageCapacity"
          ? value === ""
            ? 0
            : Number(value)
          : value,
    }));
  };

  // Opens a blank form for creating a new warehouse.
  const openCreateForm = () => {
    setEditingId(null);
    setForm({ ...initialForm });
    setFormOpen(true);
  };

  // Populates the form with existing warehouse data for editing.
  const openEditForm = (warehouse: Warehouse) => {
    setEditingId(warehouse.id);

    setForm({
      warehouseName: warehouse.warehouseName,
      warehouseCode: warehouse.warehouseCode,
      airportName: warehouse.airportName,
      warehouseLocation: warehouse.warehouseLocation,
      warehouseType: warehouse.warehouseType,
      totalStorageCapacity: warehouse.totalStorageCapacity,
      availableStorageCapacity: warehouse.availableStorageCapacity,
      warehouseManager: warehouse.warehouseManager,
      contactNumber: warehouse.contactNumber,
      emailAddress: warehouse.emailAddress,
      warehouseStatus: warehouse.warehouseStatus,
    });

    setFormOpen(true);
  };

  // Validates the form and creates or updates a warehouse through the API.
  const saveWarehouse = async () => {
    // Checks whether all required text fields contain valid values.
    if (
      !form.warehouseName.trim() ||
      !form.warehouseCode.trim() ||
      !form.airportName.trim() ||
      !form.warehouseLocation.trim() ||
      !form.warehouseType.trim() ||
      !form.warehouseManager.trim() ||
      !form.contactNumber.trim() ||
      !form.emailAddress.trim()
    ) {
      notify("Please fill all required fields.", "error");
      return;
    }

    // Validates storage capacity values before submitting the form.
    if (
      form.totalStorageCapacity <= 0 ||
      form.availableStorageCapacity < 0 ||
      Number(form.availableStorageCapacity) > Number(form.totalStorageCapacity)
    ) {
      notify("Please enter valid storage capacity.", "error");
      return;
    }

    setSaving(true);

    // Prepares a clean payload for the backend API request.
    const payload = {
      ...form,
      warehouseName: form.warehouseName.trim(),
      warehouseCode: form.warehouseCode.trim(),
      airportName: form.airportName.trim(),
      warehouseLocation: form.warehouseLocation.trim(),
      warehouseType: form.warehouseType.trim(),
      warehouseManager: form.warehouseManager.trim(),
      contactNumber: form.contactNumber.trim(),
      emailAddress: form.emailAddress.trim(),
      totalStorageCapacity: Number(form.totalStorageCapacity),
      availableStorageCapacity: Number(form.availableStorageCapacity),
    };

    try {
      // Sends an update request when editing an existing warehouse.
      if (editingId) {
        await api.put(`/warehouses/${editingId}`, payload);

        notify("Warehouse updated successfully.");
      } else {
        // Sends a create request when adding a new warehouse.
        await api.post("/warehouses", payload);

        notify("Warehouse created successfully.");
      }

      // Closes the form and refreshes the warehouse list.
      setFormOpen(false);

      await loadWarehouses();
    } catch (error: any) {
      console.error("Warehouse save error:", error);

      // Extracts field-level validation errors returned by the backend.
      const errors = error?.response?.data?.errors?.fieldErrors;

      if (errors) {
        const message = Object.entries(errors)
          .map(
            ([field, messages]) =>
              `${field}: ${(messages as string[]).join(", ")}`
          )
          .join(" | ");

        notify(message, "error");
      } else {
        // Displays the backend error message or a fallback message.
        notify(
          error?.response?.data?.message ??
            "Failed to save warehouse.",
          "error"
        );
      }
    } finally {
      setSaving(false);
    }
  };

  // Fetches a single warehouse record and opens its details dialog.
  const viewWarehouse = async (id: string) => {
    try {
      const response = await api.get(`/warehouses/${id}`);

      setSelectedWarehouse(response.data.data);

      setDetailsOpen(true);
    } catch (error) {
      console.error("Warehouse details error:", error);

      notify("Failed to load warehouse details.", "error");
    }
  };

  // Deletes a warehouse after receiving confirmation from the user.
  const deleteWarehouse = async (id: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this warehouse?"
    );

    if (!confirmed) return;

    try {
      await api.delete(`/warehouses/${id}`);

      notify("Warehouse deleted successfully.");

      // Refreshes the list after successful deletion.
      await loadWarehouses();
    } catch (error: any) {
      console.error("Warehouse delete error:", error);

      notify(
        error?.response?.data?.message ??
          "Failed to delete warehouse.",
        "error"
      );
    }
  };

  // Activates or deactivates a warehouse based on its current status.
  const toggleStatus = async (warehouse: Warehouse) => {
    const newStatus =
      warehouse.warehouseStatus === "ACTIVE"
        ? "INACTIVE"
        : "ACTIVE";

    try {
      // Updates the warehouse status through the dedicated API endpoint.
      await api.patch(`/warehouses/${warehouse.id}/status`, {
        warehouseStatus: newStatus,
      });

      notify(`Warehouse status changed to ${newStatus}.`);

      // Refreshes the warehouse list to reflect the updated status.
      await loadWarehouses();
    } catch (error: any) {
      console.error("Warehouse status error:", error);

      notify(
        error?.response?.data?.message ??
          "Failed to update warehouse status.",
        "error"
      );
    }
  };

  // Opens the action menu for the selected warehouse record.
  const openActionMenu = (
    event: React.MouseEvent<HTMLElement>,
    warehouse: Warehouse
  ) => {
    setMenuAnchor(event.currentTarget);
    setMenuWarehouse(warehouse);
  };

  // Closes the warehouse action menu.
  const closeActionMenu = () => {
    setMenuAnchor(null);
  };

  // Filters warehouse records using name, code, airport, location, and manager.
  const filteredWarehouses = warehouses.filter((warehouse) => {
    const term = search.toLowerCase().trim();

    return [
      warehouse.warehouseName,
      warehouse.warehouseCode,
      warehouse.airportName,
      warehouse.warehouseLocation,
      warehouse.warehouseManager,
    ].some((value) => (value ?? "").toLowerCase().includes(term));
  });

  // Calculates the total storage capacity across all warehouses.
  const totalCapacity = warehouses.reduce(
    (total, warehouse) =>
      total + Number(warehouse.totalStorageCapacity),
    0
  );

  // Calculates the combined available storage capacity.
  const availableCapacity = warehouses.reduce(
    (total, warehouse) =>
      total + Number(warehouse.availableStorageCapacity),
    0
  );

  // Counts warehouses that are currently active.
  const activeWarehouses = warehouses.filter(
    (warehouse) => warehouse.warehouseStatus === "ACTIVE"
  ).length;

  // Counts warehouses that are currently inactive.
  const inactiveWarehouses = warehouses.filter(
    (warehouse) => warehouse.warehouseStatus === "INACTIVE"
  ).length;

  return (
    <Box sx={{ p: { xs: 1, sm: 2 } }}>
      {/* Primary warehouse actions (page title is shown in the top bar). */}
      <Stack
        direction="row"
        spacing={1}
        sx={{ mb: 2, justifyContent: "flex-end" }}
      >
        <Button
          variant="outlined"
          startIcon={<Refresh />}
          onClick={() => void loadWarehouses()}
        >
          Refresh
        </Button>

        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={openCreateForm}
          sx={{
            bgcolor: "#2858c7",
            "&:hover": { bgcolor: "#1946a2" },
          }}
        >
          Add Warehouse
        </Button>
      </Stack>

      {/* Displays warehouse count and storage capacity summary cards. */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {[
          {
            title: "Total Warehouses",
            value: warehouses.length,
            color: "#172b4d",
          },
          {
            title: "Active Warehouses",
            value: activeWarehouses,
            color: "#16803d",
          },
          {
            title: "Inactive Warehouses",
            value: inactiveWarehouses,
            color: "#64748b",
          },
          {
            title: "Available Capacity",
            value: `${availableCapacity.toLocaleString()} kg`,
            subtitle: `Total: ${totalCapacity.toLocaleString()} kg`,
            color: "#2858c7",
          },
        ].map((card) => (
          <Grid
            key={card.title}
            size={{ xs: 12, sm: 6, md: 3 }}
          >
            <Paper
              elevation={0}
              sx={{
                p: 2.5,
                borderRadius: "12px",
                border: "1px solid #e5eaf2",
                height: "100%",
              }}
            >
              <Typography color="text.secondary" variant="body2">
                {card.title}
              </Typography>

              <Typography
                variant="h4"
                sx={{
                  mt: 1,
                  fontWeight: 700,
                  color: card.color,
                }}
              >
                {card.value}
              </Typography>

              {/* Displays additional capacity information when available. */}
              {"subtitle" in card && (
                <Typography variant="caption" color="text.secondary">
                  {card.subtitle}
                </Typography>
              )}
            </Paper>
          </Grid>
        ))}
      </Grid>

      {/* Search panel for filtering warehouse records. */}
      <Paper
        elevation={0}
        sx={{
          p: 2,
          mb: 2,
          borderRadius: "12px",
          border: "1px solid #e5eaf2",
        }}
      >
        <TextField
          fullWidth
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search warehouse name, code, airport, location or manager..."
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <Search color="action" />
                </InputAdornment>
              ),
            },
          }}
        />
      </Paper>

      {/* Displays warehouse records in a responsive data table. */}
      <Paper
        elevation={0}
        sx={{
          borderRadius: "12px",
          border: "1px solid #e5eaf2",
          overflow: "hidden",
        }}
      >
        {/* Displays a loading indicator while fetching records. */}
        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", p: 6 }}>
            <CircularProgress />
          </Box>
        ) : filteredWarehouses.length === 0 ? (
          // Displays an empty state when no matching warehouse is found.
          <Box sx={{ textAlign: "center", p: 6 }}>
            <Typography variant="h6">
              No warehouses found
            </Typography>

            <Typography color="text.secondary">
              Add a warehouse or change the search.
            </Typography>
          </Box>
        ) : (
          // Enables horizontal scrolling for the table on smaller screens.
          <Box sx={{ overflowX: "auto" }}>
            <Box
              component="table"
              sx={{
                width: "100%",
                minWidth: 1100,
                borderCollapse: "collapse",
                "& th": {
                  p: 2,
                  textAlign: "left",
                  fontSize: 13,
                  fontWeight: 700,
                  color: "#334155",
                  backgroundColor: "#f1f5f9",
                  whiteSpace: "nowrap",
                },
                "& td": {
                  p: 2,
                  fontSize: 14,
                  color: "#334155",
                  borderBottom: "1px solid #e5eaf2",
                  verticalAlign: "middle",
                  whiteSpace: "nowrap",
                },
                "& tbody tr:hover": {
                  backgroundColor: "#f8fafc",
                },
              }}
            >
              {/* Defines the warehouse table column headings. */}
              <thead>
                <tr>
                  <th>Warehouse Name</th>
                  <th>Warehouse Code</th>
                  <th>Airport Name</th>
                  <th>Warehouse Location</th>
                  <th>Total Capacity</th>
                  <th>Available Capacity</th>
                  <th>Warehouse Manager</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              {/* Renders each warehouse as an individual table row. */}
              <tbody>
                {filteredWarehouses.map((warehouse) => (
                  <tr key={warehouse.id}>
                    <td>
                      <Typography sx={{ fontWeight: 600 }}>
                        {warehouse.warehouseName}
                      </Typography>
                    </td>

                    <td>{warehouse.warehouseCode}</td>

                    <td>{warehouse.airportName}</td>

                    <td>{warehouse.warehouseLocation}</td>

                    <td>
                      {Number(warehouse.totalStorageCapacity).toLocaleString()} kg
                    </td>

                    <td>
                      {Number(warehouse.availableStorageCapacity).toLocaleString()} kg
                    </td>

                    <td>{warehouse.warehouseManager}</td>

                    {/* Shows warehouse status using a colored badge. */}
                    <td>
                      <Chip
                        label={warehouse.warehouseStatus}
                        size="small"
                        color={
                          warehouse.warehouseStatus === "ACTIVE"
                            ? "success"
                            : "default"
                        }
                        sx={{ fontWeight: 600 }}
                      />
                    </td>

                    {/* Opens the action menu for the current warehouse. */}
                    <td>
                      <IconButton
                        color="primary"
                        onClick={(event) =>
                          openActionMenu(event, warehouse)
                        }
                        title="Warehouse Actions"
                      >
                        <MoreVert />
                      </IconButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Box>
          </Box>
        )}
      </Paper>

      {/* Provides view, edit, status, and delete actions for a warehouse. */}
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={closeActionMenu}
      >
        {/* Opens the warehouse details dialog. */}
        <MenuItem
          onClick={() => {
            if (menuWarehouse) {
              void viewWarehouse(menuWarehouse.id);
            }
            closeActionMenu();
          }}
        >
          <Visibility fontSize="small" sx={{ mr: 1 }} />
          View Details
        </MenuItem>

        {/* Opens the form with the selected warehouse data. */}
        <MenuItem
          onClick={() => {
            if (menuWarehouse) {
              openEditForm(menuWarehouse);
            }
            closeActionMenu();
          }}
        >
          <Edit fontSize="small" sx={{ mr: 1 }} />
          Edit Warehouse
        </MenuItem>

        {/* Toggles the selected warehouse between active and inactive. */}
        <MenuItem
          onClick={() => {
            if (menuWarehouse) {
              void toggleStatus(menuWarehouse);
            }
            closeActionMenu();
          }}
        >
          <Refresh fontSize="small" sx={{ mr: 1 }} />
          {menuWarehouse?.warehouseStatus === "ACTIVE"
            ? "Deactivate Warehouse"
            : "Activate Warehouse"}
        </MenuItem>

        {/* Deletes the selected warehouse after confirmation. */}
        <MenuItem
          sx={{ color: "error.main" }}
          onClick={() => {
            if (menuWarehouse) {
              void deleteWarehouse(menuWarehouse.id);
            }
            closeActionMenu();
          }}
        >
          <Delete fontSize="small" sx={{ mr: 1 }} />
          Delete Warehouse
        </MenuItem>
      </Menu>

      {/* Dialog used for creating a new warehouse or editing an existing one. */}
      <Dialog
        open={formOpen}
        onClose={() => !saving && setFormOpen(false)}
        fullWidth
        maxWidth="md"
      >
        <DialogTitle sx={{ fontWeight: 700 }}>
          {editingId ? "Edit Warehouse" : "Add Warehouse"}

          {/* Provides a close button for the warehouse form dialog. */}
          <IconButton
            onClick={() => setFormOpen(false)}
            disabled={saving}
            sx={{
              position: "absolute",
              right: 12,
              top: 12,
            }}
          >
            <Close />
          </IconButton>
        </DialogTitle>

        {/* Contains all warehouse fields required by the backend. */}
        <DialogContent dividers>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                required
                label="Warehouse Name"
                name="warehouseName"
                value={form.warehouseName}
                onChange={handleChange}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                required
                label="Warehouse Code"
                name="warehouseCode"
                value={form.warehouseCode}
                onChange={handleChange}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                required
                label="Airport Name"
                name="airportName"
                value={form.airportName}
                onChange={handleChange}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                required
                label="Warehouse Location"
                name="warehouseLocation"
                value={form.warehouseLocation}
                onChange={handleChange}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                required
                label="Warehouse Type"
                name="warehouseType"
                value={form.warehouseType}
                onChange={handleChange}
              />
            </Grid>

            {/* Accepts the total warehouse storage capacity in kilograms. */}
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                required
                type="number"
                onFocus={(event) => event.target.select()}
                label="Total Storage Capacity (kg)"
                name="totalStorageCapacity"
                value={form.totalStorageCapacity}
                onChange={handleChange}
                slotProps={{
                  htmlInput: {
                    min: 0,
                    step: "any",
                  },
                }}
              />
            </Grid>

            {/* Accepts the currently available storage capacity in kilograms. */}
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                required
                type="number"
                onFocus={(event) => event.target.select()}
                label="Available Storage Capacity (kg)"
                name="availableStorageCapacity"
                value={form.availableStorageCapacity}
                onChange={handleChange}
                slotProps={{
                  htmlInput: {
                    min: 0,
                    step: "any",
                  },
                }}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                required
                label="Warehouse Manager"
                name="warehouseManager"
                value={form.warehouseManager}
                onChange={handleChange}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                required
                label="Contact Number"
                name="contactNumber"
                value={form.contactNumber}
                onChange={handleChange}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                required
                type="email"
                label="Email Address"
                name="emailAddress"
                value={form.emailAddress}
                onChange={handleChange}
              />
            </Grid>

            {/* Allows the warehouse status to be selected during form submission. */}
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                select
                fullWidth
                label="Warehouse Status"
                name="warehouseStatus"
                value={form.warehouseStatus}
                onChange={handleChange}
              >
                <MenuItem value="ACTIVE">Active</MenuItem>
                <MenuItem value="INACTIVE">Inactive</MenuItem>
              </TextField>
            </Grid>
          </Grid>
        </DialogContent>

        {/* Provides cancel and save/update actions for the warehouse form. */}
        <DialogActions sx={{ p: 2 }}>
          <Button
            variant="outlined"
            onClick={() => setFormOpen(false)}
            disabled={saving}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            onClick={() => void saveWarehouse()}
            disabled={saving}
          >
            {/* Displays a loading indicator while saving the warehouse. */}
            {saving ? (
              <CircularProgress size={22} color="inherit" />
            ) : editingId ? (
              "Update Warehouse"
            ) : (
              "Save Warehouse"
            )}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog used to display complete details of the selected warehouse. */}
      <Dialog
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle sx={{ fontWeight: 700 }}>
          Warehouse Details

          {/* Closes the warehouse details dialog. */}
          <IconButton
            onClick={() => setDetailsOpen(false)}
            sx={{
              position: "absolute",
              right: 12,
              top: 12,
            }}
          >
            <Close />
          </IconButton>
        </DialogTitle>

        {/* Displays the selected warehouse information in a grid layout. */}
        <DialogContent dividers>
          {selectedWarehouse && (
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <WarehouseDetail
                  label="Warehouse Name"
                  value={selectedWarehouse.warehouseName}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <WarehouseDetail
                  label="Warehouse Code"
                  value={selectedWarehouse.warehouseCode}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <WarehouseDetail
                  label="Airport Name"
                  value={selectedWarehouse.airportName}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <WarehouseDetail
                  label="Warehouse Location"
                  value={selectedWarehouse.warehouseLocation}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <WarehouseDetail
                  label="Warehouse Type"
                  value={selectedWarehouse.warehouseType}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <WarehouseDetail
                  label="Total Storage Capacity"
                  value={`${selectedWarehouse.totalStorageCapacity} kg`}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <WarehouseDetail
                  label="Available Storage Capacity"
                  value={`${selectedWarehouse.availableStorageCapacity} kg`}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <WarehouseDetail
                  label="Warehouse Manager"
                  value={selectedWarehouse.warehouseManager}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <WarehouseDetail
                  label="Contact Number"
                  value={selectedWarehouse.contactNumber}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <WarehouseDetail
                  label="Email Address"
                  value={selectedWarehouse.emailAddress}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <WarehouseDetail
                  label="Warehouse Status"
                  value={selectedWarehouse.warehouseStatus}
                />
              </Grid>
            </Grid>
          )}
        </DialogContent>

        {/* Provides a button to close the warehouse details dialog. */}
        <DialogActions>
          <Button
            variant="contained"
            onClick={() => setDetailsOpen(false)}
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* Displays temporary success and error notifications to the user. */}
      <Snackbar
        open={notification.open}
        autoHideDuration={5000}
        onClose={() =>
          setNotification((previous) => ({
            ...previous,
            open: false,
          }))
        }
        anchorOrigin={{
          vertical: "bottom",
          horizontal: "right",
        }}
      >
        <Alert
          severity={notification.severity}
          variant="filled"
          onClose={() =>
            setNotification((previous) => ({
              ...previous,
              open: false,
            }))
          }
        >
          {notification.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}