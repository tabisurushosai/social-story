import {
  createInitialAppState,
  createReaderView,
  isParentPinMatch,
  reduceAppState,
  type AppAction,
  type AppState,
  type ReaderView,
} from "./core/appState";
import { loadAppState, saveAppState } from "./core/appStorage";
import type { SocialStory } from "./core/storyReader";
import { store } from "./storage";

const app = document.querySelector<HTMLDivElement>("#app");
const popupTitle = document.querySelector<HTMLElement>("[data-i18n-title]");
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

      .mode-switch {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 6px;
      }

      .mode-button {
        border: 1px solid #aab7bf;
        border-radius: 8px;
        background: #ffffff;
        color: #182026;
        cursor: pointer;
        font: inherit;
        padding: 8px;
      }

      .mode-button[aria-pressed="true"] {
        border-color: #2f6f73;
        background: #e8f4f2;
        font-weight: 700;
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

      .story-row {
        display: grid;
        grid-template-columns: 1fr auto;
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

      .story-delete,
      .form-button {
        border: 1px solid #aab7bf;
        border-radius: 8px;
        background: #ffffff;
        color: #182026;
        cursor: pointer;
        font: inherit;
        padding: 7px 8px;
      }

      .story-delete {
        min-width: 42px;
      }

      .story-form {
        display: grid;
        gap: 6px;
        margin-top: 10px;
      }

      .pin-form {
        display: grid;
        gap: 6px;
      }

      .page-editor {
        display: grid;
        gap: 8px;
      }

      .page-editor-list {
        display: grid;
        gap: 8px;
      }

      .page-editor-row {
        border: 1px solid #d7e0e5;
        border-radius: 8px;
        display: grid;
        gap: 6px;
        padding: 8px;
      }

      .story-form-row {
        display: grid;
        grid-template-columns: 1fr auto;
        gap: 6px;
      }

      .page-form-row {
        display: grid;
        grid-template-columns: 46px 1fr auto;
        gap: 6px;
      }

      .page-actions {
        display: grid;
        grid-template-columns: repeat(3, auto) 1fr;
        gap: 6px;
      }

      .story-input,
      .pin-input,
      .page-input {
        min-width: 0;
        border: 1px solid #aab7bf;
        border-radius: 8px;
        color: #182026;
        font: inherit;
        padding: 7px 8px;
      }

      .reader {
        border: 1px solid #cbd5dc;
        border-radius: 8px;
        padding: 12px;
      }

      .reader.child-reader {
        display: grid;
        gap: 10px;
        min-height: 220px;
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

      .child-reader .page-emoji {
        min-height: 112px;
        font-size: 72px;
      }

      .page-text {
        min-height: 48px;
        margin: 8px 0 12px;
        font-size: 18px;
        line-height: 1.45;
        text-align: center;
      }

      .child-reader .page-text {
        font-size: 20px;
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

      .page-actions button:disabled {
        color: #7b8991;
        cursor: default;
        opacity: 0.65;
      }

      .page-count {
        color: #52616a;
        font-size: 12px;
        white-space: nowrap;
      }

      .premium-panel {
        border: 1px solid #d7e0e5;
        border-radius: 8px;
        display: grid;
        gap: 8px;
        padding: 10px;
      }

      .premium-status,
      .limit-note {
        color: #52616a;
        font-size: 12px;
        line-height: 1.4;
        margin: 0;
      }

      .premium-actions {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 6px;
      }

      .premium-link {
        border: 1px solid #aab7bf;
        border-radius: 8px;
        color: #182026;
        display: inline-block;
        font: inherit;
        padding: 7px 8px;
        text-align: center;
        text-decoration: none;
      }

      .form-button:disabled,
      .page-input:disabled {
        color: #7b8991;
        cursor: default;
        opacity: 0.65;
      }
    </style>
    <main class="shell">
      <nav class="mode-switch" aria-label="${tAttr("modeSwitchLabel")}">
        <button
          type="button"
          class="mode-button"
          data-mode="child"
          aria-pressed="${view.mode === "child" ? "true" : "false"}"
        >
          ${t("childMode")}
        </button>
        <button
          type="button"
          class="mode-button"
          data-mode="parent"
          aria-pressed="${view.mode === "parent" ? "true" : "false"}"
        >
          ${t("parentMode")}
        </button>
      </nav>
      ${
        view.isChildMode
          ? ""
          : `<form class="pin-form" data-form="update-pin" aria-label="${tAttr("parentPinChangeLabel")}">
              <div class="story-form-row">
                <input
                  class="pin-input"
                  name="pin"
                  type="password"
                  inputmode="numeric"
                  autocomplete="off"
                  placeholder="${tAttr("newPinPlaceholder")}"
                  aria-label="${tAttr("newPinLabel")}"
                >
                <button type="submit" class="form-button">${t("savePin")}</button>
              </div>
            </form>`
      }
      ${view.isChildMode ? "" : renderPremiumPanel(view)}
      <section aria-labelledby="story-list-title">
        <h2 class="section-title" id="story-list-title">${t("storyListTitle")}</h2>
        <div class="story-list">
          ${view.stories.map((story) => renderStoryRow(story)).join("")}
        </div>
        ${
          view.isChildMode
            ? ""
            : `<form class="story-form" data-form="add-story">
                <div class="story-form-row">
                  <input
                    class="story-input"
                    name="title"
                    type="text"
                    autocomplete="off"
                    placeholder="${tAttr("newStoryPlaceholder")}"
                    aria-label="${tAttr("newStoryLabel")}"
                  >
                  <button type="submit" class="form-button" ${view.premium.canAddStory ? "" : "disabled"}>
                    ${t("add")}
                  </button>
                </div>
                ${
                  view.premium.canAddStory
                    ? ""
                    : `<p class="limit-note">${t("freeStoryLimitReached", [String(view.premium.storyLimit ?? "")])}</p>`
                }
              </form>`
        }
        ${
          view.selectedStory === null || view.isChildMode
            ? ""
            : `<form class="story-form" data-form="edit-story">
                <div class="story-form-row">
                  <input
                    class="story-input"
                    name="title"
                    type="text"
                    autocomplete="off"
                    value="${escapeHtml(view.selectedStory.title)}"
                    aria-label="${tAttr("selectedStoryNameLabel")}"
                  >
                  <button type="submit" class="form-button">${t("save")}</button>
                </div>
              </form>`
        }
      </section>
      ${view.isChildMode ? "" : renderPageEditor(view.selectedStory, view)}
      <section class="reader ${view.isChildMode ? "child-reader" : ""}" aria-live="polite">
        <h2 class="story-title">${escapeHtml(view.selectedStory?.title ?? t("emptyStoryTitle"))}</h2>
        <div class="page-emoji" aria-hidden="true">${escapeHtml(view.currentPage?.emoji ?? "📘")}</div>
        <p class="page-text">${escapeHtml(view.currentPage?.text ?? t("emptyStoryText"))}</p>
        <div class="reader-controls">
          <button type="button" data-action="previous" ${view.canGoPrevious ? "" : "disabled"}>${t("previousPage")}</button>
          <span class="page-count">${view.pageLabel}</span>
          <button type="button" data-action="next" ${view.canGoNext ? "" : "disabled"}>${t("nextPage")}</button>
        </div>
      </section>
    </main>
  `;

  app.querySelectorAll<HTMLButtonElement>("[data-mode]").forEach((button) => {
    button.addEventListener("click", () => {
      const mode = button.dataset.mode;
      if (mode !== "child" && mode !== "parent") {
        return;
      }

      if (mode === "child") {
        dispatch({ type: "set-child-mode" });
        return;
      }

      if (appState.mode === "parent") {
        return;
      }

      const pin = window.prompt(t("parentPinPrompt"));
      if (pin === null) {
        return;
      }

      if (!isParentPinMatch(appState, pin)) {
        window.alert(t("parentPinMismatch"));
        return;
      }

      dispatch({ type: "enter-parent-mode", pin });
    });
  });

  app.querySelectorAll<HTMLButtonElement>("[data-story-id]").forEach((button) => {
    button.addEventListener("click", () => {
      const storyId = button.dataset.storyId;
      if (storyId === undefined) {
        return;
      }

      dispatch({ type: "select-story", storyId });
    });
  });

  app.querySelectorAll<HTMLButtonElement>('[data-action="select-page"]').forEach((button) => {
    button.addEventListener("click", () => {
      const pageIndex = Number(button.dataset.pageIndex);
      if (!Number.isInteger(pageIndex)) {
        return;
      }

      dispatch({ type: "select-page", pageIndex });
    });
  });

  app.querySelectorAll<HTMLButtonElement>('[data-action="delete-story"]').forEach((button) => {
    button.addEventListener("click", () => {
      const storyId = button.dataset.deleteStoryId;
      if (storyId === undefined) {
        return;
      }

      dispatch({ type: "delete-story", storyId });
    });
  });

  app.querySelector<HTMLFormElement>('[data-form="add-story"]')?.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const formData = new FormData(form);
    dispatch({ type: "add-story", title: String(formData.get("title") ?? "") });
  });

  app.querySelector<HTMLFormElement>('[data-form="edit-story"]')?.addEventListener("submit", (event) => {
    event.preventDefault();
    const selectedStoryId = appState.readerState.selectedStoryId;
    if (selectedStoryId.length === 0) {
      return;
    }

    const form = event.currentTarget as HTMLFormElement;
    const formData = new FormData(form);
    dispatch({
      type: "update-story-title",
      storyId: selectedStoryId,
      title: String(formData.get("title") ?? ""),
    });
  });

  app.querySelector<HTMLFormElement>('[data-form="update-pin"]')?.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const formData = new FormData(form);
    dispatch({ type: "update-parent-pin", pin: String(formData.get("pin") ?? "") });
  });

  app.querySelector<HTMLButtonElement>('[data-action="start-premium-trial"]')?.addEventListener("click", () => {
    dispatch({ type: "start-premium-trial" });
  });

  app.querySelector<HTMLButtonElement>('[data-action="unlock-premium"]')?.addEventListener("click", () => {
    dispatch({ type: "unlock-premium" });
  });

  app.querySelector<HTMLFormElement>('[data-form="add-page"]')?.addEventListener("submit", (event) => {
    event.preventDefault();
    const selectedStoryId = appState.readerState.selectedStoryId;
    if (selectedStoryId.length === 0) {
      return;
    }

    const form = event.currentTarget as HTMLFormElement;
    const formData = new FormData(form);
    dispatch({
      type: "add-page",
      storyId: selectedStoryId,
      emoji: String(formData.get("emoji") ?? ""),
      text: String(formData.get("text") ?? ""),
    });
  });

  app.querySelectorAll<HTMLFormElement>('[data-form="edit-page"]').forEach((form) => {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const pageId = form.dataset.pageId;
      const selectedStoryId = appState.readerState.selectedStoryId;
      if (pageId === undefined || selectedStoryId.length === 0) {
        return;
      }

      const formData = new FormData(form);
      dispatch({
        type: "update-page",
        storyId: selectedStoryId,
        pageId,
        emoji: String(formData.get("emoji") ?? ""),
        text: String(formData.get("text") ?? ""),
      });
    });
  });

  app.querySelectorAll<HTMLButtonElement>('[data-action="delete-page"]').forEach((button) => {
    button.addEventListener("click", () => {
      const pageId = button.dataset.pageId;
      const selectedStoryId = appState.readerState.selectedStoryId;
      if (pageId === undefined || selectedStoryId.length === 0) {
        return;
      }

      dispatch({ type: "delete-page", storyId: selectedStoryId, pageId });
    });
  });

  app.querySelectorAll<HTMLButtonElement>('[data-action="move-page"]').forEach((button) => {
    button.addEventListener("click", () => {
      const pageId = button.dataset.pageId;
      const direction = button.dataset.direction;
      const selectedStoryId = appState.readerState.selectedStoryId;
      if (
        pageId === undefined ||
        selectedStoryId.length === 0 ||
        (direction !== "up" && direction !== "down")
      ) {
        return;
      }

      dispatch({ type: "move-page", storyId: selectedStoryId, pageId, direction });
    });
  });

  app.querySelector<HTMLButtonElement>('[data-action="previous"]')?.addEventListener("click", () => {
    dispatch({ type: "previous-page" });
  });

  app.querySelector<HTMLButtonElement>('[data-action="next"]')?.addEventListener("click", () => {
    dispatch({ type: "next-page" });
  });
}

function renderStoryRow(story: SocialStory): string {
  const isSelected = story.id === appState.readerState.selectedStoryId;
  const deleteButton = appState.mode === "child"
    ? ""
    : `<button
        type="button"
        class="story-delete"
        data-action="delete-story"
        data-delete-story-id="${escapeHtml(story.id)}"
        aria-label="${tAttr("deleteStoryLabel", [story.title])}"
      >
        ${t("delete")}
      </button>`;

  return `
    <div class="story-row">
      <button
        type="button"
        class="story-button"
        data-story-id="${escapeHtml(story.id)}"
        aria-pressed="${isSelected ? "true" : "false"}"
      >
        ${escapeHtml(story.title)}
      </button>
      ${deleteButton}
    </div>
  `;
}

function renderPremiumPanel(view: ReaderView): string {
  const status = view.premium.isPremiumActive
    ? view.premium.trialDaysRemaining > 0
      ? t("premiumTrialStatus", [String(view.premium.trialDaysRemaining)])
      : t("premiumActiveStatus")
    : t("premiumFreeStatus", [
        String(view.premium.storyLimit ?? ""),
        String(view.premium.pageLimit),
      ]);
  const trialButton = view.premium.isTrialAvailable
    ? `<button type="button" class="form-button" data-action="start-premium-trial">${t("startTrial")}</button>`
    : `<button type="button" class="form-button" disabled>${t("trialUsed")}</button>`;
  const unlockButton = view.premium.isPremiumActive
    ? ""
    : `<button type="button" class="form-button" data-action="unlock-premium">${t("activatePremium")}</button>`;

  return `
    <section class="premium-panel" aria-labelledby="premium-title">
      <h2 class="section-title" id="premium-title">${t("premiumTitle")}</h2>
      <p class="premium-status">${status}</p>
      <div class="premium-actions">
        ${trialButton}
        <a class="premium-link" href="${escapeHtml(view.premium.checkoutUrl)}" target="_blank" rel="noreferrer">
          ${t("openCheckout")}
        </a>
        ${unlockButton}
      </div>
    </section>
  `;
}

function renderPageEditor(story: SocialStory | null, view: ReaderView): string {
  if (story === null) {
    return "";
  }

  return `
    <section class="page-editor" aria-labelledby="page-editor-title">
      <h2 class="section-title" id="page-editor-title">${t("pageEditorTitle")}</h2>
      <div class="page-editor-list">
        ${story.pages.map((page, index) => renderPageEditorRow(page, index, story.pages.length, view)).join("")}
      </div>
      <form class="story-form" data-form="add-page">
        <div class="page-form-row">
          <input
            class="page-input"
            name="emoji"
            type="text"
            autocomplete="off"
            inputmode="text"
            maxlength="8"
            placeholder="📘"
            aria-label="${tAttr("addPageEmojiLabel")}"
            ${view.premium.canReplaceEmoji ? "" : "disabled"}
          >
          <input
            class="page-input"
            name="text"
            type="text"
            autocomplete="off"
            placeholder="${tAttr("pageTextPlaceholder")}"
            aria-label="${tAttr("addPageTextLabel")}"
          >
          <button type="submit" class="form-button" ${view.premium.canAddPageToSelectedStory ? "" : "disabled"}>
            ${t("add")}
          </button>
        </div>
        ${
          view.premium.canAddPageToSelectedStory
            ? ""
            : `<p class="limit-note">${t("pageLimitReached", [String(view.premium.pageLimit)])}</p>`
        }
      </form>
    </section>
  `;
}

function renderPageEditorRow(
  page: SocialStory["pages"][number],
  index: number,
  pageCount: number,
  view: ReaderView,
): string {
  const isCurrent = index === appState.readerState.pageIndex;

  return `
    <form class="page-editor-row" data-form="edit-page" data-page-id="${escapeHtml(page.id)}">
      <div class="page-form-row">
        <input
          class="page-input"
          name="emoji"
          type="text"
          autocomplete="off"
          inputmode="text"
          maxlength="8"
          value="${escapeHtml(page.emoji)}"
          aria-label="${tAttr("pageEmojiLabel", [String(index + 1)])}"
          ${view.premium.canReplaceEmoji ? "" : "disabled"}
        >
        <input
          class="page-input"
          name="text"
          type="text"
          autocomplete="off"
          value="${escapeHtml(page.text)}"
          aria-label="${tAttr("pageTextLabel", [String(index + 1)])}"
        >
        <button type="submit" class="form-button">${t("save")}</button>
      </div>
      <div class="page-actions">
        <button
          type="button"
          class="form-button"
          data-action="move-page"
          data-page-id="${escapeHtml(page.id)}"
          data-direction="up"
          aria-label="${tAttr("movePageUpLabel", [String(index + 1)])}"
          ${index === 0 ? "disabled" : ""}
        >
          ↑
        </button>
        <button
          type="button"
          class="form-button"
          data-action="move-page"
          data-page-id="${escapeHtml(page.id)}"
          data-direction="down"
          aria-label="${tAttr("movePageDownLabel", [String(index + 1)])}"
          ${index === pageCount - 1 ? "disabled" : ""}
        >
          ↓
        </button>
        <button
          type="button"
          class="form-button"
          data-action="select-page"
          data-page-id="${escapeHtml(page.id)}"
          data-page-index="${index}"
          aria-pressed="${isCurrent ? "true" : "false"}"
        >
          ${t("showPage")}
        </button>
        <button
          type="button"
          class="form-button"
          data-action="delete-page"
          data-page-id="${escapeHtml(page.id)}"
          aria-label="${tAttr("deletePageLabel", [String(index + 1)])}"
        >
          ${t("delete")}
        </button>
      </div>
    </form>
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

function t(messageName: string, substitutions?: string[]): string {
  const message = chrome.i18n.getMessage(messageName, substitutions);
  return message.length > 0 ? message : messageName;
}

function tAttr(messageName: string, substitutions?: string[]): string {
  return escapeHtml(t(messageName, substitutions));
}

async function start(): Promise<void> {
  const title = chrome.i18n.getMessage("extName");
  if (title.length > 0) {
    document.title = title;
    if (popupTitle !== null) {
      popupTitle.textContent = title;
    }
  }

  appState = await loadAppState(store);
  render();
}

void start();
