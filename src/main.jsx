import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import MiningDashboard from "./MiningDashboard";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <MiningDashboard />
  </StrictMode>
);
