import { saveChatMessage } from '@/core/db/queries';

export const QUEUE_FAILED_REPLY = 'I could not queue a response right now. Please try again in a moment.';
export const AI_FAILED_REPLY = 'Sorry, I could not generate a response right now. Please try again in a moment.';

/** Stores an assistant message that explains a failure, so the chat shows it (with error metrics). */
export async function saveFailureReply(projectId: string, prompt: string, reply: string, error: unknown) {
  return saveChatMessage({
    projectId,
    userId: null,
    role: 'assistant',
    content: reply,
    metrics: {
      provider: (process.env.AI_PROVIDER || 'openai').toLowerCase(),
      model: process.env.AI_CHAT_MODEL || 'unknown',
      prompt,
      response: reply,
      latencyMs: 0,
      retryCount: 0,
      errorStatus: true,
      errorMessage: error instanceof Error ? error.message : String(error),
    },
  });
}
