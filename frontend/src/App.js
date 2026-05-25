import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import Login from "./pages/Login";
import Register from "./pages/Register";
import DesktopShell from "./components/DesktopShell";
import Plants from "./pages/Plants";
import Factories from "./pages/Factories";
import Market from "./pages/Market";
import Stats from "./pages/Stats";
import Notifications from "./pages/Notifications";
import Trading from "./pages/Trading";
import MapPage from "./pages/MapPage";
import "./App.css";

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-[#050505]">
        <div className="text-[#00FF66] font-mono text-sm tracking-[0.3em] pulse-dot">LOADING_OS...</div>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function PublicRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) return <Navigate to="/app/plants" replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          theme="dark"
          position="top-right"
          toastOptions={{
            style: {
              background: "#000",
              border: "1px solid rgba(0,255,102,0.3)",
              color: "#fff",
              fontFamily: "JetBrains Mono, monospace",
              borderRadius: "2px",
            },
          }}
        />
        <Routes>
          <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
          <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
          <Route path="/app" element={<ProtectedRoute><DesktopShell /></ProtectedRoute>}>
            <Route index element={<Navigate to="plants" replace />} />
            <Route path="plants" element={<Plants />} />
            <Route path="factories" element={<Factories />} />
            <Route path="market" element={<Market />} />
            <Route path="stats" element={<Stats />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="trading" element={<Trading />} />
            <Route path="map" element={<MapPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/app/plants" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
