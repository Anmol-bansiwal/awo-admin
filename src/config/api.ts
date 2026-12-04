/**
 * API configuration constants.
 * Defaults to an empty string so relative `/api/...` paths route through the Vite dev proxy
 * locally (see `vite.config.ts`) and Vercel rewrites in production (see `vercel.json`).
 */
export const API_CONFIG = {
  BASE_URL: import.meta.env.VITE_API_BASE_URL || '',
};