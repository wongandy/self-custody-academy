import { beforeEach, describe, expect, it } from 'vitest';
import { getLocalLessons, setLocalLessons } from '@/lib/localProgress';

describe('local progress', () => {
  beforeEach(() => localStorage.clear());

  it('reads and writes the current seven-lesson numbering', () => {
    setLocalLessons([1, 2, 7]);
    expect(getLocalLessons()).toEqual([1, 2, 7]);
  });

  it('moves six-lesson saves up one from Lesson 2, then drops the old key', () => {
    localStorage.setItem('sca_local_lessons_v2', JSON.stringify([1, 2, 6]));
    expect(getLocalLessons()).toEqual([1, 3, 7]);
    expect(localStorage.getItem('sca_local_lessons_v2')).toBeNull();
    expect(getLocalLessons()).toEqual([1, 3, 7]);
  });

  it('converts saves from before the reorder through both renumberings', () => {
    // Old order: 2 was Withdraw (now 6), 4 was Connect (now 3).
    localStorage.setItem('sca_local_lessons', JSON.stringify([1, 2, 4]));
    expect(getLocalLessons()).toEqual([1, 3, 6]);
  });

  it('converts a legacy count of finished lessons', () => {
    localStorage.setItem('sca_local_progress', '2');
    // Old lessons 1 and 2: Set up (1) and Withdraw (now 6).
    expect(getLocalLessons()).toEqual([1, 6]);
  });
});
