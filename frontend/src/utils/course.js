export const PHASES = ['Foundations', 'Daily Life', 'Work & Study', 'Fluency', 'Advanced', 'Mastery'];
export const DAYS_PER_PHASE = 10;
export const phaseOf = day => Math.ceil(day / DAYS_PER_PHASE);

export function phaseCounts(days = []) {
  const counts = PHASES.map(() => 0);
  for (const day of new Set(days)) {
    if (Number.isInteger(day) && day > 0 && day <= PHASES.length * DAYS_PER_PHASE) {
      counts[phaseOf(day) - 1]++;
    }
  }
  return counts;
}
