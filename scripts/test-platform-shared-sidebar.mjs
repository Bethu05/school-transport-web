import fs from "node:fs";
import assert from "node:assert/strict";
import Module from "node:module";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

let failed = false;

function check(condition, message) {
  if (condition) {
    console.log(`✓ ${message}`);
    return;
  }

  console.error(`✗ ${message}`);
  failed = true;
}

const sidebar = fs.readFileSync("src/super-admin/PlatformSidebar.tsx", "utf8");

const mobileNavigation = fs.readFileSync(
  "src/super-admin/PlatformMobileNavigation.tsx",
  "utf8",
);

const superAdmin = fs.readFileSync(
  "src/super-admin/SuperAdminPage.tsx",
  "utf8",
);

const limitedRole = fs.readFileSync(
  "src/super-admin/PlatformLimitedRolePage.tsx",
  "utf8",
);

const permissions = fs.readFileSync("src/auth/platform-permissions.ts", "utf8");
const code = ts.transpileModule(
  fs.readFileSync("src/super-admin/odooUrl.ts", "utf8"),
  { compilerOptions: { module: ts.ModuleKind.ESNext } },
).outputText;
const { getOdooLoginUrl } = await import(
  `data:text/javascript;base64,${Buffer.from(code).toString("base64")}`
);

assert.equal(getOdooLoginUrl("https://demo-erp.sirb-labs.co.ke/"), "https://demo-erp.sirb-labs.co.ke/web/login");
assert.equal(getOdooLoginUrl("https://trial.example.test/web/login"), "https://trial.example.test/web/login");
assert.equal(getOdooLoginUrl("http://localhost:8069"), "http://localhost:8069/web/login");
assert.equal(getOdooLoginUrl("javascript:alert(1)"), null);
assert.equal(getOdooLoginUrl("http://example.test"), null);
assert.equal(getOdooLoginUrl("https://user:password@example.test"), null);
assert.equal(getOdooLoginUrl(undefined), null);

async function renderSidebar(odooUrl, mobile) {
  const source = sidebar.replace(
    "import.meta.env.VITE_ODOO_URL",
    JSON.stringify(odooUrl),
  );
  const compiledSource = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const compiled = new Module(`${process.cwd()}/scripts/sidebar-test.cjs`);
  compiled.filename = `${process.cwd()}/scripts/sidebar-test.cjs`;
  compiled.paths = Module._nodeModulePaths(`${process.cwd()}/scripts`);
  const originalRequire = compiled.require.bind(compiled);
  compiled.require = (id) =>
    id === "./odooUrl" ? { getOdooLoginUrl } : originalRequire(id);
  compiled._compile(compiledSource, compiled.filename);
  return renderToStaticMarkup(
    React.createElement(compiled.exports.PlatformSidebar, {
      items: [],
      activeLabel: null,
      onSelect() {},
      onLogout() {},
      mobile,
    }),
  );
}

for (const mobile of [false, true]) {
  const markup = await renderSidebar("https://demo-erp.sirb-labs.co.ke", mobile);
  assert.match(markup, /href="https:\/\/demo-erp\.sirb-labs\.co\.ke\/web\/login"/);
  assert.match(markup, /target="_blank"/);
  assert.match(markup, /rel="noopener noreferrer"/);
  assert.match(markup, /Access Odoo ERP/);
}
assert.match(await renderSidebar("", false), /Odoo ERP URL is not configured or is invalid/);

console.log("");
console.log("Platform shared navigation checkpoint");
console.log("-------------------------------------");

check(
  sidebar.includes("export function PlatformSidebar"),
  "shared PlatformSidebar component exists",
);

check(
  sidebar.includes("items: readonly PlatformSidebarItem[]"),
  "shared sidebar receives navigation items",
);

check(
  sidebar.includes("activeLabel"),
  "shared sidebar supports active navigation state",
);

check(
  sidebar.includes("userEmail"),
  "shared sidebar displays authenticated platform identity",
);

check(
  sidebar.includes("onLogout"),
  "shared sidebar exposes common logout behaviour",
);

check(
  sidebar.includes("mobile?: boolean"),
  "shared sidebar supports mobile rendering",
);

check(
  sidebar.includes('href={odooLoginUrl}') &&
    sidebar.includes('target="_blank"') &&
    sidebar.includes('rel="noopener noreferrer"') &&
    sidebar.includes("Access Odoo ERP"),
  "shared sidebar provides a safe external Odoo login link",
);

check(
  mobileNavigation.includes("export function PlatformMobileNavigation"),
  "shared Platform mobile navigation component exists",
);

check(
  mobileNavigation.includes("<Drawer") &&
    mobileNavigation.includes("<PlatformSidebar") &&
    mobileNavigation.includes("<MenuRounded"),
  "mobile navigation reuses the canonical Platform sidebar",
);

check(
  mobileNavigation.includes('"55vw"') &&
    mobileNavigation.includes('"60dvh"') &&
    mobileNavigation.includes("rgba(45, 212, 191"),
  "mobile navigation uses compact translucent teal-glass card",
);

check(
  superAdmin.includes('from "./PlatformMobileNavigation"') &&
    superAdmin.includes("<PlatformMobileNavigation"),
  "Super Admin renders shared mobile navigation",
);

check(
  limitedRole.includes('from "./PlatformMobileNavigation"') &&
    limitedRole.includes("<PlatformMobileNavigation"),
  "limited Platform roles render shared mobile navigation",
);

check(
  limitedRole.includes("platformPermissions") &&
    limitedRole.includes("hasFrontendPlatformPermission"),
  "limited Platform navigation remains permission-derived",
);

check(
  permissions.includes("ONBOARDING_READ_ALL") &&
    permissions.includes("SCHOOL_READ_ALL") &&
    permissions.includes("FINANCE_READ"),
  "frontend Platform permission catalogue covers control-plane domains",
);

check(
  !sidebar.includes("isSuperAdmin") &&
    !sidebar.includes("executive_sales") &&
    !sidebar.includes("assistant_platform_admin"),
  "shared navigation contains no hard-coded Platform role authorization",
);

if (failed) {
  console.error("");
  console.error("PLATFORM SHARED NAVIGATION CHECKPOINT FAILED");
  process.exit(1);
}

console.log("");
console.log("PLATFORM SHARED NAVIGATION CHECKPOINT PASSED");
