import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // A refetch on focus would reset the client-only card order inside a Kanban column.
      refetchOnWindowFocus: false,
      retry: false,
    },
    mutations: { retry: false },
  },
});

export const sessionKey = ['me'] as const;
