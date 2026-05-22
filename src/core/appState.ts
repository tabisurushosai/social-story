import {
  canGoNext,
  canGoPrevious,
  createReaderState,
  getCurrentPage,
  getSelectedStory,
  goNext,
  goPrevious,
  selectStory,
  type ReaderState,
  type SocialStory,
  type StoryPage,
} from "./storyReader";
import { createPresetStories } from "./presets";

export interface AppState {
  stories: SocialStory[];
  readerState: ReaderState;
  mode: AppMode;
  parentPin: string;
}

export type AppMode = "child" | "parent";

export type AppAction =
  | { type: "set-child-mode" }
  | { type: "enter-parent-mode"; pin: string }
  | { type: "update-parent-pin"; pin: string }
  | { type: "select-story"; storyId: string }
  | { type: "select-page"; pageIndex: number }
  | { type: "previous-page" }
  | { type: "next-page" }
  | { type: "add-story"; title: string }
  | { type: "update-story-title"; storyId: string; title: string }
  | { type: "delete-story"; storyId: string }
  | { type: "add-page"; storyId: string; emoji: string; text: string }
  | { type: "update-page"; storyId: string; pageId: string; emoji: string; text: string }
  | { type: "delete-page"; storyId: string; pageId: string }
  | { type: "move-page"; storyId: string; pageId: string; direction: "up" | "down" };

export interface ReaderView {
  stories: SocialStory[];
  selectedStory: SocialStory | null;
  currentPage: StoryPage | null;
  mode: AppMode;
  isChildMode: boolean;
  pageCount: number;
  pageLabel: string;
  canGoPrevious: boolean;
  canGoNext: boolean;
}

export const DEFAULT_PARENT_PIN = "1234";

export function createInitialAppState(stories: SocialStory[] = createPresetStories()): AppState {
  return {
    stories,
    readerState: createReaderState(stories),
    mode: "child",
    parentPin: DEFAULT_PARENT_PIN,
  };
}

export function reduceAppState(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case "set-child-mode":
      return {
        ...state,
        mode: "child",
      };
    case "enter-parent-mode":
      if (!isParentPinMatch(state, action.pin)) {
        return state;
      }

      return {
        ...state,
        mode: "parent",
      };
    case "update-parent-pin":
      return {
        ...state,
        parentPin: normalizeParentPin(action.pin),
      };
    case "select-story":
      return {
        ...state,
        readerState: selectStory(state.readerState, action.storyId),
      };
    case "select-page":
      return normalizeAppState({
        ...state,
        readerState: {
          ...state.readerState,
          pageIndex: action.pageIndex,
        },
      });
    case "previous-page":
      return {
        ...state,
        readerState: goPrevious(state.readerState),
      };
    case "next-page":
      return {
        ...state,
        readerState: goNext(state.stories, state.readerState),
      };
    case "add-story": {
      const story = createStory(state.stories, action.title);
      const stories = [...state.stories, story];

      return {
        stories,
        readerState: selectStory(state.readerState, story.id),
        mode: state.mode,
        parentPin: state.parentPin,
      };
    }
    case "update-story-title": {
      const title = normalizeStoryTitle(action.title);
      const stories = state.stories.map((story) =>
        story.id === action.storyId ? { ...story, title } : story,
      );

      return {
        ...state,
        stories,
      };
    }
    case "delete-story": {
      const stories = state.stories.filter((story) => story.id !== action.storyId);
      const readerState =
        state.readerState.selectedStoryId === action.storyId
          ? createReaderState(stories)
          : state.readerState;

      return normalizeAppState({
        stories,
        readerState,
        mode: state.mode,
        parentPin: state.parentPin,
      });
    }
    case "add-page": {
      const story = state.stories.find((item) => item.id === action.storyId);
      if (story === undefined) {
        return state;
      }

      const page = createStoryPage(story.pages, action.emoji, action.text);
      const stories = updateStory(state.stories, action.storyId, {
        ...story,
        pages: [...story.pages, page],
      });

      return normalizeAppState({
        stories,
        readerState:
          state.readerState.selectedStoryId === action.storyId
            ? { ...state.readerState, pageIndex: story.pages.length }
            : state.readerState,
        mode: state.mode,
        parentPin: state.parentPin,
      });
    }
    case "update-page": {
      const stories = state.stories.map((story) =>
        story.id === action.storyId
          ? {
              ...story,
              pages: story.pages.map((page) =>
                page.id === action.pageId
                  ? {
                      ...page,
                      emoji: normalizePageEmoji(action.emoji),
                      text: normalizePageText(action.text),
                    }
                  : page,
              ),
            }
          : story,
      );

      return normalizeAppState({
        ...state,
        stories,
      });
    }
    case "delete-page": {
      const story = state.stories.find((item) => item.id === action.storyId);
      if (story === undefined) {
        return state;
      }

      const pageIndex = story.pages.findIndex((page) => page.id === action.pageId);
      if (pageIndex === -1) {
        return state;
      }

      const pages = story.pages.filter((page) => page.id !== action.pageId);
      const stories = updateStory(state.stories, action.storyId, { ...story, pages });
      const currentPageId = story.pages[state.readerState.pageIndex]?.id;
      const nextPageIndex = currentPageId === undefined ? -1 : pages.findIndex((page) => page.id === currentPageId);
      const readerState =
        state.readerState.selectedStoryId === action.storyId
          ? {
              ...state.readerState,
              pageIndex: nextPageIndex === -1 ? Math.min(state.readerState.pageIndex, pages.length - 1) : nextPageIndex,
            }
          : state.readerState;

      return normalizeAppState({
        stories,
        readerState,
        mode: state.mode,
        parentPin: state.parentPin,
      });
    }
    case "move-page": {
      const story = state.stories.find((item) => item.id === action.storyId);
      if (story === undefined) {
        return state;
      }

      const fromIndex = story.pages.findIndex((page) => page.id === action.pageId);
      if (fromIndex === -1) {
        return state;
      }

      const toIndex = action.direction === "up" ? fromIndex - 1 : fromIndex + 1;
      if (toIndex < 0 || toIndex >= story.pages.length) {
        return state;
      }

      const pages = [...story.pages];
      const [page] = pages.splice(fromIndex, 1);
      pages.splice(toIndex, 0, page);

      const stories = updateStory(state.stories, action.storyId, { ...story, pages });
      const currentPageId = story.pages[state.readerState.pageIndex]?.id;
      const nextPageIndex = currentPageId === undefined ? toIndex : pages.findIndex((item) => item.id === currentPageId);
      const readerState =
        state.readerState.selectedStoryId === action.storyId
          ? { ...state.readerState, pageIndex: nextPageIndex === -1 ? toIndex : nextPageIndex }
          : state.readerState;

      return normalizeAppState({
        stories,
        readerState,
        mode: state.mode,
        parentPin: state.parentPin,
      });
    }
  }
}

export function createReaderView(state: AppState): ReaderView {
  const selectedStory = getSelectedStory(state.stories, state.readerState);
  const currentPage = getCurrentPage(state.stories, state.readerState);
  const pageCount = selectedStory?.pages.length ?? 0;

  return {
    stories: state.stories,
    selectedStory,
    currentPage,
    mode: state.mode,
    isChildMode: state.mode === "child",
    pageCount,
    pageLabel: pageCount === 0 ? "0 / 0" : `${state.readerState.pageIndex + 1} / ${pageCount}`,
    canGoPrevious: canGoPrevious(state.readerState),
    canGoNext: canGoNext(state.stories, state.readerState),
  };
}

export function normalizeAppState(value: unknown): AppState {
  if (!isRecord(value)) {
    return createInitialAppState();
  }

  const stories = normalizeStories(value.stories);
  const readerState = normalizeReaderState(value.readerState);
  const mode = normalizeAppMode(value.mode);
  const parentPin = normalizeParentPin(value.parentPin);

  if (stories.length === 0) {
    return {
      stories: [],
      readerState: createReaderState([]),
      mode,
      parentPin,
    };
  }

  const selectedStoryExists = stories.some((story) => story.id === readerState.selectedStoryId);
  if (!selectedStoryExists) {
    return {
      stories,
      readerState: createReaderState(stories),
      mode,
      parentPin,
    };
  }

  const selectedStory = getSelectedStory(stories, readerState);
  const lastPageIndex = Math.max(0, (selectedStory?.pages.length ?? 1) - 1);

  return {
    stories,
    mode,
    parentPin,
    readerState: {
      selectedStoryId: readerState.selectedStoryId,
      pageIndex: Math.min(Math.max(0, readerState.pageIndex), lastPageIndex),
    },
  };
}

function createStory(existingStories: SocialStory[], title: string): SocialStory {
  const id = createStoryId(existingStories);

  return {
    id,
    title: normalizeStoryTitle(title),
    pages: [
      {
        id: `${id}-page-1`,
        emoji: "📘",
        text: "あたらしい おはなしです。",
      },
    ],
  };
}

function createStoryPage(existingPages: StoryPage[], emoji: string, text: string): StoryPage {
  return {
    id: createStoryPageId(existingPages),
    emoji: normalizePageEmoji(emoji),
    text: normalizePageText(text),
  };
}

function createStoryId(existingStories: SocialStory[]): string {
  const existingIds = new Set(existingStories.map((story) => story.id));
  let nextNumber = existingStories.length + 1;
  let id = `story-${nextNumber}`;

  while (existingIds.has(id)) {
    nextNumber += 1;
    id = `story-${nextNumber}`;
  }

  return id;
}

function createStoryPageId(existingPages: StoryPage[]): string {
  const existingIds = new Set(existingPages.map((page) => page.id));
  let nextNumber = existingPages.length + 1;
  let id = `page-${nextNumber}`;

  while (existingIds.has(id)) {
    nextNumber += 1;
    id = `page-${nextNumber}`;
  }

  return id;
}

function updateStory(stories: SocialStory[], storyId: string, updatedStory: SocialStory): SocialStory[] {
  return stories.map((story) => (story.id === storyId ? updatedStory : story));
}

function normalizeStoryTitle(title: string): string {
  const trimmedTitle = title.trim();
  return trimmedTitle.length > 0 ? trimmedTitle : "あたらしいストーリー";
}

function normalizeAppMode(mode: unknown): AppMode {
  return mode === "parent" ? "parent" : "child";
}

export function isParentPinMatch(state: AppState, pin: string): boolean {
  return normalizeParentPin(pin) === state.parentPin;
}

export function normalizeParentPin(pin: unknown): string {
  if (typeof pin !== "string") {
    return DEFAULT_PARENT_PIN;
  }

  const normalizedPin = pin.trim();
  return normalizedPin.length > 0 ? normalizedPin : DEFAULT_PARENT_PIN;
}

function normalizePageEmoji(emoji: string): string {
  const trimmedEmoji = emoji.trim();
  return trimmedEmoji.length > 0 ? trimmedEmoji : "📘";
}

function normalizePageText(text: string): string {
  const trimmedText = text.trim();
  return trimmedText.length > 0 ? trimmedText : "あたらしい ページです。";
}

function normalizeStories(value: unknown): SocialStory[] {
  if (!Array.isArray(value)) {
    return createPresetStories();
  }

  return value
    .map(normalizeStory)
    .filter((story): story is SocialStory => story !== null);
}

function normalizeStory(value: unknown): SocialStory | null {
  if (!isRecord(value) || typeof value.id !== "string" || typeof value.title !== "string") {
    return null;
  }

  const pages = normalizePages(value.pages);

  return {
    id: value.id,
    title: normalizeStoryTitle(value.title),
    pages,
  };
}

function normalizePages(value: unknown): StoryPage[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map(normalizePage)
    .filter((page): page is StoryPage => page !== null);
}

function normalizePage(value: unknown): StoryPage | null {
  if (!isRecord(value) || typeof value.id !== "string") {
    return null;
  }

  return {
    id: value.id,
    emoji: typeof value.emoji === "string" ? normalizePageEmoji(value.emoji) : "📘",
    text: typeof value.text === "string" ? normalizePageText(value.text) : "あたらしい ページです。",
  };
}

function normalizeReaderState(value: unknown): ReaderState {
  if (!isRecord(value)) {
    return createReaderState([]);
  }

  return {
    selectedStoryId: typeof value.selectedStoryId === "string" ? value.selectedStoryId : "",
    pageIndex: typeof value.pageIndex === "number" && Number.isFinite(value.pageIndex) ? value.pageIndex : 0,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
