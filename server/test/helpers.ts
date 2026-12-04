import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import superjson from 'superjson';
import { createApp } from '@/app';

/** Starts the real Express app on a random port. */
export async function startApp(): Promise<{ url: string; close: () => Promise<void> }> {
  const server: Server = await new Promise((resolve) => {
    const s = createApp().listen(0, () => resolve(s));
  });
  const { port } = server.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${port}`,
    close: () => new Promise((resolve) => server.close(() => resolve())),
  };
}

export async function call(url: string, method: string, body?: unknown) {
  const res = await fetch(url, {
    method,
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = await res.json();
  return { status: res.status, body: superjson.deserialize<{ success: boolean; data?: unknown; error?: string }>(json) };
}
