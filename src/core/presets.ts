import type { SocialStory } from "./storyReader";

const presetStories: readonly SocialStory[] = [
  {
    id: "preset-quiet-train",
    title: "でんしゃではしずかにする",
    pages: [
      { id: "preset-quiet-train-1", emoji: "🚃", text: "でんしゃに のります。" },
      { id: "preset-quiet-train-2", emoji: "🤫", text: "ちいさな こえで はなします。" },
      { id: "preset-quiet-train-3", emoji: "😊", text: "しずかに できると みんなが あんしんです。" },
    ],
  },
  {
    id: "preset-wash-hands",
    title: "てをあらう",
    pages: [
      { id: "preset-wash-hands-1", emoji: "🧼", text: "そとから かえったら てをあらいます。" },
      { id: "preset-wash-hands-2", emoji: "💧", text: "みずと せっけんで あらいます。" },
      { id: "preset-wash-hands-3", emoji: "🙌", text: "きれいな てで すごします。" },
    ],
  },
];

export function createPresetStories(): SocialStory[] {
  return presetStories.map((story) => ({
    ...story,
    pages: story.pages.map((page) => ({ ...page })),
  }));
}
