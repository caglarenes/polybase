// SPA mode for web + Capacitor: no server rendering, no prerendering.
// adapter-static writes a single fallback page (build/index.html) that boots every route on the client.
export const ssr = false;
export const prerender = false;
