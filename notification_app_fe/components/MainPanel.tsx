"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  Box,
  Typography,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Pagination,
  Button,
  Skeleton,
  Alert,
  Divider,
  Chip,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  CircularProgress,
} from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import DoneAllIcon from "@mui/icons-material/DoneAll";
import FilterListIcon from "@mui/icons-material/FilterList";
import NotificationsNoneIcon from "@mui/icons-material/NotificationsNone";
import NotificationCard from "./NotificationCard";
import {
  fetchNotifications,
  markAsRead,
  Notification,
  NotificationType,
} from "../lib/api";
import Log from "../lib/logger";

interface MainPanelProps {
  selectedType: NotificationType;
  onUnreadCountsChange: (counts: Record<string, number>) => void;
}

type ReadFilter = "all" | "unread" | "read";

const LIMIT_OPTIONS = [10, 20, 50];

export default function MainPanel({
  selectedType,
  onUnreadCountsChange,
}: MainPanelProps) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [readFilter, setReadFilter] = useState<ReadFilter>("all");
  const [refreshing, setRefreshing] = useState(false);

  // ── Fetch notifications ─────────────────────────────────────────────────────
  const loadNotifications = useCallback(
    async (showRefreshSpinner = false) => {
      if (showRefreshSpinner) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        const isRead =
          readFilter === "unread" ? false : readFilter === "read" ? true : undefined;

        const result = await fetchNotifications({
          page,
          limit,
          notification_type: selectedType,
          is_read: isRead,
        });

        setNotifications(result.data.notifications);
        setTotalPages(result.data.pagination.total_pages);
        setTotalRecords(result.data.pagination.total_records);

        // Tally unread counts per type for the sidebar
        const unreadResult = await fetchNotifications({
          page: 1,
          limit: 100,
          is_read: false,
        });
        const counts: Record<string, number> = { all: 0 };
        unreadResult.data.notifications.forEach((n) => {
          counts[n.type] = (counts[n.type] ?? 0) + 1;
          counts.all = (counts.all ?? 0) + 1;
        });
        onUnreadCountsChange(counts);

        await Log(
          "frontend",
          "info",
          "page",
          `Dashboard loaded — type: ${selectedType}, page: ${page}, total: ${result.data.pagination.total_records}`
        );
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Failed to load notifications";
        setError(msg);
        await Log("frontend", "error", "page", `Dashboard load error: ${msg}`);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [page, limit, selectedType, readFilter, onUnreadCountsChange]
  );

  // ── Page-view log on mount ──────────────────────────────────────────────────
  useEffect(() => {
    Log("frontend", "info", "page", "Dashboard page view");
  }, []);

  // ── Reload on filter/page change ────────────────────────────────────────────
  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  // ── Reset to page 1 when filters change ────────────────────────────────────
  useEffect(() => {
    setPage(1);
  }, [selectedType, readFilter, limit]);

  // ── Mark as read ────────────────────────────────────────────────────────────
  const handleMarkRead = useCallback(
    async (id: number) => {
      // Optimistic update
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === id ? { ...n, is_read: true, read_at: new Date().toISOString() } : n
        )
      );
      await markAsRead(id);
      await Log("frontend", "info", "component", `Notification ${id} marked as read`);
      // Refresh unread counts
      loadNotifications(true);
    },
    [loadNotifications]
  );

  // ── Mark all visible as read ────────────────────────────────────────────────
  const handleMarkAllRead = useCallback(async () => {
    const unread = notifications.filter((n) => !n.is_read);
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    await Promise.all(unread.map((n) => markAsRead(n.id)));
    await Log(
      "frontend",
      "info",
      "component",
      `Bulk marked ${unread.length} notifications as read`
    );
    loadNotifications(true);
  }, [notifications, loadNotifications]);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <Box sx={{ flexGrow: 1, p: 3, minHeight: "100vh", bgcolor: "background.default" }}>
      {/* Header */}
      <Box
        sx={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          mb: 3,
          flexWrap: "wrap",
          gap: 2,
        }}
      >
        <Box>
          <Typography variant="h4" fontWeight={800}>
            {selectedType === "all" ? "All Notifications" : `${selectedType} Notifications`}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {loading
              ? "Loading…"
              : `${totalRecords} notification${totalRecords !== 1 ? "s" : ""}${
                  unreadCount > 0 ? ` · ${unreadCount} unread on this page` : ""
                }`}
          </Typography>
        </Box>

        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
          {unreadCount > 0 && (
            <Button
              size="small"
              variant="outlined"
              startIcon={<DoneAllIcon />}
              onClick={handleMarkAllRead}
              sx={{
                borderColor: "rgba(108,99,255,0.4)",
                color: "primary.light",
                "&:hover": { borderColor: "primary.main", bgcolor: "rgba(108,99,255,0.1)" },
              }}
            >
              Mark all read
            </Button>
          )}
          <Tooltip title="Refresh">
            <Button
              size="small"
              variant="outlined"
              onClick={() => loadNotifications(true)}
              disabled={refreshing}
              startIcon={
                refreshing ? <CircularProgress size={14} color="inherit" /> : <RefreshIcon />
              }
              sx={{
                borderColor: "rgba(108,99,255,0.4)",
                color: "text.secondary",
                minWidth: 36,
              }}
            >
              {refreshing ? "…" : "Refresh"}
            </Button>
          </Tooltip>
        </Stack>
      </Box>

      {/* Filters bar */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 2,
          mb: 2,
          p: 1.5,
          borderRadius: 2,
          bgcolor: "background.paper",
          border: "1px solid rgba(108,99,255,0.12)",
          flexWrap: "wrap",
        }}
      >
        <FilterListIcon sx={{ color: "text.secondary", fontSize: 20 }} />

        <ToggleButtonGroup
          value={readFilter}
          exclusive
          onChange={(_, val) => val && setReadFilter(val as ReadFilter)}
          size="small"
          sx={{
            "& .MuiToggleButton-root": {
              border: "1px solid rgba(108,99,255,0.2)",
              color: "text.secondary",
              fontSize: "0.78rem",
              px: 1.5,
              py: 0.5,
              "&.Mui-selected": {
                bgcolor: "rgba(108,99,255,0.2)",
                color: "primary.light",
              },
            },
          }}
        >
          <ToggleButton value="all">All</ToggleButton>
          <ToggleButton value="unread">Unread</ToggleButton>
          <ToggleButton value="read">Read</ToggleButton>
        </ToggleButtonGroup>

        <Divider orientation="vertical" flexItem sx={{ borderColor: "rgba(108,99,255,0.15)" }} />

        <FormControl size="small" sx={{ minWidth: 90 }}>
          <InputLabel sx={{ fontSize: "0.8rem" }}>Per page</InputLabel>
          <Select
            value={limit}
            label="Per page"
            onChange={(e) => setLimit(Number(e.target.value))}
            sx={{ fontSize: "0.8rem" }}
          >
            {LIMIT_OPTIONS.map((o) => (
              <MenuItem key={o} value={o}>
                {o}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Box>

      {/* Error state */}
      {error && (
        <Alert
          severity="error"
          onClose={() => setError(null)}
          sx={{ mb: 2, borderRadius: 2 }}
        >
          {error}
        </Alert>
      )}

      {/* Loading skeletons */}
      {loading &&
        Array.from({ length: 5 }).map((_, i) => (
          <Box key={i} sx={{ mb: 1.5 }}>
            <Skeleton
              variant="rounded"
              height={72}
              animation="wave"
              sx={{ bgcolor: "rgba(255,255,255,0.04)" }}
            />
          </Box>
        ))}

      {/* Empty state */}
      {!loading && notifications.length === 0 && (
        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            py: 10,
            gap: 2,
          }}
        >
          <Box
            sx={{
              width: 72,
              height: 72,
              borderRadius: "50%",
              bgcolor: "rgba(108,99,255,0.1)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <NotificationsNoneIcon sx={{ fontSize: 36, color: "primary.main" }} />
          </Box>
          <Typography variant="h6" color="text.secondary" fontWeight={600}>
            No notifications here
          </Typography>
          <Typography variant="body2" color="text.secondary">
            You are all caught up!
          </Typography>
        </Box>
      )}

      {/* Notification list */}
      {!loading &&
        notifications.map((n) => (
          <NotificationCard key={n.id} notification={n} onMarkRead={handleMarkRead} />
        ))}

      {/* Pagination */}
      {!loading && totalPages > 1 && (
        <Box sx={{ display: "flex", justifyContent: "center", mt: 3 }}>
          <Pagination
            count={totalPages}
            page={page}
            onChange={(_, val) => setPage(val)}
            color="primary"
            shape="rounded"
            sx={{
              "& .MuiPaginationItem-root": {
                color: "text.secondary",
                "&.Mui-selected": {
                  bgcolor: "primary.main",
                  color: "#fff",
                },
              },
            }}
          />
        </Box>
      )}
    </Box>
  );
}
