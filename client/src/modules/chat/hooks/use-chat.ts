import { useEffect, useState } from 'react';
import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ChatMessage } from '@/types';
import { unwrap } from '@/lib/api';
import { getChatJobStatus, loadChatHistory, sendChatMessage } from '@/modules/chat/api';

export const chatKey = (projectId: string) => ['project', projectId, 'chat'] as const;

const POLL_MS = 1200;
const isDone = (state?: string) => state === 'completed' || state === 'failed';

export function useChat(projectId: string) {
  const queryClient = useQueryClient();
  const history = useQuery({ queryKey: chatKey(projectId), queryFn: () => unwrap(loadChatHistory(projectId)) });
  const [isSending, setIsSending] = useState(false);
  // The AI reply is written by the AI worker; each sent message polls its own job, as before.
  const [pendingJobIds, setPendingJobIds] = useState<string[]>([]);

  const jobs = useQueries({
    queries: pendingJobIds.map((jobId) => ({
      queryKey: ['project', projectId, 'chat-job', jobId],
      queryFn: () => getChatJobStatus(projectId, jobId),
      // Stops on completed/failed, and when the chat unmounts.
      refetchInterval: (query: { state: { data?: Awaited<ReturnType<typeof getChatJobStatus>> } }) =>
        isDone(query.state.data?.data?.state) ? false : POLL_MS,
    })),
  });

  const finishedJobIds = pendingJobIds.filter((_, i) => isDone(jobs[i]?.data?.data?.state));
  const finishedKey = finishedJobIds.join(',');
  useEffect(() => {
    if (!finishedKey) return;
    const finished = finishedKey.split(',');
    // The reply (or the failure) is in the database now: reload the conversation.
    setPendingJobIds((ids) => ids.filter((id) => !finished.includes(id)));
    void queryClient.invalidateQueries({ queryKey: chatKey(projectId) });
  }, [finishedKey, projectId, queryClient]);

  const addMessage = (message: ChatMessage) =>
    queryClient.setQueryData<ChatMessage[]>(chatKey(projectId), (old = []) =>
      old.some((m) => m.id === message.id) ? old : [...old, message],
    );

  const sendMessage = async (content: string) => {
    // Add user message immediately
    addMessage({ id: crypto.randomUUID(), role: 'user', content, timestamp: new Date() });

    // Send to API and get the "being generated" placeholder back
    setIsSending(true);
    const result = await sendChatMessage(projectId, content).finally(() => setIsSending(false));

    if (result.data) {
      addMessage(result.data);
      setPendingJobIds((ids) => [...ids, result.data!.id]);
    }
  };

  return { messages: history.data ?? [], sendMessage, isLoading: history.isPending || isSending };
}
