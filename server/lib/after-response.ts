import { getRequestContext } from './request-context';

/**
 * `after()`: run work once the response has been sent.
 * Errors are caught and logged so they can never affect the response.
 */
export function after(task: () => unknown): void {
  const run = () => {
    Promise.resolve()
      .then(task)
      .catch((error) => console.error('Background task failed:', error));
  };

  const res = getRequestContext()?.res;
  // 'close' fires after the response finishes, and also when the client disconnects.
  if (res && !res.writableFinished) res.once('close', run);
  else setImmediate(run);
}
