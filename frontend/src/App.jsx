import React, { useState, useEffect } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
} from "react-router-dom";
import { Box, CircularProgress, Typography } from "@mui/material";
import FirebaseLogin from "./pages/FirebaseLogin";
import Dashboard from "./pages/Dashboard";
import Trash from "./pages/Trash";
import Favorites from "./pages/Favorites";
import Albums from "./pages/Albums";
import Settings from "./pages/Settings";
import Setup from "./pages/Setup";

const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem("token");
  return token ? children : <Navigate to="/login" />;
};

const SetupGuard = ({ children, setupCompleted }) => {
  const location = useLocation();

  // Allow access to setup page
  if (location.pathname === "/setup") {
    return children;
  }

  // If setup not completed, redirect to setup
  if (!setupCompleted) {
    return <Navigate to="/setup" replace />;
  }

  return children;
};

function AppRoutes() {
  const [setupStatus, setSetupStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkSetupStatus();
  }, []);

  const checkSetupStatus = async () => {
    try {
      const response = await fetch('/api/config/status');
      if (response.ok) {
        const data = await response.json();
        setSetupStatus(data);
      } else {
        // If status check fails, assume setup not completed
        setSetupStatus({ setupCompleted: false });
      }
    } catch (error) {
      console.error('Failed to check setup status:', error);
      // If error, assume setup not completed
      setSetupStatus({ setupCompleted: false });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
          gap: 2
        }}
      >
        <CircularProgress />
        <Typography>Loading HomeVault...</Typography>
      </Box>
    );
  }

  return (
    <SetupGuard setupCompleted={setupStatus?.setupCompleted}>
      <Routes>
        <Route path="/setup" element={<Setup onComplete={() => setSetupStatus({ setupCompleted: true })} />} />
        <Route path="/login" element={<FirebaseLogin />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/favorites"
          element={
            <ProtectedRoute>
              <Favorites />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/trash"
          element={
            <ProtectedRoute>
              <Trash />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/albums"
          element={
            <ProtectedRoute>
              <Albums />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/settings"
          element={
            <ProtectedRoute>
              <Settings />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    </SetupGuard>
  );
}

function App() {
  return (
    <Router>
      <AppRoutes />
    </Router>
  );
}

export default App;
