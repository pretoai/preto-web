import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { PostHogProvider } from "posthog-js/react";
import "./index.css";
import App from "./App.tsx";
import { AppWrapper } from "./components/common/PageMeta.tsx";
import { initPostHog, posthog } from "./lib/analytics/posthog";
import { initSentry } from "./lib/sentry";

initSentry();
initPostHog();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <PostHogProvider client={posthog}>
      <AppWrapper>
        <App />
      </AppWrapper>
    </PostHogProvider>
  </StrictMode>
);
