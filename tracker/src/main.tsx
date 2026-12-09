import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter";
import App from "./App";
import { StoreProvider } from "./lib/store";
import { ThemeProvider } from "./lib/theme";
import { CelebrationProvider } from "./components/Celebrate";
import Onboarding from "./components/Onboarding";
import { registerServiceWorker } from "./lib/pwa";
import "./styles.css";

registerServiceWorker();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
      <StoreProvider>
        <CelebrationProvider>
          <App />
          <Onboarding />
        </CelebrationProvider>
      </StoreProvider>
    </ThemeProvider>
  </StrictMode>,
);
