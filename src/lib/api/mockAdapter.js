// Importing a session key must not eagerly evaluate the demo database/fixtures.
export const SESSION_KEY = "sketchtale.session.v1";

export async function mockRequest(options) {
  const server = await import("../../mocks/mockServer");
  // Navigation may have cancelled the request while loading the demo chunk.
  if (options.signal?.aborted) throw Object.assign(new Error("Request cancelled."), { name: "AbortError" });
  return server.mockRequest(options);
}
