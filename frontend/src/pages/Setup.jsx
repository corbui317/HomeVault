import React from "react";
import { useNavigate } from "react-router-dom";
import { Box, Typography } from "@mui/material";
import EnvConfigWizard from "../components/EnvConfigWizard";

export default function Setup() {
  const navigate = useNavigate();

  const handleComplete = () => {
    navigate("/login");
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        background: "#181c20",
        color: "#fff",
        py: 4,
        px: 2,
      }}
    >
      <Typography variant="h4" align="center" sx={{ mb: 1 }}>
        HomeVault Setup
      </Typography>
      <Typography variant="body1" align="center" sx={{ mb: 4, color: "#aaa" }}>
        Configure your server environment to get started.
      </Typography>
      <EnvConfigWizard onComplete={handleComplete} />
    </Box>
  );
}
