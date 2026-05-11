"use client";

import React, { useState, useCallback } from "react";
import { Box } from "@mui/material";
import Sidebar from "../components/Sidebar";
import MainPanel from "../components/MainPanel";
import { NotificationType } from "../lib/api";

export default function DashboardPage() {
  const [selectedType, setSelectedType] = useState<NotificationType>("all");
  const [unreadCounts, setUnreadCounts] = useState<Record<string, number>>({});

  const handleUnreadCountsChange = useCallback(
    (counts: Record<string, number>) => {
      setUnreadCounts(counts);
    },
    []
  );

  return (
    <Box
      id="dashboard-root"
      sx={{
        display: "flex",
        minHeight: "100vh",
        bgcolor: "background.default",
      }}
    >
      {/* Left sidebar */}
      <Sidebar
        selectedType={selectedType}
        onTypeChange={setSelectedType}
        unreadCounts={unreadCounts}
      />

      {/* Main content area */}
      <MainPanel
        selectedType={selectedType}
        onUnreadCountsChange={handleUnreadCountsChange}
      />
    </Box>
  );
}
