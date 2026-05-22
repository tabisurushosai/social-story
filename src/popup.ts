import {
  createInitialAppState,
  createReaderView,
  reduceAppState,
  type AppAction,
  type AppState,
} from "./core/appState";
import { loadAppState, saveAppState } from "./core/appStorage";
import type { SocialStory } from "./core/storyReader";
import { store } from "./storage";

const app = document.querySelector<HTMLDivElement>("#app");
let appState: AppState = createInitialAppState();

function render(): void {
  if (app === null) {
    return;
  }

  const view = createReaderView(appState);

  app.innerHTML = `
    <style>
      :root {
        color: #182026;
        background: #ffffff;
      }

      * {
        box-sizing: border-box;
      }

      body {
        margin: 0;
      }

      .shell {
        display: grid;
        gap: 12px;
      }

      .section-title {
        margin: 0 0 6px;
        font-size: 13px;
        font-weight: 700;
      }

      .story-list {
        display: grid;
        gap: 6px;
      }

      .story-button {
        width: 100%;
        border: 1px solid #cbd5dc;
        border-radius: 8px;
        background: #f7fafc;
        color: #182026;
        cursor: pointer;
        font: inherit;
        padding: 8px 10px;
        text-align: left;
      }

      .story-button[aria-pressed="true"] {
        border-color: #2f6f73;
        background: #e8f4f2;
        font-weight: 700;
      }

      .reader {
        border: 1px solid #cbd5dc;
        border-radius: 8px;
        padding: 12px;
      }

      .story-title {
        margin: 0 0 10px;
        font-size: 16px;
      }

      .page-emoji {
        display: grid;
        min-height: 88px;
        place-items: center;
        font-size: 56px;
      }

      .page-text {
        min-height: 48px;
        margin: 8px 0 12px;
        font-size: 18px;
        line-height: 1.45;
        text-align: center;
      }

      .reader-controls {
        display: grid;
        grid-template-columns: 1fr auto 1fr;
        align-items: center;
        gap: 8px;
      }

      .reader-controls button {
        border: 1px solid #aab7bf;
        border-radius: 8px;
        background: #ffffff;
        color: #182026;
        cursor: pointer;
        font: inherit;
        padding: 7px 8px;
      }

      .reader-controls button:disabled {
        color: #7b8991;
        cursor: default;
        opacity: 0.65;
      }

      .page-count {
        color: #52616a;
        font-size: 12px;
        white-space: nowrap;
      }
    </style>
    <main class="shell">
      <section aria-labelledby="story-list-title">
        <h2 class="section-title" id="story-list-title">ストーリー一覧</h2>
        <div class="story-list">
          ${view.stories.map((story) => renderStoryButton(story)).join("")}
        </div>
      </section>
      <section class="reader" aria-live="polite">
        <h2 class="story-title">${escapeHtml(view.selectedStory?.title ?? "ストーリーがありません")}</h2>
        <div class="page-emoji" aria-hidden="true">${escapeHtml(view.currentPage?.emoji ?? "📘")}</div>
        <p class="page-text">${escapeHtml(view.currentPage?.text ?? "ストーリーを追加すると、ここで読めます。")}</p>
        <div class="reader-controls">
          <button type="button" data-action="previous" ${view.canGoPrevious ? "" : "disabled"}>前へ</button>
          <span class="page-count">${view.pageLabel}</span>
          <button type="button" data-action="next" ${view.canGoNext ? "" : "disabled"}>次へ</button>
        </div>
      </section>
    </main>
  `;

  app.querySelectorAll<HTMLButtonElement>("[data-story-id]").forEach((button) => {
    button.addEventListener("click", () => {
      const storyId = button.dataset.storyId;
      if (storyId === undefined) {
        return;
      }

      dispatch({ type: "select-story", storyId });
    });
  });

  app.querySelector<HTMLButtonElement>('[data-action="previous"]')?.addEventListener("click", () => {
    dispatch({ type: "previous-page" });
  });

  app.querySelector<HTMLButtonElement>('[data-action="next"]')?.addEventListener("click", () => {
    dispatch({ type: "next-page" });
  });
}

function renderStoryButton(story: SocialStory): string {
  const isSelected = story.id === appState.readerState.selectedStoryId;

  return `
    <button
      type="button"
      class="story-button"
      data-story-id="${escapeHtml(story.id)}"
      aria-pressed="${isSelected ? "true" : "false"}"
    >
      ${escapeHtml(story.title)}
    </button>
  `;
}

function dispatch(action: AppAction): void {
  appState = reduceAppState(appState, action);
  void saveAppState(store, appState);
  render();
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

async function start(): Promise<void> {
  appState = await loadAppState(store);
  render();
}

void start();
