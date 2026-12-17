// Next embeds the configured basePath at build time, including the one injected by configure-pages.
const basePath = process.env.__NEXT_ROUTER_BASEPATH || '';

export function publicUrl(path: string): string {
  return path.startsWith('/') && !path.startsWith('//') ? basePath + path : path;
}
