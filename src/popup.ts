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
        color: #263238;
        background: #fff9f0;
      }

      * {
        box-sizing: border-box;
      }

      *:focus-visible {
        outline: 3px solid #005fcc;
        outline-offset: 3px;
      }

      body {
        margin: 0;
        background:
          linear-gradient(180deg, #fff9f0 0%, #eef8f5 100%);
      }

      .shell {
        display: grid;
        gap: 14px;
      }

      .sr-only {
        position: absolute;
        width: 1px;
        height: 1px;
        padding: 0;
        margin: -1px;
        overflow: hidden;
        clip: rect(0, 0, 0, 0);
        white-space: nowrap;
        border: 0;
      }

      .mode-switch {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
      }

      .text-size-switch {
        display: grid;
        grid-template-columns: auto 1fr 1fr;
        align-items: center;
        gap: 8px;
      }

      .text-size-label {
        color: #37545a;
        font-size: 13px;
        font-weight: 700;
        white-space: nowrap;
      }

      .mode-button {
        border: 2px solid #7ca6a1;
        border-radius: 16px;
        background: #ffffff;
        box-shadow: 0 2px 0 #b7d9d3;
        color: #263238;
        cursor: pointer;
        font: inherit;
        min-height: 44px;
        padding: 10px 12px;
      }

      .text-size-button {
        border: 2px solid #7ca6a1;
        border-radius: 14px;
        background: #ffffff;
        color: #263238;
        cursor: pointer;
        font: inherit;
        font-weight: 700;
        min-height: 42px;
        padding: 9px 11px;
      }

      .mode-button[aria-pressed="true"] {
        border-color: #2f7a78;
        background: #dff4ef;
        font-weight: 700;
      }

      .text-size-button[aria-pressed="true"] {
        border-color: #2f7a78;
        background: #dff4ef;
      }

      .shell[data-text-size="small"] {
        --story-title-size: 17px;
        --page-text-size: 18px;
        --child-page-text-size: 22px;
        --reader-button-size: 16px;
        --read-confirm-size: 18px;
      }

      .shell[data-text-size="large"] {
        --story-title-size: 21px;
        --page-text-size: 23px;
        --child-page-text-size: 30px;
        --reader-button-size: 19px;
        --read-confirm-size: 22px;
      }

      .section-title {
        margin: 0 0 8px;
        color: #37545a;
        font-size: 14px;
        font-weight: 700;
      }

      .story-list {
        display: grid;
        gap: 8px;
      }

      .story-row {
        display: grid;
        grid-template-columns: 1fr auto;
        gap: 8px;
      }

      .story-button {
        width: 100%;
        border: 2px solid #8ca7ad;
        border-radius: 16px;
        background: #ffffff;
        color: #263238;
        cursor: pointer;
        font: inherit;
        min-height: 46px;
        padding: 11px 12px;
        text-align: left;
      }

      .story-button[aria-pressed="true"] {
        border-color: #2f7a78;
        background: #dff4ef;
        font-weight: 700;
      }

      .story-delete,
      .story-action,
      .form-button {
        border: 2px solid #7ca6a1;
        border-radius: 14px;
        background: #ffffff;
        color: #263238;
        cursor: pointer;
        font: inherit;
        min-height: 42px;
        padding: 9px 11px;
      }

      .story-delete {
        min-width: 48px;
      }

      .story-actions {
        display: grid;
        grid-template-columns: repeat(4, auto);
        gap: 6px;
      }

      .story-action {
        min-width: 42px;
      }

      .story-form {
        display: grid;
        gap: 8px;
        margin-top: 12px;
      }

      .pin-form {
        display: grid;
        gap: 8px;
      }

      .page-editor {
        display: grid;
        gap: 10px;
      }

      .page-editor-list {
        display: grid;
        gap: 10px;
      }

      .page-editor-row {
        border: 2px solid #e4d9f2;
        border-radius: 16px;
        background: #fffafd;
        display: grid;
        gap: 8px;
        padding: 10px;
      }

      .story-form-row {
        display: grid;
        grid-template-columns: 1fr auto;
        gap: 8px;
      }

      .page-form-row {
        display: grid;
        grid-template-columns: 54px 1fr auto;
        gap: 8px;
      }

      .page-actions {
        display: grid;
        grid-template-columns: repeat(3, auto) 1fr;
        gap: 8px;
      }

      .story-input,
      .pin-input,
      .page-input {
        min-width: 0;
        border: 2px solid #7ca6a1;
        border-radius: 14px;
        color: #263238;
        font: inherit;
        min-height: 42px;
        padding: 9px 10px;
      }

      .reader {
        border: 2px solid #c8822c;
        border-radius: 22px;
        background: #ffffff;
        box-shadow: 0 6px 0 #ffe7c8;
        padding: 14px;
      }

      .reader.child-reader {
        display: grid;
        gap: 14px;
        min-height: 260px;
        padding: 18px 14px 16px;
      }

      .reader-swipe-area {
        border-radius: 18px;
        display: grid;
        gap: 8px;
        touch-action: pan-y;
        user-select: none;
      }

      .child-reader .reader-swipe-area {
        background:
          linear-gradient(90deg, #f3fbff 0%, #ffffff 26%, #ffffff 74%, #fff7e9 100%);
        border: 2px dashed #b7d9d3;
        padding: 10px;
      }

      .story-title {
        margin: 0 0 12px;
        color: #37545a;
        font-size: var(--story-title-size);
        line-height: 1.35;
      }

      .page-emoji {
        display: grid;
        min-height: 104px;
        place-items: center;
        font-size: 68px;
      }

      .child-reader .page-emoji {
        min-height: 136px;
        font-size: 96px;
      }

      .page-text {
        min-height: 54px;
        margin: 8px 0 14px;
        font-size: var(--page-text-size);
        line-height: 1.45;
        text-align: center;
      }

      .child-reader .page-text {
        color: #263238;
        font-size: var(--child-page-text-size);
        font-weight: 700;
      }

      .read-confirm {
        border: 2px solid #2f7a78;
        border-radius: 18px;
        background: #dff4ef;
        box-shadow: 0 4px 0 #a8d5ce;
        color: #263238;
        cursor: pointer;
        font: inherit;
        font-size: var(--read-confirm-size);
        font-weight: 700;
        min-height: 52px;
        padding: 12px 14px;
        width: 100%;
      }

      .read-confirm[aria-pressed="true"] {
        background: #f8fff7;
        border-color: #4f8d36;
        box-shadow: 0 4px 0 #cbe8bd;
      }

      .achievement {
        border: 2px solid #c8822c;
        border-radius: 18px;
        background: #fff4df;
        color: #263238;
        font-size: 16px;
        font-weight: 700;
        line-height: 1.4;
        margin: 0;
        padding: 12px;
        text-align: center;
      }

      .achievement-mark {
        display: block;
        font-size: 38px;
        line-height: 1.1;
        margin-bottom: 4px;
      }

      .reader-controls {
        display: grid;
        grid-template-columns: 1fr auto 1fr;
        align-items: center;
        gap: 10px;
      }

      .child-reader .reader-controls {
        grid-template-columns: minmax(82px, 1fr) auto minmax(82px, 1fr);
        gap: 12px;
      }

      .reader-controls button {
        border: 2px solid #9f651e;
        border-radius: 16px;
        background: #fff4df;
        color: #263238;
        cursor: pointer;
        font: inherit;
        font-size: var(--reader-button-size);
        font-weight: 700;
        min-height: 46px;
        padding: 10px 12px;
      }

      .child-reader .reader-controls button {
        border-radius: 22px;
        box-shadow: 0 5px 0 #ffd9a6;
        font-size: var(--read-confirm-size);
        min-height: 72px;
        padding: 12px 10px;
      }

      .reader-button-arrow {
        display: block;
        font-size: 28px;
        line-height: 1;
        margin-bottom: 3px;
      }

      .reader-controls button:disabled {
        color: #7b8991;
        cursor: default;
        opacity: 0.65;
        box-shadow: none;
      }

      .story-action:disabled,
      .page-actions button:disabled {
        color: #7b8991;
        cursor: default;
        opacity: 0.65;
      }

      .page-count {
        color: #52616a;
        font-size: 13px;
        font-weight: 700;
        white-space: nowrap;
      }

      .child-reader .page-count {
        align-self: stretch;
        border-radius: 999px;
        display: grid;
        min-width: 58px;
        place-items: center;
      }

      .premium-panel {
        border: 2px solid #d7e0e5;
        border-radius: 16px;
        background: #f8fcff;
        display: grid;
        gap: 10px;
        padding: 12px;
      }

      .premium-status,
      .limit-note,
      .empty-note {
        color: #52616a;
        font-size: 12px;
        line-height: 1.4;
        margin: 0;
      }

      .empty-note {
        border: 2px dashed #aac7c2;
        border-radius: 16px;
        background: #ffffff;
        padding: 12px;
      }

      .premium-actions {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
      }

      .premium-link {
        border: 2px solid #7ca6a1;
        border-radius: 14px;
        background: #ffffff;
        color: #263238;
        display: inline-block;
        font: inherit;
        min-height: 42px;
        padding: 9px 11px;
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
    <main class="shell" data-text-size="${view.textSize}">
      <nav class="mode-switch" aria-label="${tAttr("modeSwitchLabel")}">
        <button
          type="button"
          class="mode-button"
          data-mode="child"
          aria-pressed="${view.mode === "child" ? "true" : "false"}"
          aria-label="${tAttr("switchToChildModeLabel")}"
        >
          ${t("childMode")}
        </button>
        <button
          type="button"
          class="mode-button"
          data-mode="parent"
          aria-pressed="${view.mode === "parent" ? "true" : "false"}"
          aria-label="${tAttr("switchToParentModeLabel")}"
        >
          ${t("parentMode")}
        </button>
      </nav>
      <section class="text-size-switch" aria-label="${tAttr("textSizeSwitchLabel")}">
        <span class="text-size-label">${t("textSizeLabel")}</span>
        <button
          type="button"
          class="text-size-button"
          data-text-size="small"
          aria-pressed="${view.textSize === "small" ? "true" : "false"}"
          aria-label="${tAttr("setSmallTextLabel")}"
        >
          ${t("smallText")}
        </button>
        <button
          type="button"
          class="text-size-button"
          data-text-size="large"
          aria-pressed="${view.textSize === "large" ? "true" : "false"}"
          aria-label="${tAttr("setLargeTextLabel")}"
        >
          ${t("largeText")}
        </button>
      </section>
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
        <div class="story-list" role="list">
          ${
            view.stories.length === 0
              ? `<p class="empty-note" role="listitem">${t("emptyStoryListMessage")}</p>`
              : view.stories.map((story, index) => renderStoryRow(story, index, view)).join("")
          }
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
      <section
        class="reader ${view.isChildMode ? "child-reader" : ""}"
        aria-labelledby="reader-title"
        aria-describedby="reader-page-text reader-page-count"
        aria-live="polite"
      >
        <div class="reader-swipe-area" ${view.isChildMode ? 'data-swipe-reader="true"' : ""}>
          <h2 class="story-title" id="reader-title">${escapeHtml(view.selectedStory?.title ?? t("emptyStoryTitle"))}</h2>
          <div class="page-emoji" aria-hidden="true">${escapeHtml(view.currentPage?.emoji ?? "📘")}</div>
          <p class="page-text" id="reader-page-text">${escapeHtml(view.currentPage?.text ?? t("emptyStoryText"))}</p>
        </div>
        ${
          view.currentPage === null
            ? ""
            : `<button
                type="button"
                class="read-confirm"
                data-action="mark-read"
                aria-pressed="${view.isCurrentPageRead ? "true" : "false"}"
                aria-label="${tAttr(view.isCurrentPageRead ? "pageReadDoneLabel" : "markPageReadLabel")}"
              >
                ${view.isCurrentPageRead ? t("pageReadDone") : t("markPageRead")}
              </button>`
        }
        ${
          view.shouldShowAchievement
            ? `<p class="achievement" role="status">
                <span class="achievement-mark" aria-hidden="true">✨</span>
                ${t("storyAchievement")}
              </p>`
            : ""
        }
        <div class="reader-controls">
          <button
            type="button"
            data-action="previous"
            aria-label="${tAttr("previousPageLabel")}"
            ${view.canGoPrevious ? "" : "disabled"}
          >
            ${renderReaderButtonLabel("previous", view.isChildMode)}
          </button>
          <span class="page-count" id="reader-page-count" role="status">${view.pageLabel}</span>
          <button
            type="button"
            data-action="next"
            aria-label="${tAttr("nextPageLabel")}"
            ${view.canGoNext ? "" : "disabled"}
          >
            ${renderReaderButtonLabel("next", view.isChildMode)}
          </button>
        </div>
        <p class="sr-only">${t("readerKeyboardHelp")}</p>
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

  app.querySelectorAll<HTMLButtonElement>("[data-text-size]").forEach((button) => {
    button.addEventListener("click", () => {
      const textSize = button.dataset.textSize;
      if (textSize !== "small" && textSize !== "large") {
        return;
      }

      dispatch({ type: "set-text-size", textSize });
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

      const storyTitle = appState.stories.find((story) => story.id === storyId)?.title ?? "";
      if (!window.confirm(t("confirmDeleteStory", [storyTitle]))) {
        return;
      }

      dispatch({ type: "delete-story", storyId });
    });
  });

  app.querySelectorAll<HTMLButtonElement>('[data-action="move-story"]').forEach((button) => {
    button.addEventListener("click", () => {
      const storyId = button.dataset.moveStoryId;
      const direction = button.dataset.direction;
      if (storyId === undefined || (direction !== "up" && direction !== "down")) {
        return;
      }

      dispatch({ type: "move-story", storyId, direction });
    });
  });

  app.querySelectorAll<HTMLButtonElement>('[data-action="duplicate-story"]').forEach((button) => {
    button.addEventListener("click", () => {
      const storyId = button.dataset.duplicateStoryId;
      if (storyId === undefined) {
        return;
      }

      const storyTitle = appState.stories.find((story) => story.id === storyId)?.title ?? "";
      dispatch({ type: "duplicate-story", storyId, title: t("duplicatedStoryTitle", [storyTitle]) });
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

      if (!window.confirm(t("confirmDeletePage"))) {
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

  app.querySelector<HTMLButtonElement>('[data-action="mark-read"]')?.addEventListener("click", () => {
    dispatch({ type: "mark-current-page-read" });
  });

  setupReaderSwipe();
}

function renderReaderButtonLabel(direction: "previous" | "next", isChildMode: boolean): string {
  const label = direction === "previous" ? t("previousPage") : t("nextPage");
  if (!isChildMode) {
    return label;
  }

  const arrow = direction === "previous" ? "←" : "→";
  return `<span class="reader-button-arrow" aria-hidden="true">${arrow}</span>${label}`;
}

function setupReaderSwipe(): void {
  const swipeArea = app?.querySelector<HTMLElement>("[data-swipe-reader]");
  if (swipeArea === null || swipeArea === undefined) {
    return;
  }

  let startX = 0;
  let startY = 0;
  let pointerId: number | null = null;

  swipeArea.addEventListener("pointerdown", (event) => {
    if (isInteractiveTarget(event.target)) {
      return;
    }

    startX = event.clientX;
    startY = event.clientY;
    pointerId = event.pointerId;
    swipeArea.setPointerCapture(event.pointerId);
  });

  swipeArea.addEventListener("pointerup", (event) => {
    if (pointerId !== event.pointerId) {
      return;
    }

    const deltaX = event.clientX - startX;
    const deltaY = event.clientY - startY;
    pointerId = null;

    if (Math.abs(deltaX) < 48 || Math.abs(deltaY) > 72) {
      return;
    }

    const view = createReaderView(appState);
    if (deltaX > 0 && view.canGoPrevious) {
      dispatch({ type: "previous-page" });
      return;
    }

    if (deltaX < 0 && view.canGoNext) {
      dispatch({ type: "next-page" });
    }
  });

  swipeArea.addEventListener("pointercancel", () => {
    pointerId = null;
  });
}

function isInteractiveTarget(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && target.closest("button, input, textarea, select, a") !== null;
}

function renderStoryRow(story: SocialStory, index: number, view: ReaderView): string {
  const isSelected = story.id === appState.readerState.selectedStoryId;
  const storyActions = appState.mode === "child"
    ? ""
    : `<div class="story-actions">
        <button
          type="button"
          class="story-action"
          data-action="move-story"
          data-move-story-id="${escapeHtml(story.id)}"
          data-direction="up"
          aria-label="${tAttr("moveStoryUpLabel", [story.title])}"
          ${index === 0 ? "disabled" : ""}
        >
          ↑
        </button>
        <button
          type="button"
          class="story-action"
          data-action="move-story"
          data-move-story-id="${escapeHtml(story.id)}"
          data-direction="down"
          aria-label="${tAttr("moveStoryDownLabel", [story.title])}"
          ${index === view.stories.length - 1 ? "disabled" : ""}
        >
          ↓
        </button>
        <button
          type="button"
          class="story-action"
          data-action="duplicate-story"
          data-duplicate-story-id="${escapeHtml(story.id)}"
          aria-label="${tAttr("duplicateStoryLabel", [story.title])}"
          ${view.premium.canAddStory ? "" : "disabled"}
        >
          ${t("duplicate")}
        </button>
        <button
          type="button"
          class="story-delete"
          data-action="delete-story"
          data-delete-story-id="${escapeHtml(story.id)}"
          aria-label="${tAttr("deleteStoryLabel", [story.title])}"
        >
          ${t("delete")}
        </button>
      </div>`;

  return `
    <div class="story-row" role="listitem">
      <button
        type="button"
        class="story-button"
        data-story-id="${escapeHtml(story.id)}"
        aria-pressed="${isSelected ? "true" : "false"}"
        aria-current="${isSelected ? "true" : "false"}"
        aria-label="${tAttr("selectStoryLabel", [story.title])}"
      >
        ${escapeHtml(story.title)}
      </button>
      ${storyActions}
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
      <div class="page-editor-list" role="list">
        ${
          story.pages.length === 0
            ? `<p class="empty-note" role="listitem">${t("emptyPageListMessage")}</p>`
            : story.pages.map((page, index) => renderPageEditorRow(page, index, story.pages.length, view)).join("")
        }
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
    <form
      class="page-editor-row"
      data-form="edit-page"
      data-page-id="${escapeHtml(page.id)}"
      role="listitem"
      aria-label="${tAttr("pageEditorRowLabel", [String(index + 1)])}"
    >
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

function handleReaderKeyboard(event: KeyboardEvent): void {
  if (isTextEntryTarget(event.target)) {
    return;
  }

  if (event.key === "ArrowLeft" || event.key === "PageUp") {
    if (!createReaderView(appState).canGoPrevious) {
      return;
    }

    event.preventDefault();
    dispatch({ type: "previous-page" });
    return;
  }

  if (event.key === "ArrowRight" || event.key === "PageDown" || event.key === " ") {
    if (!createReaderView(appState).canGoNext) {
      return;
    }

    event.preventDefault();
    dispatch({ type: "next-page" });
  }
}

function isTextEntryTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  return (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement ||
    target.isContentEditable
  );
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
  document.addEventListener("keydown", handleReaderKeyboard);
  render();
}

void start();
