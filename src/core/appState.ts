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
  premium: PremiumState;
  readPageKeys: string[];
  textSize: TextSize;
}

export type AppMode = "child" | "parent";
export type TextSize = "small" | "large";

export interface PremiumState {
  trialStartedAtMs: number | null;
  isPremiumUnlocked: boolean;
}

export type AppAction =
  | { type: "set-child-mode" }
  | { type: "enter-parent-mode"; pin: string }
  | { type: "update-parent-pin"; pin: string }
  | { type: "set-text-size"; textSize: TextSize }
  | { type: "start-premium-trial" }
  | { type: "unlock-premium" }
  | { type: "select-story"; storyId: string }
  | { type: "select-page"; pageIndex: number }
  | { type: "previous-page" }
  | { type: "next-page" }
  | { type: "mark-current-page-read" }
  | { type: "add-story"; title: string }
  | { type: "duplicate-story"; storyId: string; title: string }
  | { type: "update-story-title"; storyId: string; title: string }
  | { type: "delete-story"; storyId: string }
  | { type: "move-story"; storyId: string; direction: "up" | "down" }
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
  isCurrentPageRead: boolean;
  isSelectedStoryComplete: boolean;
  shouldShowAchievement: boolean;
  textSize: TextSize;
  premium: PremiumView;
}

export interface PremiumView {
  isPremiumActive: boolean;
  isTrialAvailable: boolean;
  trialDaysRemaining: number;
  storyLimit: number | null;
  pageLimit: number;
  canAddStory: boolean;
  canAddPageToSelectedStory: boolean;
  canReplaceEmoji: boolean;
  checkoutUrl: string;
}

export const DEFAULT_PARENT_PIN = "1234";
export const FREE_STORY_LIMIT = 2;
export const FREE_PAGE_LIMIT = 3;
export const PREMIUM_PAGE_LIMIT = 12;
export const PREMIUM_TRIAL_DAYS = 7;
export const STRIPE_CHECKOUT_URL = "https://checkout.stripe.com/c/pay/social-story-premium";

const DAY_MS = 24 * 60 * 60 * 1000;

export function createInitialAppState(stories: SocialStory[] = createPresetStories()): AppState {
  return {
    stories,
    readerState: createReaderState(stories),
    mode: "child",
    parentPin: DEFAULT_PARENT_PIN,
    premium: createInitialPremiumState(),
    readPageKeys: [],
    textSize: "small",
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
    case "set-text-size":
      return {
        ...state,
        textSize: action.textSize,
      };
    case "start-premium-trial":
      if (state.premium.trialStartedAtMs !== null) {
        return state;
      }

      return {
        ...state,
        premium: {
          ...state.premium,
          trialStartedAtMs: Date.now(),
        },
      };
    case "unlock-premium":
      return {
        ...state,
        premium: {
          ...state.premium,
          isPremiumUnlocked: true,
        },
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
    case "mark-current-page-read": {
      const selectedStory = getSelectedStory(state.stories, state.readerState);
      const currentPage = getCurrentPage(state.stories, state.readerState);
      if (selectedStory === null || currentPage === null) {
        return state;
      }

      const readPageKey = createReadPageKey(selectedStory.id, currentPage.id);
      if (state.readPageKeys.includes(readPageKey)) {
        return state;
      }

      return normalizeAppState({
        ...state,
        readPageKeys: [...state.readPageKeys, readPageKey],
      });
    }
    case "add-story": {
      if (!canAddStory(state)) {
        return state;
      }

      const story = createStory(state.stories, action.title);
      const stories = [...state.stories, story];

      return {
        stories,
        readerState: selectStory(state.readerState, story.id),
        mode: state.mode,
        parentPin: state.parentPin,
        premium: state.premium,
        readPageKeys: state.readPageKeys,
        textSize: state.textSize,
      };
    }
    case "duplicate-story": {
      if (!canAddStory(state)) {
        return state;
      }

      const sourceIndex = state.stories.findIndex((story) => story.id === action.storyId);
      const sourceStory = state.stories[sourceIndex];
      if (sourceStory === undefined) {
        return state;
      }

      const story = duplicateStory(state.stories, sourceStory, action.title);
      const stories = [...state.stories];
      stories.splice(sourceIndex + 1, 0, story);

      return normalizeAppState({
        stories,
        readerState: selectStory(state.readerState, story.id),
        mode: state.mode,
        parentPin: state.parentPin,
        premium: state.premium,
        readPageKeys: state.readPageKeys,
        textSize: state.textSize,
      });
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
        premium: state.premium,
        readPageKeys: state.readPageKeys,
        textSize: state.textSize,
      });
    }
    case "move-story": {
      const fromIndex = state.stories.findIndex((story) => story.id === action.storyId);
      if (fromIndex === -1) {
        return state;
      }

      const toIndex = action.direction === "up" ? fromIndex - 1 : fromIndex + 1;
      if (toIndex < 0 || toIndex >= state.stories.length) {
        return state;
      }

      const stories = [...state.stories];
      const [story] = stories.splice(fromIndex, 1);
      if (story === undefined) {
        return state;
      }

      stories.splice(toIndex, 0, story);

      return normalizeAppState({
        stories,
        readerState: state.readerState,
        mode: state.mode,
        parentPin: state.parentPin,
        premium: state.premium,
        readPageKeys: state.readPageKeys,
        textSize: state.textSize,
      });
    }
    case "add-page": {
      const story = state.stories.find((item) => item.id === action.storyId);
      if (story === undefined) {
        return state;
      }

      if (!canAddPage(state, story)) {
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
        premium: state.premium,
        readPageKeys: state.readPageKeys,
        textSize: state.textSize,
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
                      emoji: canReplaceEmoji(state) ? normalizePageEmoji(action.emoji) : page.emoji,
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
        premium: state.premium,
        readPageKeys: state.readPageKeys,
        textSize: state.textSize,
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
        premium: state.premium,
        readPageKeys: state.readPageKeys,
        textSize: state.textSize,
      });
    }
  }
}

export function createReaderView(state: AppState): ReaderView {
  const selectedStory = getSelectedStory(state.stories, state.readerState);
  const currentPage = getCurrentPage(state.stories, state.readerState);
  const pageCount = selectedStory?.pages.length ?? 0;
  const premium = createPremiumView(state);
  const readPageKeys = new Set(state.readPageKeys);
  const isCurrentPageRead =
    selectedStory !== null && currentPage !== null && readPageKeys.has(createReadPageKey(selectedStory.id, currentPage.id));
  const isSelectedStoryComplete =
    selectedStory !== null &&
    selectedStory.pages.length > 0 &&
    selectedStory.pages.every((page) => readPageKeys.has(createReadPageKey(selectedStory.id, page.id)));
  const isLastPage = selectedStory !== null && state.readerState.pageIndex === selectedStory.pages.length - 1;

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
    isCurrentPageRead,
    isSelectedStoryComplete,
    shouldShowAchievement: isLastPage && isCurrentPageRead && isSelectedStoryComplete,
    textSize: state.textSize,
    premium,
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
  const premium = normalizePremiumState(value.premium);
  const readPageKeys = normalizeReadPageKeys(value.readPageKeys, stories);
  const textSize = normalizeTextSize(value.textSize);

  if (stories.length === 0) {
    return {
      stories: [],
      readerState: createReaderState([]),
      mode,
      parentPin,
      premium,
      readPageKeys: [],
      textSize,
    };
  }

  const selectedStoryExists = stories.some((story) => story.id === readerState.selectedStoryId);
  if (!selectedStoryExists) {
    return {
      stories,
      readerState: createReaderState(stories),
      mode,
      parentPin,
      premium,
      readPageKeys,
      textSize,
    };
  }

  const selectedStory = getSelectedStory(stories, readerState);
  const lastPageIndex = Math.max(0, (selectedStory?.pages.length ?? 1) - 1);

  return {
    stories,
    mode,
    parentPin,
    premium,
    readPageKeys,
    textSize,
    readerState: {
      selectedStoryId: readerState.selectedStoryId,
      pageIndex: Math.min(Math.max(0, readerState.pageIndex), lastPageIndex),
    },
  };
}

export function createInitialPremiumState(): PremiumState {
  return {
    trialStartedAtMs: null,
    isPremiumUnlocked: false,
  };
}

export function createPremiumView(state: AppState): PremiumView {
  const selectedStory = getSelectedStory(state.stories, state.readerState);
  const active = isPremiumActive(state);

  return {
    isPremiumActive: active,
    isTrialAvailable: state.premium.trialStartedAtMs === null,
    trialDaysRemaining: getTrialDaysRemaining(state.premium),
    storyLimit: active ? null : FREE_STORY_LIMIT,
    pageLimit: active ? PREMIUM_PAGE_LIMIT : FREE_PAGE_LIMIT,
    canAddStory: canAddStory(state),
    canAddPageToSelectedStory: selectedStory !== null && canAddPage(state, selectedStory),
    canReplaceEmoji: canReplaceEmoji(state),
    checkoutUrl: STRIPE_CHECKOUT_URL,
  };
}

export function isPremiumActive(state: AppState): boolean {
  return state.premium.isPremiumUnlocked || getTrialDaysRemaining(state.premium) > 0;
}

function canAddStory(state: AppState): boolean {
  return isPremiumActive(state) || state.stories.length < FREE_STORY_LIMIT;
}

function canAddPage(state: AppState, story: SocialStory): boolean {
  return story.pages.length < (isPremiumActive(state) ? PREMIUM_PAGE_LIMIT : FREE_PAGE_LIMIT);
}

function canReplaceEmoji(state: AppState): boolean {
  return isPremiumActive(state);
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

function duplicateStory(existingStories: SocialStory[], sourceStory: SocialStory, title: string): SocialStory {
  const id = createStoryId(existingStories);

  return {
    id,
    title: normalizeStoryTitle(title),
    pages: sourceStory.pages.map((page, index) => ({
      ...page,
      id: `${id}-page-${index + 1}`,
    })),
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

function normalizeTextSize(textSize: unknown): TextSize {
  return textSize === "large" ? "large" : "small";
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

  const usedIds = new Set<string>();

  return value
    .map(normalizeStory)
    .filter((story): story is SocialStory => {
      if (story === null || story.id.length === 0 || usedIds.has(story.id)) {
        return false;
      }

      usedIds.add(story.id);
      return true;
    });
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

  const usedIds = new Set<string>();

  return value
    .map(normalizePage)
    .filter((page): page is StoryPage => {
      if (page === null || page.id.length === 0 || usedIds.has(page.id)) {
        return false;
      }

      usedIds.add(page.id);
      return true;
    });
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
    pageIndex:
      typeof value.pageIndex === "number" && Number.isFinite(value.pageIndex) && Number.isInteger(value.pageIndex)
        ? value.pageIndex
        : 0,
  };
}

function normalizePremiumState(value: unknown): PremiumState {
  if (!isRecord(value)) {
    return createInitialPremiumState();
  }

  return {
    trialStartedAtMs:
      typeof value.trialStartedAtMs === "number" && Number.isFinite(value.trialStartedAtMs)
        ? value.trialStartedAtMs
        : null,
    isPremiumUnlocked: value.isPremiumUnlocked === true,
  };
}

function normalizeReadPageKeys(value: unknown, stories: SocialStory[]): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const validPageKeys = new Set(
    stories.flatMap((story) => story.pages.map((page) => createReadPageKey(story.id, page.id))),
  );
  const usedPageKeys = new Set<string>();
  const readPageKeys: string[] = [];

  value.forEach((pageKey) => {
    if (typeof pageKey !== "string" || !validPageKeys.has(pageKey) || usedPageKeys.has(pageKey)) {
      return;
    }

    usedPageKeys.add(pageKey);
    readPageKeys.push(pageKey);
  });

  return readPageKeys;
}

function createReadPageKey(storyId: string, pageId: string): string {
  return `${storyId}:${pageId}`;
}

function getTrialDaysRemaining(premium: PremiumState): number {
  if (premium.trialStartedAtMs === null) {
    return 0;
  }

  const elapsedMs = Date.now() - premium.trialStartedAtMs;
  const remainingMs = PREMIUM_TRIAL_DAYS * DAY_MS - elapsedMs;
  return Math.max(0, Math.ceil(remainingMs / DAY_MS));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
