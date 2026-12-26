/**
 * Centralized access to Vite environment variables.
 * Import from `@/config/env` instead of reading `import.meta.env` directly.
 */
export const env = {
  appName: import.meta.env.VITE_APP_NAME || 'FreshCart',
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || '/api',
  enableAiAssistant: import.meta.env.VITE_ENABLE_AI_ASSISTANT !== 'false',
  isDev: import.meta.env.DEV,
  isProd: import.meta.env.PROD,
} as const;
