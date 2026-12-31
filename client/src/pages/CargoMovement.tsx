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

import Add from "@mui/icons-material/Add";
import Inventory from "@mui/icons-material/Inventory";
import LocalShipping from "@mui/icons-material/LocalShipping";
import SwapHoriz from "@mui/icons-material/SwapHoriz";
import History from "@mui/icons-material/History";
import Search from "@mui/icons-material/Search";
import Refresh from "@mui/icons-material/Refresh";
import Visibility from "@mui/icons-material/Visibility";
import LocationOn from "@mui/icons-material/LocationOn";
import Person from "@mui/icons-material/Person";
import CalendarMonth from "@mui/icons-material/CalendarMonth";
import CheckCircle from "@mui/icons-material/CheckCircle";
import Close from "@mui/icons-material/Close";

interface Cargo {
  id: string;
  cargoReceivingId: string;
  cargoReferenceNumber: string;
  bookingReferenceNumber: string;
  cargoDescription: string;
  totalPackages: number;
  totalWeight: number;
  currentStatus: string;
  storageLocationId: string;
  storageLocation?: {
    id: string;
    storageLocation: string;
    warehouseSection: string;
    rack: string;
    zone?: {
      zoneName: string;
      warehouseId?: string;
    };
  };
  cargoReceiving?: {
    receivingReferenceNumber: string;
    shipperName: string;
    consigneeName: string;
  };
}

interface StorageLocation {
  id: string;
  storageLocation: string;
  warehouseSection: string;
  rack: string;
  zone?: {
    zoneName: string;
    warehouseId?: string;
  };
}

interface Movement {
  id: string;
  cargoReferenceNumber: string;
  cargoReceivingId: string;
  sourceLocationId: string;
  destinationLocationId: string;
  movementDateTime: string;
  responsibleEmployee: string;
  currentLocation: string;
  sourceLocation?: StorageLocation;
  destinationLocation?: StorageLocation;
  cargoReceiving?: {
    cargoDescription: string;
    shipperName: string;
    consigneeName: string;
  };
}

const getLocationName = (location?: StorageLocation) => {
  if (!location) return "—";

  return `${location.storageLocation} | ${location.warehouseSection} | ${location.rack}`;
};

const StatCard = ({
  title,
  value,
  icon,
  color,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  color: string;
}) => (
  <Card
    sx={{
      borderRadius: "12px",
      height: "100%",
      border: "1px solid #e8edf5",
      boxShadow: "none",
    }}
  >
    <CardContent>
      <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center" }}>
        <Box>
          <Typography sx={{ color: "text.secondary", fontSize: 13 }}>
            {title}
          </Typography>

          <Typography sx={{ fontSize: 28, fontWeight: 800, mt: 1 }}>
            {value}
          </Typography>
        </Box>

        <Avatar
          sx={{
            bgcolor: `${color}15`,
            color,
            width: 52,
            height: 52,
          }}
        >
          {icon}
        </Avatar>
      </Stack>
    </CardContent>
  </Card>
);

const CargoMovement = () => {
  const [cargoList, setCargoList] = useState<Cargo[]>([]);
  const [locations, setLocations] = useState<StorageLocation[]>([]);
  const [movements, setMovements] = useState<Movement[]>([]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("ALL");

  const [openForm, setOpenForm] = useState(false);
  const [viewMovement, setViewMovement] = useState<Movement | null>(null);

  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const [form, setForm] = useState({
    cargoReceivingId: "",
    sourceLocationId: "",
    destinationLocationId: "",
    responsibleEmployee: "",
  });

  const selectedCargo = cargoList.find(
    (cargo) => cargo.cargoReceivingId === form.cargoReceivingId,
  );

  const movableCargo = cargoList.filter(
    (cargo) => cargo.currentStatus !== "DISPATCHED",
  );

  // Destinations: same warehouse as the cargo, excluding where it is now.
  const sourceWarehouseId = locations.find(
    (location) => location.id === form.sourceLocationId,
  )?.zone?.warehouseId;

  const destinationOptions = locations.filter(
    (location) =>
      location.id !== form.sourceLocationId &&
      (!sourceWarehouseId ||
        location.zone?.warehouseId === sourceWarehouseId),
  );

  const loadData = async () => {
    setLoading(true);
    setErrorMessage("");

    try {
      const [cargoRes, locationRes, movementRes] = await Promise.all([
        api.get(`/warehouse-inventory`),
        api.get(`/storage-locations`),
        api.get(`/cargo-movements`),
      ]);

      setCargoList(cargoRes.data.data || []);
      setLocations(locationRes.data.data || []);
      setMovements(movementRes.data.data || []);
    } catch (error) {
      console.error(error);
      setErrorMessage("Failed to load cargo movement data. Please check server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCargoChange = (cargoId: string) => {
    const cargo = cargoList.find((item) => item.cargoReceivingId === cargoId);

    setForm((prev) => ({
      ...prev,
      cargoReceivingId: cargoId,
      sourceLocationId: cargo?.storageLocationId || "",
      destinationLocationId: "",
    }));
  };

  const handleSubmit = async () => {
    setErrorMessage("");
    setSuccessMessage("");

    if (!form.cargoReceivingId) {
      setErrorMessage("Please select cargo.");
      return;
    }

    if (!form.sourceLocationId || !form.destinationLocationId) {
      setErrorMessage("Please select source and destination locations.");
      return;
    }

    if (form.sourceLocationId === form.destinationLocationId) {
      setErrorMessage("Source and destination must be different.");
      return;
    }

    if (!form.responsibleEmployee.trim()) {
      setErrorMessage("Please enter responsible employee name.");
      return;
    }

    setSubmitting(true);

    try {
      await api.post(`/cargo-movements`, {
        cargoReceivingId: form.cargoReceivingId,
        sourceLocationId: form.sourceLocationId,
        destinationLocationId: form.destinationLocationId,
        responsibleEmployee: form.responsibleEmployee.trim(),
      });

      setSuccessMessage("Cargo moved successfully!");
      setOpenForm(false);

      setForm({
        cargoReceivingId: "",
        sourceLocationId: "",
        destinationLocationId: "",
        responsibleEmployee: "",
      });

      await loadData();
    } catch (error: any) {
      setErrorMessage(
        error.response?.data?.message || "Failed to move cargo.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const filteredMovements = useMemo(() => {
    return movements.filter((movement) => {
      const matchesSearch =
        (movement.cargoReferenceNumber || "")
          .toLowerCase()
          .includes(search.toLowerCase()) ||
        (movement.responsibleEmployee || "")
          .toLowerCase()
          .includes(search.toLowerCase()) ||
        (movement.currentLocation || "")
          .toLowerCase()
          .includes(search.toLowerCase());

      const today = new Date().toDateString();

      const matchesDate =
        dateFilter === "ALL" ||
        new Date(movement.movementDateTime).toDateString() === today;

      return matchesSearch && matchesDate;
    });
  }, [movements, search, dateFilter]);

  const todayMovements = movements.filter(
    (movement) =>
      new Date(movement.movementDateTime).toDateString() ===
      new Date().toDateString(),
  ).length;

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, bgcolor: "#f7f9fc", minHeight: "100vh" }}>
      {/* Page actions (the title is shown in the top bar) */}
      <Stack direction="row" sx={{ justifyContent: "flex-end", mb: 2 }}>
        <Stack direction="row" spacing={1}>
          <Button
            variant="outlined"
            startIcon={<Refresh />}
            onClick={loadData}
            sx={{ borderRadius: "8px" }}
          >
            Refresh
          </Button>

          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => {
              setErrorMessage("");
              setSuccessMessage("");
              setOpenForm(true);
            }}
            sx={{
              borderRadius: "8px",
              px: 2.5,
              py: 1.2,
              textTransform: "none",
              fontWeight: 700,
            }}
          >
            Move Cargo
          </Button>
        </Stack>
      </Stack>

      {/* Alerts */}
      {successMessage && (
        <Alert
          severity="success"
          sx={{ mb: 2 }}
          onClose={() => setSuccessMessage("")}
        >
          {successMessage}
        </Alert>
      )}

      {errorMessage && !openForm && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          onClose={() => setErrorMessage("")}
        >
          {errorMessage}
        </Alert>
      )}

      {/* Stats */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            title="Total Movements"
            value={movements.length}
            icon={<SwapHoriz />}
            color="#2563eb"
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            title="Today's Movements"
            value={todayMovements}
            icon={<CalendarMonth />}
            color="#0891b2"
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            title="Cargo Inventory"
            value={cargoList.length}
            icon={<Inventory />}
            color="#7c3aed"
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            title="Storage Locations"
            value={locations.length}
            icon={<LocationOn />}
            color="#059669"
          />
        </Grid>
      </Grid>

      {/* Movement History */}
      <Paper
        sx={{
          borderRadius: "12px",
          border: "1px solid #e8edf5",
          boxShadow: "none",
          overflow: "hidden",
        }}
      >
        <Box
          sx={{
            p: 2.5,
            display: "flex",
            flexDirection: { xs: "column", sm: "row" },
            justifyContent: "space-between",
            gap: 2,
          }}
        >
          <Box>
            <Typography sx={{ fontSize: 19, fontWeight: 800 }}>
              Movement History
            </Typography>

            <Typography sx={{ fontSize: 13, color: "text.secondary" }}>
              Cargo transfer records and location details
            </Typography>
          </Box>

          <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
            <TextField
              size="small"
              placeholder="Search cargo / employee / location"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              slotProps={{
                  input: { startAdornment: <Search sx={{ mr: 1, color: "text.secondary" }} /> },
                }}
              sx={{ minWidth: { sm: 260 } }}
            />

            <TextField
              select
              size="small"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              sx={{ minWidth: 140 }}
            >
              <MenuItem value="ALL">All Movements</MenuItem>
              <MenuItem value="TODAY">Today</MenuItem>
            </TextField>
          </Stack>
        </Box>

        <Divider />

        {loading ? (
          <Box sx={{ py: 8, textAlign: "center" }}>
            <CircularProgress />
            <Typography sx={{ mt: 2, color: "text.secondary" }}>
              Loading movement records...
            </Typography>
          </Box>
        ) : (
          <TableContainer sx={{ overflowX: "auto" }}>
            <Table sx={{ minWidth: 950 }}>
              <TableHead>
                <TableRow sx={{ bgcolor: "#f8fafc" }}>
                  <TableCell sx={{ fontWeight: 800 }}>Cargo Reference</TableCell>
                  <TableCell sx={{ fontWeight: 800 }}>Source Location</TableCell>
                  <TableCell sx={{ fontWeight: 800 }}>Destination</TableCell>
                  <TableCell sx={{ fontWeight: 800 }}>Employee</TableCell>
                  <TableCell sx={{ fontWeight: 800 }}>Date & Time</TableCell>
                  <TableCell sx={{ fontWeight: 800 }}>Current Location</TableCell>
                  <TableCell sx={{ fontWeight: 800 }} align="center">
                    Action
                  </TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {filteredMovements.map((movement) => (
                  <TableRow key={movement.id} hover>
                    <TableCell>
                      <Typography sx={{ fontWeight: 700, color: "primary.main" }}>
                        {movement.cargoReferenceNumber}
                      </Typography>
                    </TableCell>

                    <TableCell>
                      {getLocationName(movement.sourceLocation)}
                    </TableCell>

                    <TableCell>
                      {getLocationName(movement.destinationLocation)}
                    </TableCell>

                    <TableCell>
                      <Stack direction="row" sx={{ alignItems: "center" }} spacing={1}>
                        <Avatar sx={{ width: 28, height: 28, bgcolor: "#e0e7ff", color: "#3730a3" }}>
                          <Person fontSize="small" />
                        </Avatar>

                        {movement.responsibleEmployee}
                      </Stack>
                    </TableCell>

                    <TableCell>
                      {new Date(movement.movementDateTime).toLocaleString()}
                    </TableCell>

                    <TableCell>
                      <Chip
                        icon={<LocationOn />}
                        label={
                          movement.destinationLocation?.storageLocation ||
                          movement.currentLocation
                        }
                        color="success"
                        size="small"
                        variant="outlined"
                      />
                    </TableCell>

                    <TableCell align="center">
                      <IconButton
                        color="primary"
                        onClick={() => setViewMovement(movement)}
                      >
                        <Visibility />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))}

                {filteredMovements.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7}>
                      <Box sx={{ py: 6, textAlign: "center" }}>
                        <History
                          sx={{ fontSize: 48, color: "#94a3b8", mb: 1 }}
                        />

                        <Typography sx={{ fontWeight: 700 }}>
                          No movement records found
                        </Typography>

                        <Typography sx={{ color: "text.secondary", fontSize: 13 }}>
                          Cargo movement records will appear here.
                        </Typography>
                      </Box>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        <Divider />

        <Box sx={{ p: 2 }}>
          <Typography sx={{ fontSize: 13, color: "text.secondary" }}>
            Showing {filteredMovements.length} of {movements.length} movement records
          </Typography>
        </Box>
      </Paper>

      {/* Create Movement Dialog */}
      <Dialog
        open={openForm}
        onClose={() => !submitting && setOpenForm(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle component="div">
          <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center" }}>
            <Box>
              <Typography sx={{ fontSize: 21, fontWeight: 800 }}>
                Move Cargo
              </Typography>

              <Typography sx={{ fontSize: 13, color: "text.secondary" }}>
                Transfer cargo to another storage location
              </Typography>
            </Box>

            <IconButton onClick={() => setOpenForm(false)} disabled={submitting}>
              <Close />
            </IconButton>
          </Stack>
        </DialogTitle>

        <Divider />

        <DialogContent>
          {errorMessage && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {errorMessage}
            </Alert>
          )}

          <Stack spacing={2.5} sx={{ mt: 1 }}>
            <TextField
              select
              fullWidth
              label="Select Cargo"
              value={form.cargoReceivingId}
              onChange={(e) => handleCargoChange(e.target.value)}
            >
              {movableCargo.map((cargo) => (
                <MenuItem key={cargo.id} value={cargo.cargoReceivingId}>
                  {cargo.cargoReceiving?.receivingReferenceNumber ??
                    cargo.cargoReferenceNumber}{" "}
                  - {cargo.cargoDescription}
                </MenuItem>
              ))}
            </TextField>

            {selectedCargo && (
              <Paper sx={{ p: 2, bgcolor: "#f8fafc", borderRadius: "8px" }}>
                <Typography sx={{ fontWeight: 700 }}>
                  {selectedCargo.cargoDescription}
                </Typography>

                <Typography sx={{ fontSize: 13, color: "text.secondary" }}>
                  Packages: {selectedCargo.totalPackages} | Weight:{" "}
                  {selectedCargo.totalWeight} KG
                </Typography>
              </Paper>
            )}

            <TextField
              fullWidth
              label="Source Location (current)"
              value={
                selectedCargo
                  ? getLocationName(
                      locations.find((l) => l.id === form.sourceLocationId),
                    )
                  : ""
              }
              helperText="Picked automatically from the cargo's inventory"
              slotProps={{
                input: { readOnly: true },
                inputLabel: { shrink: true },
              }}
            />

            <TextField
              select
              fullWidth
              label="Destination Location"
              value={form.destinationLocationId}
              onChange={(e) =>
                setForm({ ...form, destinationLocationId: e.target.value })
              }
            >
              {destinationOptions.map((location) => (
                  <MenuItem key={location.id} value={location.id}>
                    {getLocationName(location)}
                  </MenuItem>
                ))}
            </TextField>

            <TextField
              fullWidth
              label="Responsible Employee"
              placeholder="Enter employee name"
              value={form.responsibleEmployee}
              onChange={(e) =>
                setForm({ ...form, responsibleEmployee: e.target.value })
              }
            />

            <Alert severity="info">
              Movement date and time will be recorded automatically by the server.
            </Alert>
          </Stack>
        </DialogContent>

        <DialogActions sx={{ p: 2.5 }}>
          <Button
            variant="outlined"
            onClick={() => setOpenForm(false)}
            disabled={submitting}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            startIcon={
              submitting ? <CircularProgress size={18} color="inherit" /> : <LocalShipping />
            }
            onClick={handleSubmit}
            disabled={submitting}
          >
            {submitting ? "Moving..." : "Move Cargo"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Movement Details Dialog */}
      <Dialog
        open={Boolean(viewMovement)}
        onClose={() => setViewMovement(null)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle component="div">
          Movement Details
        </DialogTitle>

        <DialogContent dividers>
          {viewMovement && (
            <Stack spacing={2}>
              <Typography sx={{ fontWeight: 800, color: "primary.main" }}>
                {viewMovement.cargoReferenceNumber}
              </Typography>

              <Divider />

              <Typography>
                <strong>Source:</strong>{" "}
                {getLocationName(viewMovement.sourceLocation)}
              </Typography>

              <Typography>
                <strong>Destination:</strong>{" "}
                {getLocationName(viewMovement.destinationLocation)}
              </Typography>

              <Typography>
                <strong>Current Location:</strong>{" "}
                {viewMovement.currentLocation}
              </Typography>

              <Typography>
                <strong>Employee:</strong>{" "}
                {viewMovement.responsibleEmployee}
              </Typography>

              <Typography>
                <strong>Date & Time:</strong>{" "}
                {new Date(viewMovement.movementDateTime).toLocaleString()}
              </Typography>
            </Stack>
          )}
        </DialogContent>

        <DialogActions>
          <Button onClick={() => setViewMovement(null)}>
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default CargoMovement;