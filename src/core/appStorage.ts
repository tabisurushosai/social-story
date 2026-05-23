import type { Store } from "../storage";
import { createInitialAppState, normalizeAppState, type AppState } from "./appState";

export const APP_STATE_KEY = "social-story:app-state";

let fallbackAppState: AppState = createInitialAppState();

export async function loadAppState(store: Store): Promise<AppState> {
  try {
    const savedState = await store.get<unknown>(APP_STATE_KEY);
    fallbackAppState = normalizeAppState(savedState);
  } catch {
    return fallbackAppState;
  }

  return fallbackAppState;
}

export async function saveAppState(store: Store, state: AppState): Promise<void> {
  fallbackAppState = normalizeAppState(state);

  try {
    await store.set(APP_STATE_KEY, fallbackAppState);
  } catch {
    // Keep the latest valid state in memory so the current popup session can continue.
  }
}

export async function resetAppState(store: Store): Promise<AppState> {
  fallbackAppState = createInitialAppState();

  try {
    await store.remove(APP_STATE_KEY);
  } catch {
    // The in-memory fallback still gives callers a clean state if persistent removal fails.
  }

  return fallbackAppState;
}
