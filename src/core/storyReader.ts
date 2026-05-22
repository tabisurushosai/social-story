export interface StoryPage {
  id: string;
  emoji: string;
  text: string;
}

export interface SocialStory {
  id: string;
  title: string;
  pages: StoryPage[];
}

export interface ReaderState {
  selectedStoryId: string;
  pageIndex: number;
}

export function createReaderState(stories: SocialStory[]): ReaderState {
  return {
    selectedStoryId: stories[0]?.id ?? "",
    pageIndex: 0,
  };
}

export function selectStory(state: ReaderState, storyId: string): ReaderState {
  if (state.selectedStoryId === storyId) {
    return state;
  }

  return {
    selectedStoryId: storyId,
    pageIndex: 0,
  };
}

export function getSelectedStory(stories: SocialStory[], state: ReaderState): SocialStory | null {
  return stories.find((story) => story.id === state.selectedStoryId) ?? null;
}

export function getCurrentPage(stories: SocialStory[], state: ReaderState): StoryPage | null {
  const story = getSelectedStory(stories, state);
  return story?.pages[state.pageIndex] ?? null;
}

export function canGoPrevious(state: ReaderState): boolean {
  return state.pageIndex > 0;
}

export function canGoNext(stories: SocialStory[], state: ReaderState): boolean {
  const story = getSelectedStory(stories, state);
  return story !== null && state.pageIndex < story.pages.length - 1;
}

export function goPrevious(state: ReaderState): ReaderState {
  return {
    ...state,
    pageIndex: Math.max(0, state.pageIndex - 1),
  };
}

export function goNext(stories: SocialStory[], state: ReaderState): ReaderState {
  const story = getSelectedStory(stories, state);
  const lastIndex = Math.max(0, (story?.pages.length ?? 1) - 1);

  return {
    ...state,
    pageIndex: Math.min(lastIndex, state.pageIndex + 1),
  };
}
