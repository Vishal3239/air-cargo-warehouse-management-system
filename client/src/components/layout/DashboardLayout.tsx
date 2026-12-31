
import { useState } from "react";
import {
  AppBar,
  Avatar,
  Box,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";

import {
  DashboardRounded,
  WarehouseRounded,
  Inventory2Rounded,
  LocalShippingRounded,
  FactCheckRounded,
  SwapHorizRounded,
  PlaceRounded,
  SearchRounded,
  MenuRounded,
  NotificationsNoneRounded,
  KeyboardArrowDownRounded,
  FlightTakeoffRounded,
} from "@mui/icons-material";

import { Outlet, useLocation, useNavigate } from "react-router-dom";

const DRAWER_WIDTH = 260;

/**
 * Defines the main navigation items for the warehouse management system.
 */
const navigationItems = [
  { label: "Dashboard", path: "/", icon: <DashboardRounded /> },
  { label: "Warehouse Management", path: "/warehouses", icon: <WarehouseRounded /> },
  { label: "Cargo Receiving Management", path: "/cargo-receiving", icon: <LocalShippingRounded /> },
  {
  label: " Warehouse Storage Management",
  path: "/warehouse-storage",
  icon: <Inventory2Rounded />,
},
  { label: "Inventory Management", path: "/inventory-management", icon: <Inventory2Rounded /> },
  { label: "Cargo Inspection Management", path: "/cargo-inspection", icon: <FlightTakeoffRounded /> },
  { label: "Cargo Movement Management", path: "/cargo-movement", icon: <SwapHorizRounded /> },
   { label: "Warehouse Dispatch Management", path: "/cargo-dispatch", icon: <LocalShippingRounded /> },


  
  { label: "Search & Filter", path: "/cargo-search", icon: <SearchRounded /> },
];

/**
 * Provides the main dashboard layout with responsive sidebar,
 * top navigation header, and page content area.
 */
export default function DashboardLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);

  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));

  const location = useLocation();
  const navigate = useNavigate();

  const currentPage =
    navigationItems.find((item) => item.path === location.pathname)?.label ??
    "Dashboard";

  /**
   * Renders sidebar branding and navigation menu items.
   */
  const sidebarContent = (
    <Box
      sx={{
        height: "100%",
        minHeight: 0,
        backgroundColor: "#102B63",
        color: "#FFFFFF",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      {/* Sidebar Branding */}
      <Box sx={{ px: 3, py: 3, flexShrink: 0 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <Avatar
            sx={{
              bgcolor: "#2457C5",
              width: 42,
              height: 42,
              borderRadius: 2,
            }}
          >
            <FlightTakeoffRounded />
          </Avatar>

          <Box>
            <Typography sx={{ fontWeight: 800, fontSize: 17 }}>
              AirCargo
            </Typography>

            <Typography sx={{ fontSize: 11, color: "#B8C9E8" }}>
              Warehouse Management
            </Typography>
          </Box>
        </Box>
      </Box>

      <Divider sx={{ borderColor: "#294678", flexShrink: 0 }} />

      {/* Navigation Section */}
      <Typography
        sx={{
          px: 3,
          pt: 3,
          pb: 1.5,
          fontSize: 11,
          fontWeight: 700,
          color: "#91A9D1",
          letterSpacing: 1.2,
          flexShrink: 0,
        }}
      >
        MAIN MENU
      </Typography>

      {/* Scrollable Navigation Area */}
      <Box
        sx={{
          flex: 1,
          minHeight: 0,
          overflowY: "auto",
          overflowX: "hidden",
          px: 1.5,
          pb: 2,
          scrollbarWidth: "thin",
          scrollbarColor: "#45649B #102B63",
          "&::-webkit-scrollbar": {
            width: 5,
          },
          "&::-webkit-scrollbar-thumb": {
            backgroundColor: "#45649B",
            borderRadius: 5,
          },
        }}
      >
        <List disablePadding>
          {navigationItems.map((item) => {
            const selected = location.pathname === item.path;

            return (
              <ListItemButton
                key={item.path}
                onClick={() => {
                  navigate(item.path);
                  setMobileOpen(false);
                }}
                sx={{
                  mb: 0.8,
                  minHeight: 48,
                  borderRadius: 2,
                  color: selected ? "#FFFFFF" : "#B8C9E8",
                  backgroundColor: selected ? "#2457C5" : "transparent",
                  "&:hover": {
                    backgroundColor: selected ? "#2457C5" : "#1A3A75",
                    color: "#FFFFFF",
                  },
                }}
              >
                <ListItemIcon
                  sx={{
                    minWidth: 38,
                    color: "inherit",
                  }}
                >
                  {item.icon}
                </ListItemIcon>

                <ListItemText
                  primary={
                    <Typography
                      component="span"
                      sx={{
                        fontSize: 13,
                        fontWeight: selected ? 700 : 500,
                      }}
                    >
                      {item.label}
                    </Typography>
                  }
                />
              </ListItemButton>
            );
          })}
        </List>
      </Box>

      {/* Fixed Sidebar Footer */}
      <Box
        sx={{
          p: 2,
          pt: 1.5,
          flexShrink: 0,
          backgroundColor: "#102B63",
        }}
      >
        <Box
          sx={{
            p: 2,
            borderRadius: 2,
            bgcolor: "#1A3A75",
          }}
        >
          <Typography sx={{ fontSize: 12, fontWeight: 700 }}>
            Warehouse Operations
          </Typography>

          <Typography sx={{ fontSize: 11, color: "#B8C9E8", mt: 0.5 }}>
            Air Cargo Management System
          </Typography>
        </Box>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: "flex", minHeight: "100vh" }}>
      {/* Top Navigation Header */}
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
          ml: { md: `${DRAWER_WIDTH}px` },
          bgcolor: "#FFFFFF",
          color: "#172B4D",
          borderBottom: "1px solid #E5EAF2",
        }}
      >
        <Toolbar sx={{ minHeight: "72px !important" }}>
          {isMobile && (
            <IconButton
              onClick={() => setMobileOpen(true)}
              sx={{ mr: 2 }}
              aria-label="Open navigation menu"
            >
              <MenuRounded />
            </IconButton>
          )}

          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Typography sx={{ fontSize: 20, fontWeight: 800 }}>
              {currentPage}
            </Typography>

            <Typography sx={{ fontSize: 12, color: "text.secondary" }}>
              Air Cargo Warehouse & Inventory Management
            </Typography>
          </Box>

          <IconButton aria-label="Notifications">
            <NotificationsNoneRounded />
          </IconButton>

          <Avatar
            sx={{
              ml: 1.5,
              width: 36,
              height: 36,
              bgcolor: "#2457C5",
              fontSize: 14,
              fontWeight: 700,
            }}
          >
            VP
          </Avatar>

          <Box sx={{ ml: 1, display: { xs: "none", sm: "block" } }}>
            <Typography sx={{ fontSize: 13, fontWeight: 700 }}>
              Vishal Patel
            </Typography>

            <Typography sx={{ fontSize: 11, color: "text.secondary" }}>
              Warehouse Admin
            </Typography>
          </Box>

          <KeyboardArrowDownRounded sx={{ ml: 0.5, color: "#718096" }} />
        </Toolbar>
      </AppBar>

      {/* Responsive Sidebar */}
      <Box
        component="nav"
        sx={{
          width: { md: DRAWER_WIDTH },
          flexShrink: { md: 0 },
        }}
      >
        {/* Mobile Sidebar */}
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: "block", md: "none" },
            "& .MuiDrawer-paper": {
              width: DRAWER_WIDTH,
              height: "100dvh",
              border: "none",
              boxSizing: "border-box",
            },
          }}
        >
          {sidebarContent}
        </Drawer>

        {/* Desktop Sidebar */}
        <Drawer
          variant="permanent"
          open
          sx={{
            display: { xs: "none", md: "block" },
            "& .MuiDrawer-paper": {
              width: DRAWER_WIDTH,
              height: "100vh",
              border: "none",
              boxSizing: "border-box",
              overflow: "hidden",
            },
          }}
        >
          {sidebarContent}
        </Drawer>
      </Box>

      {/* Main Page Content */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          minWidth: 0,
          bgcolor: "#F4F7FC",
        }}
      >
        <Toolbar sx={{ minHeight: "72px !important" }} />

        <Box sx={{ p: { xs: 2, sm: 3, lg: 4 } }}>
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}
