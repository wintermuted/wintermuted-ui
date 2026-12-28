export async function listenTestServer(server) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await server.listen();
    } catch (error) {
      // Vite probes and releases port 0 before binding, so parallel tests can win the port.
      if (
        server.config.server.port !== 0 ||
        !(error instanceof Error) ||
        !/^Port \d+ is already in use$/.test(error.message) ||
        attempt === 3
      )
        throw error;
      server.config.logger.warn(
        `Ephemeral test server collision; retrying startup (${attempt}/2).`,
      );
    }
  }
}
