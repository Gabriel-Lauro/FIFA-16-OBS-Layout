/** Mesmo valor do basePath em next.config.ts, para os endereços que o Next não completa sozinho. */
export const BASE = "/fifa";

/** Endereço público do site. Atrás do nginx, request.url mostra o endereço interno; por isso SITE_URL vem antes. */
export function siteOrigin(request: Request): string {
  const fixo = process.env.SITE_URL?.trim();
  if (fixo && process.env.NODE_ENV === "production") return fixo.replace(/\/+$/, "");
  return new URL(request.url).origin;
}
