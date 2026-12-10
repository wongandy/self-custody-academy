import { LESSONS } from '@/lib/lessons';

// Lesson numbers follow the roadmap order, which has changed twice:
//   1. lessons 2–5 went from Withdraw, Recover, Connect, Receive to Connect,
//      Receive, Recover, Withdraw (OLD_TO_NEW);
//   2. "Store your recovery phrase" was inserted as Lesson 2, moving 2–6 up by one
//      (insertLesson2).
// Progress saved under an older numbering lives in an older key and is converted
// the first time it's read.
const STORAGE_KEY = 'sca_local_lessons_v3';
// Saved before Lesson 2 was inserted: lessons 1–6 in the reordered numbering.
const SIX_LESSON_KEY = 'sca_local_lessons_v2';
// Saved before the lessons were reordered: a list of old lesson numbers.
const OLD_ORDER_KEY = 'sca_local_lessons';
// Older builds still stored a single count ("old lessons 1..N done").
const LEGACY_KEY = 'sca_local_progress';

export const TOTAL_LESSONS = LESSONS.length;
// Saves from before Lesson 2 was inserted (and legacy counts) only ever hold lessons 1–6.
const LEGACY_LESSON_COUNT = 6;

/** Old lesson number → new lesson number. Mirrored by the reorder_lessons SQL migration. */
const OLD_TO_NEW: Record<number, number> = { 1: 1, 2: 5, 3: 4, 4: 2, 5: 3, 6: 6 };

/** Six-lesson numbering → seven-lesson numbering. Mirrored by the insert_lesson_2 SQL migration. */
function insertLesson2(lessons: number[]): number[] {
  return lessons.map((n) => (n >= 2 ? n + 1 : n));
}

/** Keep only whole lesson numbers 1..TOTAL_LESSONS, deduped and sorted. */
export function normalizeLessons(input: unknown): number[] {
  if (!Array.isArray(input)) return [];
  const set = new Set<number>();
  for (const value of input) {
    const n = typeof value === 'number' ? value : Number(value);
    if (Number.isInteger(n) && n >= 1 && n <= TOTAL_LESSONS) set.add(n);
  }
  return [...set].sort((a, b) => a - b);
}

export function mergeLessons(a: number[], b: number[]): number[] {
  return normalizeLessons([...a, ...b]);
}

/** Lessons saved before Lesson 2 was inserted, already renumbered; null when there are none. */
function readOlderLessons(): number[] | null {
  const raw = localStorage.getItem(SIX_LESSON_KEY);
  if (raw !== null) {
    try {
      return normalizeLessons(insertLesson2(normalizeSix(JSON.parse(raw))));
    } catch {
      return [];
    }
  }
  const reordered = readOldOrderLessons();
  return reordered === null ? null : normalizeLessons(insertLesson2(reordered));
}

/** Keep only whole lesson numbers 1–6, for saves from the six-lesson era. */
function normalizeSix(input: unknown): number[] {
  return normalizeLessons(input).filter((n) => n <= LEGACY_LESSON_COUNT);
}

/** Lessons saved in the old order, in the six-lesson numbering; null when there are none. */
function readOldOrderLessons(): number[] | null {
  const raw = localStorage.getItem(OLD_ORDER_KEY);
  let old: number[] | null = null;
  if (raw !== null) {
    try {
      old = normalizeSix(JSON.parse(raw));
    } catch {
      old = [];
    }
  } else {
    const legacy = localStorage.getItem(LEGACY_KEY);
    if (legacy === null) return null;
    const count = Math.min(Math.max(parseInt(legacy, 10) || 0, 0), LEGACY_LESSON_COUNT);
    old = Array.from({ length: count }, (_, i) => i + 1);
  }
  return normalizeSix(old.map((n) => OLD_TO_NEW[n]));
}

export function getLocalLessons(): number[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw !== null) return normalizeLessons(JSON.parse(raw));

    const migrated = readOlderLessons();
    if (migrated === null) return [];
    setLocalLessons(migrated);
    return migrated;
  } catch {
    return [];
  }
}

export function setLocalLessons(lessons: number[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizeLessons(lessons)));
    localStorage.removeItem(SIX_LESSON_KEY);
    localStorage.removeItem(OLD_ORDER_KEY);
    localStorage.removeItem(LEGACY_KEY);
  } catch {
    // ignore storage failures (private mode, quota, etc.)
  }
}

export function clearLocalProgress(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(SIX_LESSON_KEY);
    localStorage.removeItem(OLD_ORDER_KEY);
    localStorage.removeItem(LEGACY_KEY);
  } catch {
    // ignore
  }
}
