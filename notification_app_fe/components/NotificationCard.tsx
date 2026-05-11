"use client";

import React from "react";
import {
  Card,
  CardContent,
  Box,
  Typography,
  Chip,
  IconButton,
  Tooltip,
} from "@mui/material";
import CheckCircleOutlinedIcon from "@mui/icons-material/CheckCircleOutlined";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import WorkIcon from "@mui/icons-material/Work";
import AssessmentIcon from "@mui/icons-material/Assessment";
import EventIcon from "@mui/icons-material/Event";
import { Notification } from "../lib/api";

interface NotificationCardProps {
  notification: Notification;
  onMarkRead: (id: number) => void;
}

const TYPE_CONFIG: Record<
  string,
  { color: string; bgColor: string; icon: React.ReactNode; label: string }
> = {
  Placement: {
    color: "#00D4AA",
    bgColor: "rgba(0,212,170,0.1)",
    icon: <WorkIcon sx={{ fontSize: 16 }} />,
    label: "Placement",
  },
  Result: {
    color: "#FFB74D",
    bgColor: "rgba(255,183,77,0.1)",
    icon: <AssessmentIcon sx={{ fontSize: 16 }} />,
    label: "Result",
  },
  Event: {
    color: "#FF5370",
    bgColor: "rgba(255,83,112,0.1)",
    icon: <EventIcon sx={{ fontSize: 16 }} />,
    label: "Event",
  },
};

function formatRelativeTime(isoString: string): string {
  const date = new Date(isoString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export default function NotificationCard({
  notification,
  onMarkRead,
}: NotificationCardProps) {
  const config = TYPE_CONFIG[notification.type] ?? TYPE_CONFIG.Event;
  const isUnread = !notification.is_read;

  return (
    <Card
      elevation={0}
      sx={{
        mb: 1.5,
        cursor: "pointer",
        transition: "all 0.25s cubic-bezier(0.4,0,0.2,1)",
        borderLeft: `3px solid ${isUnread ? config.color : "transparent"}`,
        opacity: notification.is_read ? 0.72 : 1,
        "&:hover": {
          transform: "translateY(-2px)",
          boxShadow: `0 8px 32px rgba(0,0,0,0.3)`,
          borderColor: config.color,
          opacity: 1,
        },
        bgcolor: isUnread
          ? `rgba(108,99,255,0.05)`
          : "background.paper",
      }}
    >
      <CardContent sx={{ p: "14px 16px !important" }}>
        <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1.5 }}>
          {/* Type icon bubble */}
          <Box
            sx={{
              width: 36,
              height: 36,
              borderRadius: "10px",
              bgcolor: config.bgColor,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: config.color,
              flexShrink: 0,
              mt: 0.3,
            }}
          >
            {config.icon}
          </Box>

          {/* Content */}
          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.5 }}>
              <Chip
                label={config.label}
                size="small"
                sx={{
                  height: 20,
                  bgcolor: config.bgColor,
                  color: config.color,
                  border: `1px solid ${config.color}40`,
                  fontSize: "0.68rem",
                }}
              />
              {isUnread && (
                <Box
                  sx={{
                    width: 7,
                    height: 7,
                    borderRadius: "50%",
                    bgcolor: config.color,
                    boxShadow: `0 0 6px ${config.color}`,
                    animation: "pulse 2s ease-in-out infinite",
                    "@keyframes pulse": {
                      "0%, 100%": { opacity: 1 },
                      "50%": { opacity: 0.4 },
                    },
                  }}
                />
              )}
              <Box sx={{ flexGrow: 1 }} />
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ flexShrink: 0, fontSize: "0.72rem" }}
              >
                {formatRelativeTime(notification.created_at)}
              </Typography>
            </Box>

            <Typography
              variant="body2"
              sx={{
                color: isUnread ? "text.primary" : "text.secondary",
                fontWeight: isUnread ? 500 : 400,
                lineHeight: 1.5,
                overflow: "hidden",
                display: "-webkit-box",
                WebkitLineClamp: 2,
                WebkitBoxOrient: "vertical",
              }}
            >
              {notification.message}
            </Typography>
          </Box>

          {/* Mark as read button */}
          <Tooltip
            title={notification.is_read ? "Already read" : "Mark as read"}
            placement="left"
          >
            <span>
              <IconButton
                size="small"
                onClick={(e) => {
                  e.stopPropagation();
                  if (!notification.is_read) onMarkRead(notification.id);
                }}
                disabled={notification.is_read}
                sx={{
                  color: notification.is_read ? config.color : "text.secondary",
                  transition: "all 0.2s",
                  flexShrink: 0,
                  "&:hover": {
                    color: config.color,
                    transform: "scale(1.15)",
                  },
                }}
              >
                {notification.is_read ? (
                  <CheckCircleIcon fontSize="small" />
                ) : (
                  <CheckCircleOutlinedIcon fontSize="small" />
                )}
              </IconButton>
            </span>
          </Tooltip>
        </Box>
      </CardContent>
    </Card>
  );
}
