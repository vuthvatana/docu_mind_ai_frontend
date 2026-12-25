import { lazy } from "react";
import { Navigate, Route, Routes } from "react-router-dom";

import AppLayout from "./components/layout/AppLayout";
import ChatPage from "./pages/ChatPage";

const DashboardPage = lazy(() => import("./pages/DashboardPage"));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));
const ToolsPage = lazy(() => import("./pages/ToolsPage"));

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<ChatPage />} />
        {/* A saved conversation. AppLayout reads the id from the URL and loads it. */}
        <Route path="c/:conversationId" element={<ChatPage />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="tools" element={<ToolsPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
