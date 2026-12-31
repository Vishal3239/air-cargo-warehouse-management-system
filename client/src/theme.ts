import { createTheme } from "@mui/material/styles";

/**
 * Defines the application-wide Material UI theme.
 * Uses a royal blue and white enterprise design system.
 */
const theme = createTheme({
  palette: {
    primary: {
      main: "#2457C5",
      dark: "#102B63",
      light: "#E8F0FF",
      contrastText: "#FFFFFF",
    },
    secondary: {
      main: "#64748B",
    },
    background: {
      default: "#F4F7FC",
      paper: "#FFFFFF",
    },
    success: {
      main: "#16A34A",
    },
    warning: {
      main: "#F59E0B",
    },
    error: {
      main: "#DC2626",
    },
    text: {
      primary: "#172B4D",
      secondary: "#718096",
    },
    divider: "#E5EAF2",
  },

  typography: {
    fontFamily: "'Inter', sans-serif",

    h1: {
      fontSize: "2rem",
      fontWeight: 800,
    },

    h2: {
      fontSize: "1.75rem",
      fontWeight: 700,
    },

    h3: {
      fontSize: "1.5rem",
      fontWeight: 700,
    },

    h4: {
      fontSize: "1.25rem",
      fontWeight: 700,
    },

    h5: {
      fontSize: "1.1rem",
      fontWeight: 600,
    },

    h6: {
      fontSize: "1rem",
      fontWeight: 600,
    },

    button: {
      textTransform: "none",
      fontWeight: 600,
    },
  },

  shape: {
    borderRadius: 12,
  },

  components: {
    MuiCard: {
      styleOverrides: {
        root: {
          border: "1px solid #E5EAF2",
          boxShadow: "0 4px 20px rgba(16, 43, 99, 0.04)",
        },
      },
    },

    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          padding: "9px 18px",
        },
      },
    },

    MuiTableCell: {
      styleOverrides: {
        head: {
          fontWeight: 700,
          backgroundColor: "#F8FAFD",
          color: "#475569",
        },
      },
    },
  },
});

/**
 * Exports the theme for use throughout the React application.
 */
export default theme;