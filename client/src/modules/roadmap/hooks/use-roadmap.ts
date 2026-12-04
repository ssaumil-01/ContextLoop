import { useState, useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { ImplementationPlan, PlanSection } from '@/types';
import {
  getImplementationPlan,
  getPlanVersionHistory,
  updateImplementationPlan,
  updatePlanSectionAction,
  regeneratePhaseWithAI,
  generatePlanWithAI,
  uploadPlan,
  refinePlanWithAI,
} from '@/modules/roadmap/api';

export function useRoadmap(projectId: string) {
  const queryClient = useQueryClient();
  // The plan and its history live in the Query cache. The page still triggers the loads itself
  // (loadPlan / loadHistory), so the queries never fetch on their own.
  const planKey = ['project', projectId, 'plan'] as const;
  const historyKey = ['project', projectId, 'plan-history'] as const;
  const { data: plan = null } = useQuery<ImplementationPlan | null>({ queryKey: planKey, queryFn: () => null, enabled: false });
  const { data: history = [] } = useQuery<ImplementationPlan[]>({ queryKey: historyKey, queryFn: () => [], enabled: false });
  const sections = (plan?.sections as PlanSection[] | undefined) ?? [];
  const setPlan = useCallback(
    (next: ImplementationPlan | null) => queryClient.setQueryData(['project', projectId, 'plan'], next),
    [queryClient, projectId],
  );
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isRefining, setIsRefining] = useState(false);
  const [regeneratingPhase, setRegeneratingPhase] = useState<number | null>(null);

  const loadPlan = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await getImplementationPlan(projectId);
      if (result.success && result.data) {
        setPlan(result.data);
      } else {
        setPlan(null);
      }
    } catch {
      setError('Failed to load plan');
    } finally {
      setIsLoading(false);
    }
  }, [projectId, setPlan]);

  const loadHistory = useCallback(async () => {
    try {
      const result = await getPlanVersionHistory(projectId);
      if (result.success && result.data) {
        queryClient.setQueryData(['project', projectId, 'plan-history'], result.data);
      }
    } catch {
      console.warn('Failed to load plan history');
    }
  }, [projectId, queryClient]);

  const saveFull = useCallback(
    async (content: string) => {
      setIsLoading(true);
      setError(null);
      try {
        const result = await updateImplementationPlan(projectId, content);
        if (result.success && result.data) {
          setPlan(result.data);
        } else {
          setError(result.error || 'Failed to save plan');
        }
      } catch {
        setError('Failed to save plan');
      } finally {
        setIsLoading(false);
      }
    },
    [projectId, setPlan]
  );

  const updateSection = useCallback(
    async (sectionId: string, content: string, items: string[]) => {
      if (!plan) return;
      try {
        const result = await updatePlanSectionAction(projectId, plan.id, sectionId, content, items);
        if (result.success && result.data) {
          setPlan(result.data);
        }
      } catch {
        setError('Failed to update section');
      }
    },
    [plan, projectId, setPlan]
  );

  const regeneratePhase = useCallback(
    async (phaseNumber: number, userPrompt?: string) => {
      setRegeneratingPhase(phaseNumber);
      setError(null);
      try {
        const result = await regeneratePhaseWithAI(projectId, phaseNumber, userPrompt);
        if (result.success && result.data) {
          setPlan(result.data);
        } else {
          setError(result.error || 'Failed to regenerate phase');
        }
      } catch {
        setError('Failed to regenerate phase');
      } finally {
        setRegeneratingPhase(null);
      }
    },
    [projectId, setPlan]
  );

  const generateNew = useCallback(
    async (details: {
      name: string;
      description?: string;
      techStack?: string[];
      userPrompt?: string;
    }) => {
      setIsGenerating(true);
      setError(null);
      try {
        const result = await generatePlanWithAI(projectId, details);
        if (result.success && result.data) {
          setPlan(result.data);
          return result.data;
        } else {
          setError(result.error || 'Failed to generate plan');
          return null;
        }
      } catch {
        setError('Failed to generate plan');
        return null;
      } finally {
        setIsGenerating(false);
      }
    },
    [projectId, setPlan]
  );

  const uploadNew = useCallback(
    async (content: string) => {
      setIsLoading(true);
      setError(null);
      try {
        const result = await uploadPlan(projectId, content);
        if (result.success && result.data) {
          setPlan(result.data);
          return result.data;
        } else {
          setError(result.error || 'Failed to upload plan');
          return null;
        }
      } catch {
        setError('Failed to upload plan');
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [projectId, setPlan]
  );

  const refinePlan = useCallback(
    async (userPrompt: string) => {
      setIsRefining(true);
      setError(null);
      try {
        const result = await refinePlanWithAI(projectId, userPrompt);
        if (result.success && result.data) {
          setPlan(result.data);
          return result.data;
        } else {
          setError(result.error || 'Failed to refine plan');
          return null;
        }
      } catch {
        setError('Failed to refine plan');
        return null;
      } finally {
        setIsRefining(false);
      }
    },
    [projectId, setPlan]
  );

  return {
    plan,
    sections,
    isLoading,
    error,
    history,
    isGenerating,
    isRefining,
    regeneratingPhase,
    loadPlan,
    loadHistory,
    saveFull,
    updateSection,
    regeneratePhase,
    generateNew,
    uploadNew,
    refinePlan,
  };
}
