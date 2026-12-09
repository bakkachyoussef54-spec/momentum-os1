import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter";
import App from "./App";
import { StoreProvider } from "./lib/store";
import { ThemeProvider } from "./lib/theme";
import { CelebrationProvider } from "./components/Celebrate";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
      <StoreProvider>
        <CelebrationProvider>
          <App />
        </CelebrationProvider>
      </StoreProvider>
    </ThemeProvider>
  </StrictMode>,
);
