"use client";

import { createTheme } from "@mui/material/styles";

const theme = createTheme({
  palette: {
    mode: "dark",
    primary: {
      main: "#6C63FF",
      light: "#9C95FF",
      dark: "#4A43CC",
    },
    secondary: {
      main: "#00D4AA",
      light: "#33DDBB",
      dark: "#009977",
    },
    background: {
      default: "#0D0E1A",
      paper: "#13152B",
    },
    error: {
      main: "#FF5370",
    },
    warning: {
      main: "#FFB74D",
    },
    success: {
      main: "#00D4AA",
    },
    text: {
      primary: "#E8E9F3",
      secondary: "#8A8DB5",
    },
  },
  typography: {
    fontFamily: "'Inter', 'Roboto', 'Helvetica Neue', sans-serif",
    h4: {
      fontWeight: 700,
      letterSpacing: "-0.5px",
    },
    h6: {
      fontWeight: 600,
    },
    body1: {
      fontSize: "0.95rem",
    },
    body2: {
      fontSize: "0.85rem",
    },
  },
  shape: {
    borderRadius: 14,
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          scrollbarColor: "#6C63FF #13152B",
          "&::-webkit-scrollbar": { width: "6px" },
          "&::-webkit-scrollbar-track": { background: "#13152B" },
          "&::-webkit-scrollbar-thumb": {
            background: "#6C63FF",
            borderRadius: "3px",
          },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          fontWeight: 600,
          fontSize: "0.72rem",
          letterSpacing: "0.5px",
        },
      },
    },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          borderRadius: 10,
          marginBottom: 4,
          transition: "all 0.2s ease",
          "&:hover": {
            backgroundColor: "rgba(108,99,255,0.15)",
          },
          "&.Mui-selected": {
            backgroundColor: "rgba(108,99,255,0.25)",
            "&:hover": {
              backgroundColor: "rgba(108,99,255,0.35)",
            },
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          backgroundImage: "none",
          border: "1px solid rgba(108,99,255,0.12)",
        },
      },
    },
  },
});

export default theme;
