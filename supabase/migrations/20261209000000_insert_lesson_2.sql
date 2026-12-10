/*
# Insert "Store your recovery phrase" as Lesson 2

1. Changes to Tables
- `learning_progress.completed_lessons`: lessons 2–6 each move up by one, to
  make room for the new Lesson 2.

     old  →  new
     1 Set up hardware wallet         → 1
       Store your recovery phrase     → 2 (new)
     2 Connect to wallet software     → 3
     3 Receiving Bitcoin              → 4
     4 Recover hardware wallet        → 5
     5 Withdraw Bitcoin from exchange → 6
     6 Sending Bitcoin                → 7

2. Security
- No changes to RLS policies.

3. Important Notes
- Needs the 1–7 CHECK from 20261203000000_allow_lesson_7.sql, which runs first.
- Run this ONCE, and deploy it together with the app build that has seven
  lessons: an older build would keep writing six-lesson numbers. Running it
  twice would shift everyone's progress twice.
- The browser copy of guest progress is converted by the app itself
  (src/lib/localProgress.ts, insertLesson2), which uses the same mapping.
*/

UPDATE learning_progress
SET completed_lessons = ARRAY(
  SELECT DISTINCT CASE WHEN n >= 2 THEN n + 1 ELSE n END
  FROM unnest(completed_lessons) AS n
  ORDER BY 1
)::smallint[]
WHERE completed_lessons && ARRAY[2, 3, 4, 5, 6]::smallint[];
