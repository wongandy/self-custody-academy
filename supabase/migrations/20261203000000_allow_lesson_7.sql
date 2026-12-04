/*
# Allow Lesson 7 in saved progress

1. Changes to Tables
- `learning_progress.completed_lessons`: the CHECK constraint now allows lesson
  numbers 1–7 (was 1–6), for the new "Store your recovery phrase" lesson.

2. Security
- No changes to RLS policies.

3. Important Notes
- Existing rows are untouched: the lesson is appended, so no renumbering.
- Apply before (or with) the app build that ships Lesson 7, or saving Lesson 7
  to an account fails the check.
*/

ALTER TABLE learning_progress DROP CONSTRAINT IF EXISTS learning_progress_completed_lessons_check;

ALTER TABLE learning_progress ADD CONSTRAINT learning_progress_completed_lessons_check
  CHECK (completed_lessons <@ ARRAY[1, 2, 3, 4, 5, 6, 7]::smallint[]);
