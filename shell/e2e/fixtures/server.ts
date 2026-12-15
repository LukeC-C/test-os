// A local HTTP server for e2e pages. /a sets a persistent cookie, /redirect?to=URL answers 302 to URL;
// any other path is a plain page.
import http from 'node:http';
import type { AddressInfo } from 'node:net';

export interface Fixture {
  url: string;
  close(): Promise<void>;
}

const page = (title: string, body = '') => `<!doctype html><title>${title}</title><body><h1>${title}</h1>${body}</body>`;

export async function startFixture(): Promise<Fixture> {
  const server = http.createServer((req, res) => {
    const path = (req.url ?? '/').split('?')[0];
    if (path === '/redirect') {
      const to = new URL(req.url ?? '/', 'http://x').searchParams.get('to') ?? '/';
      res.writeHead(302, { location: to });
      return void res.end();
    }
    const headers: Record<string, string> = { 'content-type': 'text/html; charset=utf-8' };
    if (path === '/a') headers['set-cookie'] = 'k=1; Max-Age=86400; Path=/';
    if (path === '/file.txt') {
      res.writeHead(200, { 'content-type': 'text/plain', 'content-disposition': 'attachment; filename="file.txt"' });
      return void res.end('fixture download');
    }
    res.writeHead(200, headers);
    if (path === '/links') {
      return void res.end(page('links', '<a id="blank" href="/b" target="_blank">new tab</a> <a id="dl" href="/file.txt">download</a>'));
    }
    res.end(page(`page ${path}`));
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${port}`,
    close: () => new Promise((r) => server.close(() => r())),
  };
}
