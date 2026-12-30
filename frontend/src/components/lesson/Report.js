import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Trophy } from 'lucide-react';
import { PHASES, DAYS_PER_PHASE } from '../../utils/course';
import { checkQuestions } from '../../utils/lessonPlan';
import Questions from './Questions';

export default function Report({ progress }) {
  const [review, setReview] = useState(false);
  const attempts = progress.filter(p => p.lessonCheck).sort((a, b) => b.dayNumber - a.dayNumber);
  const corrections = attempts.flatMap(({dayNumber, lessonCheck}) => {
    const items = checkQuestions(dayNumber);
    return lessonCheck.missed.map(i => items[i]).filter(Boolean);
  });
  const total = attempts.reduce((sum, p) => sum + p.lessonCheck.total, 0);
  const latest = corrections.slice(0, 10);
  return (
    <section className="glass-card space-y-4">
      <h2 className="flex gap-2 items-center font-semibold"><Trophy className="text-amber-300" size={19} /> Lesson report</h2>
      <p className="text-sm text-slate-300">{total
        ? `${total - corrections.length} of ${total} questions correct on the first try across ${attempts.length} lessons.`
        : 'Finish a lesson quiz to see your results. Each phase ends with a ten-question test.'}</p>
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
        {PHASES.map((name, i) => {
          const day = (i + 1) * DAYS_PER_PHASE;
          const result = attempts.find(p => p.dayNumber === day)?.lessonCheck;
          return <div key={name} className="rounded-xl bg-white/5 p-2 text-center">
            <p className="text-xs text-slate-300">Day {day}</p>
            {result ? <Link className="font-bold text-teal-300 underline underline-offset-4" to={`/day/${day}`}>{result.total - result.missed.length}/{result.total}</Link>
              : <p className="text-slate-400" aria-label="No test result">—</p>}
          </div>;
        })}
      </div>
      {corrections.length > 0 && <>
        <button className="text-sm text-blue-200 inline-flex items-center gap-2 py-1" onClick={() => setReview(!review)} aria-expanded={review}>
          {review ? 'Close review' : 'Practice recent mistakes · ' + latest.length} <ArrowRight size={14} />
        </button>
        {review && <div className="space-y-4">
          <p className="text-xs text-slate-300">Practice only · Your original score and XP stay the same.</p>
          <Questions items={latest} finish={() => <button className="btn-primary" onClick={() => setReview(false)}>Finish review</button>} />
        </div>}
      </>}
      {corrections.length > latest.length && <details>
        <summary className="text-sm cursor-pointer">All corrections ({corrections.length})</summary>
        <div className="mt-3 space-y-3 max-h-72 overflow-auto">{corrections.map((q, i) =>
          <p key={i} className="text-sm">Day {q.day} · {q.prompt} → <span className="text-teal-200">{q.answer}</span></p>)}</div>
      </details>}
    </section>
  );
}
