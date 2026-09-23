/// <reference types="vite/client" />

/**
 * Vite hands every VITE_ variable over as a string - there are no numbers and no booleans here,
 * which is why timeouts are parsed and flags go through envHelper.isEnabled.
 */
interface ImportMetaEnv {
  readonly VITE_APP_ENVIRONMENT: string;
  readonly VITE_BASE_URL: string;
  readonly VITE_API_VERSION: string;
  readonly VITE_TIMEOUT: string;
  readonly VITE_JWT_TOKEN_KEY: string;
  readonly VITE_NOTIFICATIONS_ENABLED: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
