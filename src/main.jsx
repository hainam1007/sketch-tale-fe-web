import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/fonts.css";
import "./styles/tokens.css";
import "./styles/global.css";
import App from "./app/App.jsx";
import "./styles/dropdowns.css";
import "./styles/button-interactions.css";
import { installChunkRecovery } from "./app/router/chunkRecovery";

installChunkRecovery();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
