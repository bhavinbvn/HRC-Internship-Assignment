import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const baseSecurityHeaders = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
};

const previewSecurityHeaders = {
  ...baseSecurityHeaders,
  "Content-Security-Policy": [
      "default-src 'self'",
      "base-uri 'self'",
      "object-src 'none'",
      "frame-ancestors 'none'",
      "form-action 'self'",
      "img-src 'self' data:",
      "style-src 'self' 'unsafe-inline'",
      "script-src 'self'",
      "connect-src 'self'",
  ].join("; "),
};

export default defineConfig({
  plugins: [react()],
  // Vite injects development scripts for HMR, so CSP is applied to preview only.
  server: { headers: baseSecurityHeaders },
  preview: { headers: previewSecurityHeaders },
});
