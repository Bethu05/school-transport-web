export function getOdooLoginUrl(value: string | undefined): string | null {
  if (!value?.trim()) return null;

  try {
    const url = new URL(value.trim());
    const localHttp =
      url.protocol === "http:" &&
      (url.hostname === "localhost" || url.hostname === "127.0.0.1");
    if (
      (url.protocol !== "https:" && !localHttp) ||
      url.username ||
      url.password
    ) {
      return null;
    }

    const path = url.pathname.replace(/\/+$/, "");
    url.pathname = path.endsWith("/web/login") ? path : `${path}/web/login`;
    url.search = "";
    url.hash = "";
    return url.href;
  } catch {
    return null;
  }
}
