import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useActor } from './useActor';
import type { RdspHistory } from '../backend';

export function useGetEquationHistory() {
  const { actor, isFetching } = useActor();

  return useQuery<RdspHistory[]>({
    queryKey: ['equationHistory'],
    queryFn: async () => {
      if (!actor) return [];
      const history = await actor.getEquationHistory();
      return [...history].reverse();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useSaveGraphedEquation() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (equation: string) => {
      if (!actor) throw new Error('Actor not initialized');
      await actor.saveGraphedEquation(equation);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['equationHistory'] });
    },
  });
}
