export type StorySource = "builtin" | "generated" | "pdf";

export interface Story {
  id: string;
  title: string;
  content: string;
  source: StorySource;
  createdAt: string;
}

export interface SavedWord {
  word: string;
  translation: string;
  storyId: string;
  storyTitle: string;
  savedAt: string;
  isProperNoun?: boolean;
}
