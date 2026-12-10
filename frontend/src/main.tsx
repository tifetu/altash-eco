import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import "./index.css";
import "./ui-motion.css";
import AmazonStore from "./store/AmazonStore.tsx";
import AdminDashboard from "./admin/AdminDashboard.tsx";
import AuthLinkPage from "./store/components/AuthLinkPage.tsx";
import NotFoundPage from "./store/components/NotFoundPage.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<AmazonStore />} />
        <Route path="/products/:slug" element={<AmazonStore />} />
        <Route path="/admin/*" element={<AdminDashboard />} />
        <Route path="/verify-email" element={<AuthLinkPage />} />
        <Route path="/reset-password" element={<AuthLinkPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
