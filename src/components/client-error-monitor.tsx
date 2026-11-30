"use client";

import { useEffect } from "react";

type ClientErrorReport = {
  type: string;
  message: string;
  page: string;
  timestamp: string;
  userAgent: string;
  resource?: string;
};

export default function ClientErrorMonitor() {
  useEffect(() => {
    const reported = new Set<string>();

    function report(error: ClientErrorReport) {
      const key = `${error.type}:${error.message}:${error.resource ?? ""}`;

      if (reported.has(key)) return;
      reported.add(key);

      const payload = JSON.stringify(error);

      if (payload.length > 5000) return;

      void fetch("/api/client-errors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
      }).catch(() => {
        // Monitoring must never interrupt the website.
      });
    }

    function handleResourceError(event: Event) {
      const target = event.target;

      if (target instanceof HTMLLinkElement &&
          target.rel.toLowerCase() === "stylesheet") {
        report({
          type: "stylesheet-load-error",
          message: "Stylesheet failed to load",
          resource: target.href,
          page: window.location.pathname,
          timestamp: new Date().toISOString(),
          userAgent: navigator.userAgent,
        });
      }

      if (target instanceof HTMLScriptElement) {
        report({
          type: "script-load-error",
          message: "Script failed to load",
          resource: target.src,
          page: window.location.pathname,
          timestamp: new Date().toISOString(),
          userAgent: navigator.userAgent,
        });
      }
    }

    function handleJavaScriptError(event: ErrorEvent) {
      report({
        type: "javascript-error",
        message: (event.message || "Unknown JavaScript error").slice(0, 500),
        resource: event.filename?.slice(0, 500),
        page: window.location.pathname,
        timestamp: new Date().toISOString(),
        userAgent: navigator.userAgent,
      });
    }

    function handlePromiseError(event: PromiseRejectionEvent) {
      report({
        type: "unhandled-promise-error",
        message: String(event.reason ?? "Unknown promise error").slice(0, 500),
        page: window.location.pathname,
        timestamp: new Date().toISOString(),
        userAgent: navigator.userAgent,
      });
    }

    window.addEventListener("error", handleResourceError, true);
    window.addEventListener("error", handleJavaScriptError);
    window.addEventListener("unhandledrejection", handlePromiseError);

    return () => {
      window.removeEventListener("error", handleResourceError, true);
      window.removeEventListener("error", handleJavaScriptError);
      window.removeEventListener("unhandledrejection", handlePromiseError);
    };
  }, []);

  return null;
}
