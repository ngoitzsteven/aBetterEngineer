// A tiny router: maps a method and a path pattern like /tasks/:id to a handler.

export function createRouter() {
  const routes = [];

  return {
    /** Registers a handler. Path segments starting with ":" are parameters. */
    add(method, pattern, handler) {
      const names = [];
      const regex = new RegExp(
        '^' + pattern.replace(/:(\w+)/g, (_, name) => (names.push(name), '([^/]+)')) + '/?$',
      );
      routes.push({ method, regex, names, handler });
    },

    /**
     * Finds the handler for a request.
     * Returns { handler, params }, or { allowed: [...] } when the path exists with other methods,
     * or null when no route has this path.
     */
    match(method, pathname) {
      const allowed = [];
      for (const route of routes) {
        const m = route.regex.exec(pathname);
        if (!m) continue;
        if (route.method !== method) {
          allowed.push(route.method);
          continue;
        }
        const params = Object.fromEntries(route.names.map((name, i) => [name, decodeURIComponent(m[i + 1])]));
        return { handler: route.handler, params };
      }
      return allowed.length ? { allowed } : null;
    },
  };
}
