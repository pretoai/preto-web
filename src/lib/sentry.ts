import * as Sentry from "@sentry/react";

export function initSentry() {
  Sentry.init({
    dsn: "https://4847abbcecd522608c828e926533c374@o4511081174466560.ingest.us.sentry.io/4511089642897408",
    environment: import.meta.env.MODE,
    release: "preto-web@0.0.1",
    sendDefaultPii: true,
    ignoreErrors: [
      // Browser extension noise — not app errors
      /Object Not Found Matching Id/,
      "Non-Error promise rejection captured",
    ],
    integrations: [
      Sentry.browserTracingIntegration(),
      Sentry.replayIntegration(),
    ],
    tracesSampleRate: import.meta.env.PROD ? 0.1 : 1.0,
    replaysSessionSampleRate: 0.0,
    replaysOnErrorSampleRate: 1.0,
  });
}

export { Sentry };
