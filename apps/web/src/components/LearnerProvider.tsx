'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { DEFAULT_STATE, loadLearnerState, saveLearnerState, type LastLocation, type LearnerState, type RequestHistoryItem, type SavedRequest } from '@/lib/storage';

interface LearnerContextValue {
  state: LearnerState;
  markExerciseComplete: (exerciseId: string, moduleId: number) => void;
  markModuleComplete: (moduleId: number) => void;
  saveQuizScore: (moduleId: number, score: number, total: number) => void;
  toggleBookmark: (moduleId: number) => void;
  saveNote: (moduleId: number, text: string) => void;
  savePlaygroundRequest: (req: SavedRequest) => void;
  addHistoryItem: (item: RequestHistoryItem) => void;
  setEnvVar: (key: string, val: string) => void;
  setLearningMode: (mode: 'beginner' | 'developer' | 'architect') => void;
  setReducedMotion: (val: boolean) => void;
  setLastLocation: (loc: LastLocation) => void;
  resetProgress: () => void;
}

const LearnerContext = createContext<LearnerContextValue | null>(null);

export function LearnerProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<LearnerState>(DEFAULT_STATE);

  useEffect(() => {
    setState(loadLearnerState());
  }, []);

  const update = (updater: (prev: LearnerState) => LearnerState) => {
    setState((prev) => {
      const next = updater(prev);
      saveLearnerState(next);
      return next;
    });
  };

  const value: LearnerContextValue = {
    state,
    markExerciseComplete: (exerciseId, moduleId) =>
      update((prev) => {
        const completedExercises = prev.completedExercises.includes(exerciseId)
          ? prev.completedExercises
          : [...prev.completedExercises, exerciseId];
        const completedModules = prev.completedModules.includes(moduleId)
          ? prev.completedModules
          : [...prev.completedModules, moduleId];
        return { ...prev, completedExercises, completedModules };
      }),
    markModuleComplete: (moduleId) =>
      update((prev) => ({
        ...prev,
        completedModules: prev.completedModules.includes(moduleId) ? prev.completedModules : [...prev.completedModules, moduleId],
      })),
    saveQuizScore: (moduleId, score, total) =>
      update((prev) => ({ ...prev, quizScores: { ...prev.quizScores, [moduleId]: { score, total } } })),
    toggleBookmark: (moduleId) =>
      update((prev) => ({
        ...prev,
        bookmarks: prev.bookmarks.includes(moduleId) ? prev.bookmarks.filter((id) => id !== moduleId) : [...prev.bookmarks, moduleId],
      })),
    saveNote: (moduleId, text) =>
      update((prev) => ({ ...prev, notes: { ...prev.notes, [moduleId]: text } })),
    savePlaygroundRequest: (req) =>
      update((prev) => ({
        ...prev,
        savedRequests: [req, ...prev.savedRequests.filter((r) => r.id !== req.id)].slice(0, 50),
      })),
    addHistoryItem: (item) =>
      update((prev) => ({ ...prev, history: [item, ...prev.history].slice(0, 50) })),
    setEnvVar: (key, val) =>
      update((prev) => ({ ...prev, envVars: { ...prev.envVars, [key]: val } })),
    setLearningMode: (learningMode) => update((prev) => ({ ...prev, learningMode })),
    setReducedMotion: (reducedMotion) => update((prev) => ({ ...prev, reducedMotion })),
    setLastLocation: (lastLocation) =>
      update((prev) => {
        if (
          prev.lastLocation?.moduleId === lastLocation.moduleId &&
          prev.lastLocation?.activity === lastLocation.activity &&
          prev.lastLocation?.stepIndex === lastLocation.stepIndex
        ) {
          return prev;
        }
        return { ...prev, lastLocation };
      }),
    resetProgress: () =>
      update(() => {
        saveLearnerState(DEFAULT_STATE);
        return DEFAULT_STATE;
      }),
  };

  return <LearnerContext.Provider value={value}>{children}</LearnerContext.Provider>;
}

export function useLearner() {
  const ctx = useContext(LearnerContext);
  if (!ctx) throw new Error('useLearner must be used inside LearnerProvider');
  return ctx;
}
