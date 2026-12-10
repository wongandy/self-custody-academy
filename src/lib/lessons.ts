// The Fundamentals learning path, in order. The roadmap layout adapts to any count
// (desktop scrolls sideways past six). To add a lesson:
//   1. add it here with a slug (its URL is /lessons/<slug>). Never change a slug once
//      it ships: learners bookmark and share lesson links;
//   2. add its title and description to `roadmap.titles` / `roadmap.descriptions` in every locale;
//   3. add its art (an SVG in LessonArt, or an image in its IMAGES map);
//   4. add its `scenario-N` screen and component in App.tsx;
//   5. add a Supabase migration widening the `completed_lessons` check, which currently
//      allows only 1–7 (see 20261203000000_allow_lesson_7.sql). Without it, saving
//      progress for the new lesson to an account fails.
// Inserting a lesson mid-path renumbers the ones after it: that also needs a migration
// renumbering saved progress, and a matching step in localProgress.ts (see Lesson 2).
export type Lesson = {
  number: number;
  slug: string;
};

export const LESSONS: readonly Lesson[] = [
  { number: 1, slug: 'set-up-hardware-wallet' },
  { number: 2, slug: 'store-recovery-phrase' },
  { number: 3, slug: 'connect-wallet-software' },
  { number: 4, slug: 'receive-bitcoin' },
  { number: 5, slug: 'recover-hardware-wallet' },
  { number: 6, slug: 'withdraw-from-exchange' },
  { number: 7, slug: 'send-bitcoin' },
];

/** The lesson's own URL path. */
export function lessonPath(lesson: Lesson): string {
  return `/lessons/${lesson.slug}`;
}

/** Lowest lesson not yet finished, or null when every lesson is done. */
export function firstUnfinished(done: ReadonlySet<number>, lessons: readonly Lesson[] = LESSONS): number | null {
  const found = lessons.find((lesson) => !done.has(lesson.number));
  return found ? found.number : null;
}
