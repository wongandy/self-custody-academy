// Progress dots at the top of a mentor's bubble. They show when the mentor explains one topic
// over several lines; lines where the learner acts (open the box, click a tab, press a device
// button) and lines on their own get none. The current line is a bar.

export type DotRun = { total: number; current: number };

/** Where `message` sits among the lesson's multi-line explanations, or null for any other line. */
export function dotRunFor(message: string, runs: readonly (readonly string[])[]): DotRun | null {
  for (const run of runs) {
    if (run.length < 2) continue;
    const current = run.indexOf(message);
    if (current !== -1) return { total: run.length, current };
  }
  return null;
}

export default function MentorDots({ run }: { run: DotRun | null }) {
  if (!run) return null;
  return (
    <div className="mentor-dots" aria-hidden="true">
      {Array.from({ length: run.total }, (_, i) => (
        <span key={i} className={`mentor-dot${i === run.current ? ' active' : i < run.current ? ' seen' : ''}`} />
      ))}
    </div>
  );
}
