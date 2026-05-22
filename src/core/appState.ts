import {
  canGoNext,
  canGoPrevious,
  createReaderState,
  getCurrentPage,
  getSelectedStory,
  goNext,
  goPrevious,
  selectStory,
  starterStories,
  type ReaderState,
  type SocialStory,
  type StoryPage,
} from "./storyReader";

export interface AppState {
  stories: SocialStory[];
  readerState: ReaderState;
}

export type AppAction =
  | { type: "select-story"; storyId: string }
  | { type: "previous-page" }
  | { type: "next-page" };

export interface ReaderView {
  stories: SocialStory[];
  selectedStory: SocialStory | null;
  currentPage: StoryPage | null;
  pageCount: number;
  pageLabel: string;
  canGoPrevious: boolean;
  canGoNext: boolean;
}

export function createInitialAppState(stories: SocialStory[] = starterStories): AppState {
  return {
    stories,
    readerState: createReaderState(stories),
  };
}

export function reduceAppState(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case "select-story":
      return {
        ...state,
        readerState: selectStory(state.readerState, action.storyId),
      };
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
    pageCount,
    pageLabel: pageCount === 0 ? "0 / 0" : `${state.readerState.pageIndex + 1} / ${pageCount}`,
    canGoPrevious: canGoPrevious(state.readerState),
    canGoNext: canGoNext(state.stories, state.readerState),
  };
}

export function normalizeAppState(value: AppState | null): AppState {
  if (value === null || value.stories.length === 0) {
    return createInitialAppState();
  }

  const selectedStoryExists = value.stories.some((story) => story.id === value.readerState.selectedStoryId);
  if (!selectedStoryExists) {
    return {
      stories: value.stories,
      readerState: createReaderState(value.stories),
    };
  }

  const selectedStory = getSelectedStory(value.stories, value.readerState);
  const lastPageIndex = Math.max(0, (selectedStory?.pages.length ?? 1) - 1);

  return {
    stories: value.stories,
    readerState: {
      selectedStoryId: value.readerState.selectedStoryId,
      pageIndex: Math.min(Math.max(0, value.readerState.pageIndex), lastPageIndex),
    },
  };
}
