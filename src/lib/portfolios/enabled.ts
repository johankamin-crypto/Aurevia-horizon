import "server-only";
export function portfoliosEnabled(): boolean {
  return process.env.PORTFOLIOS_ENABLED === "true";
}
