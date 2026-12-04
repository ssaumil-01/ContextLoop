import { afterEach, describe, expect, it, vi } from 'vitest';
import { generateEmbedding } from './embedding';

function mockFetch() {
  const fetchMock = vi.fn(async () => new Response(JSON.stringify({ embedding: { values: [0.1, 0.2] } })));
  vi.stubGlobal('fetch', fetchMock);
  return () => JSON.parse((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
}

describe('generateEmbedding', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('asks Gemini for the Qdrant vector size (default 768)', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'test-key');
    vi.stubEnv('EMBEDDING_DIMENSIONS', '');
    const sentBody = mockFetch();
    await generateEmbedding('hello');
    expect(sentBody().outputDimensionality).toBe(768);
  });

  it('follows EMBEDDING_DIMENSIONS', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'test-key');
    vi.stubEnv('EMBEDDING_DIMENSIONS', '1536');
    const sentBody = mockFetch();
    await generateEmbedding('hello');
    expect(sentBody().outputDimensionality).toBe(1536);
  });
});
