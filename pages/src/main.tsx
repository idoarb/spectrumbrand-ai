import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../../src/styles.css";
import { SpectrumApp } from "@/components/spectrum-app";
import { offlineWriters } from "@/lib/offline-writer";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <SpectrumApp writers={offlineWriters} />
  </StrictMode>,
);
