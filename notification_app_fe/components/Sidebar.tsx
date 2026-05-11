"use client";

import React from "react";
import {
  Box,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
  Divider,
  Chip,
  Avatar,
} from "@mui/material";
import NotificationsIcon from "@mui/icons-material/Notifications";
import WorkIcon from "@mui/icons-material/Work";
import AssessmentIcon from "@mui/icons-material/Assessment";
import EventIcon from "@mui/icons-material/Event";
import DashboardIcon from "@mui/icons-material/Dashboard";
import SettingsIcon from "@mui/icons-material/Settings";
import { NotificationType } from "../lib/api";

interface SidebarProps {
  selectedType: NotificationType;
  onTypeChange: (type: NotificationType) => void;
  unreadCounts: Record<string, number>;
}

const NAV_ITEMS: Array<{
  label: string;
  type: NotificationType;
  icon: React.ReactNode;
  color: string;
}> = [
  {
    label: "All",
    type: "all",
    icon: <DashboardIcon fontSize="small" />,
    color: "#6C63FF",
  },
  {
    label: "Placement",
    type: "Placement",
    icon: <WorkIcon fontSize="small" />,
    color: "#00D4AA",
  },
  {
    label: "Results",
    type: "Result",
    icon: <AssessmentIcon fontSize="small" />,
    color: "#FFB74D",
  },
  {
    label: "Events",
    type: "Event",
    icon: <EventIcon fontSize="small" />,
    color: "#FF5370",
  },
];

export default function Sidebar({
  selectedType,
  onTypeChange,
  unreadCounts,
}: SidebarProps) {
  return (
    <Box
      sx={{
        width: 260,
        minHeight: "100vh",
        bgcolor: "background.paper",
        borderRight: "1px solid rgba(108,99,255,0.15)",
        display: "flex",
        flexDirection: "column",
        p: 2,
        gap: 1,
        position: "sticky",
        top: 0,
      }}
    >
      {/* Brand */}
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, px: 1, py: 2 }}>
        <Box
          sx={{
            width: 40,
            height: 40,
            borderRadius: "12px",
            background: "linear-gradient(135deg, #6C63FF 0%, #00D4AA 100%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <NotificationsIcon sx={{ color: "#fff", fontSize: 20 }} />
        </Box>
        <Box>
          <Typography
            variant="h6"
            sx={{
              fontWeight: 800,
              fontSize: "1rem",
              background: "linear-gradient(90deg, #6C63FF, #00D4AA)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              lineHeight: 1.2,
            }}
          >
            Campus Notify
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Student Portal
          </Typography>
        </Box>
      </Box>

      <Divider sx={{ borderColor: "rgba(108,99,255,0.15)" }} />

      {/* Student card */}
      <Box
        sx={{
          px: 1.5,
          py: 1.5,
          borderRadius: 2,
          bgcolor: "rgba(108,99,255,0.08)",
          border: "1px solid rgba(108,99,255,0.15)",
          display: "flex",
          alignItems: "center",
          gap: 1.5,
          my: 1,
        }}
      >
        <Avatar
          sx={{
            width: 38,
            height: 38,
            background: "linear-gradient(135deg, #6C63FF, #00D4AA)",
            fontSize: "0.9rem",
            fontWeight: 700,
          }}
        >
          MS
        </Avatar>
        <Box>
          <Typography variant="body2" fontWeight={600}>
            Manish Sharma
          </Typography>
          <Typography variant="caption" color="text.secondary">
            ID: 1042 · CS Final Year
          </Typography>
        </Box>
      </Box>

      <Divider sx={{ borderColor: "rgba(108,99,255,0.15)" }} />

      {/* Navigation */}
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ px: 1, pt: 1, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase" }}
      >
        Notifications
      </Typography>

      <List dense disablePadding>
        {NAV_ITEMS.map((item) => {
          const unread = unreadCounts[item.type] ?? 0;
          return (
            <ListItem key={item.type} disablePadding>
              <ListItemButton
                selected={selectedType === item.type}
                onClick={() => onTypeChange(item.type)}
                sx={{ py: 1.2 }}
              >
                <ListItemIcon
                  sx={{
                    minWidth: 36,
                    color: selectedType === item.type ? item.color : "text.secondary",
                    transition: "color 0.2s",
                  }}
                >
                  {item.icon}
                </ListItemIcon>
                <ListItemText
                  primary={
                    <Typography
                      sx={{
                        fontSize: "0.875rem",
                        fontWeight: selectedType === item.type ? 700 : 400,
                        color:
                          selectedType === item.type ? "text.primary" : "text.secondary",
                      }}
                    >
                      {item.label}
                    </Typography>
                  }
                />
                {unread > 0 && (
                  <Chip
                    label={unread}
                    size="small"
                    sx={{
                      height: 20,
                      minWidth: 20,
                      bgcolor: item.color,
                      color: "#fff",
                      fontSize: "0.7rem",
                      fontWeight: 700,
                      "& .MuiChip-label": { px: 0.8 },
                    }}
                  />
                )}
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>

      <Box sx={{ flexGrow: 1 }} />

      <Divider sx={{ borderColor: "rgba(108,99,255,0.15)" }} />

      {/* Settings */}
      <ListItemButton sx={{ borderRadius: 2, py: 1.2 }}>
        <ListItemIcon sx={{ minWidth: 36, color: "text.secondary" }}>
          <SettingsIcon fontSize="small" />
        </ListItemIcon>
        <ListItemText
          primary={
            <Typography sx={{ fontSize: "0.875rem", color: "text.secondary" }}>
              Settings
            </Typography>
          }
        />
      </ListItemButton>

      {/* Version badge */}
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ textAlign: "center", pb: 1, opacity: 0.5 }}
      >
        Campus Notify v1.0
      </Typography>
    </Box>
  );
}
