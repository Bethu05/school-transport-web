/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_DEFAULT_SCHOOL_SLUG?: string;
  readonly VITE_ODOO_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
