import { useEffect, useMemo, useState, type ReactNode } from "react";
import axios from "axios";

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
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";

import Add from "@mui/icons-material/Add";
import LocalShipping from "@mui/icons-material/LocalShipping";
import Inventory from "@mui/icons-material/Inventory";
import CalendarMonth from "@mui/icons-material/CalendarMonth";
import Search from "@mui/icons-material/Search";
import Refresh from "@mui/icons-material/Refresh";
import Visibility from "@mui/icons-material/Visibility";
import CheckCircle from "@mui/icons-material/CheckCircle";
import Person from "@mui/icons-material/Person";
import Close from "@mui/icons-material/Close";
import History from "@mui/icons-material/History";
import VerifiedUser from "@mui/icons-material/VerifiedUser";
import Scale from "@mui/icons-material/Scale";
import FlightTakeoff from "@mui/icons-material/FlightTakeoff";

// Base URL of the backend API
// const API = "http://localhost:5000/api";
const API = import.meta.env.DEV ? "http://localhost:5000/api" : "/api";

// Inventory record returned by /warehouse-inventory
interface Cargo {
  id: string;
  cargoReceivingId: string;
  cargoReferenceNumber: string;
  bookingReferenceNumber: string;
  cargoDescription: string;
  totalPackages: number;
  totalWeight: number;
  currentStatus: string;
}

// Dispatch record returned by /cargo-dispatches
interface Dispatch {
  id: string;
  dispatchReferenceNumber: string;
  cargoReferenceNumber: string;
  cargoBookingReference: string;
  cargoReceivingId: string;
  totalPackages: number;
  totalWeight: number;
  dispatchDate: string;
  dispatchTime: string;
  releasedBy: string;
  receivedBy: string;
  dispatchRemarks?: string;
}

/* ---------- Helpers ---------- */

// Pads a number to two digits, e.g. 5 -> "05"
const pad = (n: number) => String(n).padStart(2, "0");

// Returns a blank form pre-filled with the current local date and time (not UTC)
const getEmptyForm = () => {
  const now = new Date();

  return {
    cargoReceivingId: "",
    dispatchDate: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
    dispatchTime: `${pad(now.getHours())}:${pad(now.getMinutes())}`,
    releasedBy: "",
    receivedBy: "",
    dispatchRemarks: "",
  };
};

// Formats a date as, for example, 31 Dec 2026
const formatDate = (value: string) =>
  new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

// Formats a time in the 12-hour clock
const formatTime = (value: string) =>
  new Date(value).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

// Checks whether the given date is today
const isToday = (value: string) =>
  new Date(value).toDateString() === new Date().toDateString();

// Shortens long UUIDs for display; other reference formats are returned unchanged
const shortRef = (value = "") =>
  /^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(value)
    ? value.slice(0, 8).toUpperCase()
    : value;

// Returns the server's error message when available, otherwise a fallback
const getErrorMessage = (error: unknown, fallback: string) =>
  axios.isAxiosError(error)
    ? error.response?.data?.message || error.message || fallback
    : fallback;

/* ---------- Shared styles ---------- */

// Border radius is given in px so the theme's shape.borderRadius does not multiply it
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
  whiteSpace: "nowrap",
};

/* ---------- Reusable components (defined outside the page component) ---------- */

// Card that shows a single statistic with an icon
const StatCard = ({
  title,
  value,
  icon,
  color,
}: {
  title: string;
  value: ReactNode;
  icon: ReactNode;
  color: string;
}) => (
  <Card sx={{ ...panelSx, height: "100%" }}>
    <CardContent sx={{ p: 2.5, "&:last-child": { pb: 2.5 } }}>
      <Stack
        direction="row"
        spacing={2}
        sx={{ justifyContent: "space-between", alignItems: "center" }}
      >
        <Box>
          <Typography sx={{ fontSize: 13, color: "text.secondary" }}>
            {title}
          </Typography>
          <Typography sx={{ fontSize: 28, fontWeight: 800, mt: 0.5 }}>
            {value}
          </Typography>
        </Box>

        <Avatar sx={{ bgcolor: `${color}18`, color, width: 48, height: 48 }}>
          {icon}
        </Avatar>
      </Stack>
    </CardContent>
  </Card>
);

// Label and value pair used in the dialogs
const Detail = ({ label, value }: { label: string; value: ReactNode }) => (
  <Box>
    <Typography sx={{ fontSize: 12, color: "text.secondary" }}>
      {label}
    </Typography>
    <Typography sx={{ fontWeight: 700, wordBreak: "break-word" }}>
      {value}
    </Typography>
  </Box>
);

/* ---------- Page ---------- */

const CargoDispatch = () => {
  const [cargoList, setCargoList] = useState<Cargo[]>([]);
  const [dispatches, setDispatches] = useState<Dispatch[]>([]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");

  const [openForm, setOpenForm] = useState(false);
  const [selectedDispatch, setSelectedDispatch] = useState<Dispatch | null>(
    null
  );

  const [successMessage, setSuccessMessage] = useState("");
  const [loadError, setLoadError] = useState("");
  const [formError, setFormError] = useState("");

  const [form, setForm] = useState(getEmptyForm);

  // Cargo currently selected in the dispatch form
  const selectedCargo = cargoList.find(
    (c) => c.cargoReceivingId === form.cargoReceivingId
  );

  // Updates a single form field
  const updateForm = (field: keyof typeof form, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  // Loads inventory and dispatch records in parallel
  const loadData = async () => {
    setLoading(true);
    setLoadError("");

    try {
      const [cargoRes, dispatchRes] = await Promise.all([
        axios.get(`${API}/warehouse-inventory`),
        axios.get(`${API}/cargo-dispatches`),
      ]);

      const cargoData: Cargo[] = cargoRes.data.data || [];

      setCargoList(
        cargoData.filter((c) => c.currentStatus === "READY_FOR_DISPATCH")
      );
      setDispatches(dispatchRes.data.data || []);
    } catch (error) {
      console.error("Dispatch API Error:", error);
      setLoadError(
        getErrorMessage(
          error,
          "Failed to load dispatch data. Please check server."
        )
      );
    } finally {
      setLoading(false);
    }
  };

  // Load data when the page first opens
  useEffect(() => {
    loadData();
  }, []);

  const openNewDispatch = () => {
    setForm(getEmptyForm()); // Reset the form with the current date and time
    setFormError("");
    setSuccessMessage("");
    setOpenForm(true);
  };

  // Prevent closing the dialog while a request is in progress
  const closeForm = () => {
    if (!submitting) setOpenForm(false);
  };

  // Validates the form and creates the dispatch
  const handleSubmit = async () => {
    setFormError("");

    if (!selectedCargo) {
      setFormError("Please select cargo.");
      return;
    }

    if (!form.dispatchDate || !form.dispatchTime) {
      setFormError("Dispatch date and time are required.");
      return;
    }

    if (!form.releasedBy.trim() || !form.receivedBy.trim()) {
      setFormError("Released By and Received By are required.");
      return;
    }

    // Combine the selected date and time into one timestamp (local time)
    const dispatchAt = new Date(
      `${form.dispatchDate}T${form.dispatchTime}`
    ).toISOString();

    setSubmitting(true);

    try {
      await axios.post(`${API}/cargo-dispatches`, {
        cargoReceivingId: form.cargoReceivingId,
        dispatchDate: dispatchAt,
        dispatchTime: dispatchAt,
        releasedBy: form.releasedBy.trim(),
        receivedBy: form.receivedBy.trim(),
        dispatchRemarks: form.dispatchRemarks.trim(),
      });

      setOpenForm(false);
      setSuccessMessage("Cargo dispatched successfully!");
      await loadData();
    } catch (error) {
      console.error("Dispatch Submission Error:", error);
      setFormError(getErrorMessage(error, "Failed to dispatch cargo."));
    } finally {
      setSubmitting(false);
    }
  };

  // Apply the search text and the date filter to the dispatch list
  const filteredDispatches = useMemo(() => {
    const text = search.trim().toLowerCase();

    return dispatches.filter((d) => {
      const haystack = [
        d.dispatchReferenceNumber,
        d.cargoReferenceNumber,
        d.cargoBookingReference,
        d.releasedBy,
        d.receivedBy,
      ]
        .join(" ")
        .toLowerCase();

      return (
        haystack.includes(text) &&
        (filter === "ALL" || isToday(d.dispatchDate))
      );
    });
  }, [dispatches, search, filter]);

  // Values shown in the statistic cards
  const todayCount = dispatches.filter((d) => isToday(d.dispatchDate)).length;

  const totalWeight = dispatches.reduce(
    (sum, d) => sum + Number(d.totalWeight || 0),
    0
  );

  const stats = [
    {
      title: "Total Dispatches",
      value: dispatches.length,
      icon: <LocalShipping />,
      color: "#2563eb",
    },
    {
      title: "Today's Dispatches",
      value: todayCount,
      icon: <CalendarMonth />,
      color: "#0891b2",
    },
    {
      title: "Ready for Dispatch",
      value: cargoList.length,
      icon: <Inventory />,
      color: "#7c3aed",
    },
    {
      title: "Dispatched Weight",
      value: `${totalWeight.toLocaleString("en-IN")} KG`,
      icon: <Scale />,
      color: "#059669",
    },
  ];

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, bgcolor: "#f7f9fc", minHeight: "100%" }}>
      {/* Header (the page title is already shown in the app's top bar) */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        sx={{
          justifyContent: "space-between",
          alignItems: { xs: "stretch", sm: "center" },
          mb: 3,
        }}
      >
        <Typography sx={{ color: "text.secondary" }}>
          Process cargo dispatch, verify cargo and maintain shipment release
          records.
        </Typography>

        <Stack direction="row" spacing={1.5}>
          <Button
            variant="outlined"
            startIcon={<Refresh />}
            onClick={loadData}
            disabled={loading}
            sx={buttonSx}
          >
            Refresh
          </Button>

          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={openNewDispatch}
            sx={buttonSx}
          >
            New Dispatch
          </Button>
        </Stack>
      </Stack>

      {successMessage && (
        <Alert
          severity="success"
          sx={{ mb: 2 }}
          onClose={() => setSuccessMessage("")}
        >
          {successMessage}
        </Alert>
      )}

      {loadError && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setLoadError("")}>
          {loadError}
        </Alert>
      )}

      {/* Summary statistics */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        {stats.map((stat) => (
          <Grid key={stat.title} size={{ xs: 12, sm: 6, lg: 3 }}>
            <StatCard {...stat} />
          </Grid>
        ))}
      </Grid>

      {/* Dispatch history table with search and filter */}
      <Paper elevation={0} sx={{ ...panelSx, overflow: "hidden" }}>
        <Stack
          direction={{ xs: "column", md: "row" }}
          spacing={2}
          sx={{
            p: 2.5,
            justifyContent: "space-between",
            alignItems: { xs: "stretch", md: "center" },
          }}
        >
          <Box>
            <Typography sx={{ fontSize: 18, fontWeight: 800 }}>
              Dispatch History
            </Typography>
            <Typography sx={{ fontSize: 13, color: "text.secondary" }}>
              All cargo release and dispatch records
            </Typography>
          </Box>

          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
            <TextField
              size="small"
              placeholder="Search reference or name"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              sx={{ width: { xs: "100%", sm: 300 } }}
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
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              sx={{ minWidth: 170 }}
            >
              <MenuItem value="ALL">All Dispatches</MenuItem>
              <MenuItem value="TODAY">Today</MenuItem>
            </TextField>
          </Stack>
        </Stack>

        <Divider />

        {loading ? (
          <Box sx={{ py: 8, textAlign: "center" }}>
            <CircularProgress />
            <Typography sx={{ mt: 2, color: "text.secondary" }}>
              Loading dispatch records...
            </Typography>
          </Box>
        ) : (
          <TableContainer>
            <Table sx={{ minWidth: 950 }}>
              <TableHead>
                <TableRow sx={{ bgcolor: "#f8fafc" }}>
                  {[
                    "Dispatch Ref",
                    "Cargo Ref",
                    "Booking Ref",
                    "Packages",
                    "Weight",
                    "Date & Time",
                    "Released By",
                    "Action",
                  ].map((heading) => (
                    <TableCell
                      key={heading}
                      sx={{
                        fontWeight: 700,
                        color: "#475569",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {heading}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>

              <TableBody>
                {filteredDispatches.map((d) => (
                  <TableRow key={d.id} hover>
                    <TableCell>
                      <Tooltip title={d.dispatchReferenceNumber}>
                        <Typography
                          component="span"
                          sx={{
                            fontSize: 14,
                            fontWeight: 700,
                            color: "primary.main",
                          }}
                        >
                          {shortRef(d.dispatchReferenceNumber)}
                        </Typography>
                      </Tooltip>
                    </TableCell>

                    <TableCell>
                      <Tooltip title={d.cargoReferenceNumber}>
                        <span>{shortRef(d.cargoReferenceNumber)}</span>
                      </Tooltip>
                    </TableCell>

                    <TableCell sx={{ whiteSpace: "nowrap" }}>
                      {d.cargoBookingReference}
                    </TableCell>

                    <TableCell>{d.totalPackages}</TableCell>

                    <TableCell sx={{ whiteSpace: "nowrap" }}>
                      {d.totalWeight} KG
                    </TableCell>

                    <TableCell sx={{ whiteSpace: "nowrap" }}>
                      {formatDate(d.dispatchDate)}
                      <Typography
                        sx={{ fontSize: 12, color: "text.secondary" }}
                      >
                        {formatTime(d.dispatchTime)}
                      </Typography>
                    </TableCell>

                    <TableCell sx={{ whiteSpace: "nowrap" }}>
                      <Stack
                        direction="row"
                        spacing={1}
                        sx={{ alignItems: "center" }}
                      >
                        <Avatar
                          sx={{
                            width: 28,
                            height: 28,
                            bgcolor: "#e0e7ff",
                            color: "#3730a3",
                          }}
                        >
                          <Person fontSize="small" />
                        </Avatar>
                        <span>{d.releasedBy}</span>
                      </Stack>
                    </TableCell>

                    <TableCell>
                      <Tooltip title="View details">
                        <IconButton
                          color="primary"
                          aria-label="View details"
                          onClick={() => setSelectedDispatch(d)}
                        >
                          <Visibility />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))}

                {filteredDispatches.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8}>
                      <Box sx={{ py: 6, textAlign: "center" }}>
                        <History
                          sx={{ fontSize: 48, color: "#94a3b8", mb: 1 }}
                        />
                        <Typography sx={{ fontWeight: 700 }}>
                          No dispatch records found
                        </Typography>
                        <Typography
                          sx={{ fontSize: 13, color: "text.secondary" }}
                        >
                          Try a different search or filter.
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

        <Box sx={{ px: 2.5, py: 2 }}>
          <Typography sx={{ fontSize: 13, color: "text.secondary" }}>
            Showing {filteredDispatches.length} of {dispatches.length} dispatch
            records
          </Typography>
        </Box>
      </Paper>

      {/* Dialog: create a new dispatch */}
      <Dialog open={openForm} onClose={closeForm} fullWidth maxWidth="md">
        <DialogTitle component="div">
          <Stack
            direction="row"
            sx={{ justifyContent: "space-between", alignItems: "center" }}
          >
            <Box>
              <Typography sx={{ fontSize: 20, fontWeight: 800 }}>
                Create Cargo Dispatch
              </Typography>
              <Typography sx={{ fontSize: 13, color: "text.secondary" }}>
                Verify cargo and record shipment release details
              </Typography>
            </Box>

            <IconButton
              aria-label="Close"
              onClick={closeForm}
              disabled={submitting}
            >
              <Close />
            </IconButton>
          </Stack>
        </DialogTitle>

        <DialogContent dividers>
          {formError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {formError}
            </Alert>
          )}

          <Grid container spacing={2.5}>
            <Grid size={12}>
              <TextField
                select
                fullWidth
                required
                label="Cargo Ready for Dispatch"
                value={form.cargoReceivingId}
                onChange={(e) =>
                  updateForm("cargoReceivingId", e.target.value)
                }
                helperText={
                  cargoList.length === 0
                    ? "No cargo is ready for dispatch right now."
                    : "Dispatch reference number is generated automatically."
                }
              >
                {cargoList.map((c) => (
                    <MenuItem key={c.id} value={c.cargoReceivingId}>
                        {shortRef(c.cargoReferenceNumber)} - {c.cargoDescription}
                    </MenuItem>
                ))}
              </TextField>
            </Grid>

            {selectedCargo && (
              <Grid size={12}>
                <Paper
                  elevation={0}
                  sx={{ ...panelSx, p: 2.5, bgcolor: "#f8fafc" }}
                >
                  <Stack
                    direction="row"
                    sx={{
                      justifyContent: "space-between",
                      alignItems: "center",
                      mb: 2,
                    }}
                  >
                    <Typography sx={{ fontWeight: 800 }}>
                      Cargo Verification
                    </Typography>
                    <Chip
                      label="READY FOR DISPATCH"
                      color="success"
                      icon={<VerifiedUser />}
                      size="small"
                    />
                  </Stack>

                  <Grid container spacing={2}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Detail
                        label="Cargo Reference Number"
                        value={selectedCargo.cargoReferenceNumber}
                      />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Detail
                        label="Booking Reference Number"
                        value={selectedCargo.bookingReferenceNumber}
                      />
                    </Grid>
                    <Grid size={{ xs: 6 }}>
                      <Detail
                        label="Total Packages"
                        value={selectedCargo.totalPackages}
                      />
                    </Grid>
                    <Grid size={{ xs: 6 }}>
                      <Detail
                        label="Total Weight"
                        value={`${selectedCargo.totalWeight} KG`}
                      />
                    </Grid>
                    <Grid size={12}>
                      <Detail
                        label="Cargo Description"
                        value={selectedCargo.cargoDescription}
                      />
                    </Grid>
                  </Grid>
                </Paper>
              </Grid>
            )}

            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                required
                type="date"
                label="Dispatch Date"
                value={form.dispatchDate}
                onChange={(e) => updateForm("dispatchDate", e.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                required
                type="time"
                label="Dispatch Time"
                value={form.dispatchTime}
                onChange={(e) => updateForm("dispatchTime", e.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                required
                label="Released By"
                placeholder="Employee releasing cargo"
                value={form.releasedBy}
                onChange={(e) => updateForm("releasedBy", e.target.value)}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                required
                label="Received By"
                placeholder="Receiver / authorized person"
                value={form.receivedBy}
                onChange={(e) => updateForm("receivedBy", e.target.value)}
              />
            </Grid>

            <Grid size={12}>
              <TextField
                fullWidth
                multiline
                minRows={3}
                label="Dispatch Remarks"
                placeholder="Enter dispatch remarks"
                value={form.dispatchRemarks}
                onChange={(e) => updateForm("dispatchRemarks", e.target.value)}
              />
            </Grid>

            <Grid size={12}>
              <Alert severity="warning">
                Cargo must have approved inspection and READY_FOR_DISPATCH
                status. Inventory will be marked DISPATCHED after successful
                submission.
              </Alert>
            </Grid>
          </Grid>
        </DialogContent>

        <DialogActions sx={{ p: 2.5 }}>
          <Button
            variant="outlined"
            onClick={closeForm}
            disabled={submitting}
            sx={buttonSx}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            startIcon={
              submitting ? (
                <CircularProgress size={18} color="inherit" />
              ) : (
                <FlightTakeoff />
              )
            }
            onClick={handleSubmit}
            disabled={submitting}
            sx={buttonSx}
          >
            {submitting ? "Dispatching..." : "Confirm Dispatch"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog: view dispatch details */}
      <Dialog
        open={Boolean(selectedDispatch)}
        onClose={() => setSelectedDispatch(null)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle component="div">
          <Stack
            direction="row"
            sx={{ justifyContent: "space-between", alignItems: "center" }}
          >
            <Typography sx={{ fontSize: 20, fontWeight: 800 }}>
              Dispatch Details
            </Typography>
            <IconButton
              aria-label="Close"
              onClick={() => setSelectedDispatch(null)}
            >
              <Close />
            </IconButton>
          </Stack>
        </DialogTitle>

        <DialogContent dividers>
          {selectedDispatch && (
            <Grid container spacing={2}>
              <Grid size={12}>
                <Chip
                  label="DISPATCHED"
                  color="success"
                  icon={<CheckCircle />}
                  size="small"
                />
              </Grid>

              <Grid size={12}>
                <Detail
                  label="Dispatch Reference Number"
                  value={selectedDispatch.dispatchReferenceNumber}
                />
              </Grid>
              <Grid size={12}>
                <Detail
                  label="Cargo Reference Number"
                  value={selectedDispatch.cargoReferenceNumber}
                />
              </Grid>

              {[
                [
                  "Booking Reference",
                  selectedDispatch.cargoBookingReference,
                ],
                ["Total Packages", selectedDispatch.totalPackages],
                ["Total Weight", `${selectedDispatch.totalWeight} KG`],
                [
                  "Date & Time",
                  `${formatDate(selectedDispatch.dispatchDate)}, ${formatTime(
                    selectedDispatch.dispatchTime
                  )}`,
                ],
                ["Released By", selectedDispatch.releasedBy],
                ["Received By", selectedDispatch.receivedBy],
              ].map(([label, value]) => (
                <Grid key={label} size={{ xs: 12, sm: 6 }}>
                  <Detail label={String(label)} value={value} />
                </Grid>
              ))}

              <Grid size={12}>
                <Detail
                  label="Dispatch Remarks"
                  value={selectedDispatch.dispatchRemarks || "No remarks"}
                />
              </Grid>
            </Grid>
          )}
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setSelectedDispatch(null)} sx={buttonSx}>
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default CargoDispatch;