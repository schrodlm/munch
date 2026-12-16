// Every page is built to a static file; there is no server (docs/adr/0001).
export const prerender = true;
// Every page becomes a folder with an index.html, which any static host serves the same way.
export const trailingSlash = 'always';
