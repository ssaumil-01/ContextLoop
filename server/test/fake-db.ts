// Kept apart from helpers.ts: it is imported inside vi.mock factories, so it must not import the app.
/**
 * Minimal drizzle stand-in: every builder method returns the chain, and awaiting it
 * yields the result for that query kind.
 */
export function fakeDb(results: { select?: () => unknown; insert?: () => unknown; update?: () => unknown }) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- a Proxy that stands in for any drizzle builder
  const chain = (result: () => unknown): any =>
    new Proxy(function () {}, {
      get: (_target, prop) =>
        prop === 'then'
          ? (resolve: (v: unknown) => unknown, reject: (e: unknown) => unknown) =>
              Promise.resolve().then(result).then(resolve, reject)
          : () => chain(result),
    });
  return {
    select: () => chain(results.select ?? (() => [])),
    insert: () => chain(results.insert ?? (() => [])),
    update: () => chain(results.update ?? (() => [])),
  };
}
