import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api";

export function useAppData(enabled) {
  const [state, setState] = useState({
    score: null,
    streak: null,
    tasks: [],
    aiSuggestions: [],
    companies: [],
    analysis: null,
    motivation: "",
    loading: false,
    error: ""
  });

  const refresh = useCallback(async () => {
    if (!enabled) return;
    setState((current) => ({ ...current, loading: true, error: "" }));
    try {
      const [scoreData, streakData, tasksData, aiData, companiesData, analysisData, motivationData] =
        await Promise.all([
          api("/score"),
          api("/streak"),
          api("/tasks/today"),
          api("/tasks/ai-suggestions"),
          api("/companies"),
          api("/resume/analysis"),
          api("/motivation")
        ]);

      setState({
        score: scoreData.score,
        streak: streakData.streak,
        tasks: tasksData.tasks,
        aiSuggestions: aiData.suggestions,
        companies: companiesData.companies,
        analysis: analysisData.analysis,
        motivation: motivationData.message,
        loading: false,
        error: ""
      });
    } catch (error) {
      setState((current) => ({ ...current, loading: false, error: error.message }));
    }
  }, [enabled]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { state, refresh, setState };
}
