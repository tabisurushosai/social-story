import type { Store } from "../storage";
import { createInitialAppState, normalizeAppState, type AppState } from "./appState";

export const APP_STATE_KEY = "social-story:app-state";

export async function loadAppState(store: Store): Promise<AppState> {
  const savedState = await store.get<AppState>(APP_STATE_KEY);
  return normalizeAppState(savedState);
}

export async function saveAppState(store: Store, state: AppState): Promise<void> {
  await store.set(APP_STATE_KEY, state);
}

export async function resetAppState(store: Store): Promise<AppState> {
  await store.remove(APP_STATE_KEY);
  return createInitialAppState();
}
