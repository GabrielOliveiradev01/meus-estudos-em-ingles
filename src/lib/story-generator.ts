import { STORY_PAGE_COUNT, joinStoryPages } from "./story-format";

const TITLES = [
  "The Unexpected Letter",
  "A Walk by the River",
  "The Broken Clock",
  "Voices in the Attic",
  "The Last Bus Home",
];

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function generateStory(
  summary?: string,
  reviewWords: string[] = [],
): { title: string; content: string } {
  const title = pick(TITLES);
  const topic =
    summary?.trim().slice(0, 80) ||
    "an ordinary day that becomes special";

  const pageTemplates = [
    `Chapter one begins with a quiet morning. The main character thinks about "${topic}" and prepares for the day ahead.`,
    `They leave home and notice small details on the street: voices, colors, and the weather.`,
    `A friendly stranger asks a simple question in English. The conversation is short, but it builds confidence.`,
    `Something small goes wrong—a missed bus or a forgotten word. The character stays calm and tries again.`,
    `They find a quiet place to sit and write new vocabulary in a notebook.`,
    `The middle of the day brings a surprise linked to the idea: ${topic}.`,
    `They share food or coffee with someone and practice listening carefully.`,
    `An old object appears—a letter, a photo, or a key—and adds meaning to the journey.`,
    `In the evening, the character reviews what happened and understands the day better.`,
    `The final page closes with hope: tomorrow there will be another story and another chance to learn.`,
  ];

  const pages = pageTemplates.slice(0, STORY_PAGE_COUNT).map((body, i) => {
    const name = pick(["Alex", "Sofia", "Noah", "Luna"]);
    const review =
      reviewWords.length > 0
        ? ` They also used words like ${reviewWords.slice(i % reviewWords.length, (i % reviewWords.length) + 3).join(", ") || reviewWords[0]}.`
        : "";
    return `${name} continues the adventure. ${body}${review}`;
  });

  return { title, content: joinStoryPages(pages) };
}
