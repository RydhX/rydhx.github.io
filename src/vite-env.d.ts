/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_COMMISSION_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
