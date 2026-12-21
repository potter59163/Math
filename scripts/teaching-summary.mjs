// Input has already passed cohort, consent and topic filters. A problem is one
// learner + generated item, even if they reopen the lesson or tap several times.
export function teachingSummary(events) {
  const skills = new Map();
  const steps = new Map();
  for (const { alias, item_ref: ref, event, result, step } of events) {
    if (!ref?.skill || !Number.isInteger(ref.difficulty)) continue;
    const { skill, difficulty, seed, gv } = ref;
    const key = skill + '/' + difficulty;
    const problem = JSON.stringify([alias, seed, gv, ref.target, ref.targetVariant]);
    if (!skills.has(key))
      skills.set(key, {
        skill,
        difficulty,
        learners: new Set(),
        problems: new Set(),
        lesson_views: 0,
        help_presses: 0,
        help_problems: new Set(),
        guided_problems: new Set(),
        helped_exits: 0,
      });
    const row = skills.get(key);
    row.learners.add(alias);
    row.problems.add(problem);
    if (event === 'lesson_view') row.lesson_views++;
    if (event === 'ask_help') {
      row.help_presses++;
      row.help_problems.add(problem);
      if (result === 'guided') row.guided_problems.add(problem);
      if (result === 'helped') row.helped_exits++;
    }
    if (event !== 'guided_step' || !Number.isInteger(step) || step < 0) continue;
    row.guided_problems.add(problem);
    const id = key + '/' + step;
    if (!steps.has(id))
      steps.set(id, {
        skill,
        difficulty,
        step: step + 1,
        problems: new Set(),
        wrong_problems: new Set(),
        wrong_picks: 0,
        right_picks: 0,
        reveals: 0,
      });
    const line = steps.get(id);
    line.problems.add(problem);
    if (result === 'wrong') {
      line.wrong_problems.add(problem);
      line.wrong_picks++;
    }
    if (result === 'right') line.right_picks++;
    if (result === 'reveal') line.reveals++;
  }
  const rows = (map) =>
    [...map.values()]
      .sort(
        (a, b) =>
          a.skill.localeCompare(b.skill) ||
          a.difficulty - b.difficulty ||
          (a.step ?? 0) - (b.step ?? 0),
      )
      .map((row) =>
        Object.fromEntries(
          Object.entries(row).map(([key, value]) => [
            key,
            value instanceof Set ? value.size : value,
          ]),
        ),
      );
  return { summary: rows(skills), guided: rows(steps) };
}
