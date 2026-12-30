import React, { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronRight, Clock, Headphones, Lock, Mic, PenLine, Puzzle, Trophy, Zap } from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { isUnlocked } from '../utils/constants';
import { PHASES, phaseOf } from '../utils/course';
import { checkQuestions, isCheckpoint, practicePlan, steps } from '../utils/lessonPlan';
import Spinner from '../components/ui/Spinner';
import WritingFeedback from '../components/ui/WritingFeedback';
import DailyNews from '../components/ui/DailyNews';
import DailyQuote from '../components/ui/DailyQuote';
import Exercises from '../components/lesson/Exercises';
import { Continue } from '../components/lesson/Questions';

const shortLabels = ['Words', 'Listen', 'Build', 'Rules', 'Speak', 'Test'];
const icons = [BookOpen, Headphones, Puzzle, PenLine, Mic, Trophy];

export default function DayChallenge() {
  const day = Number(useParams().dayNumber);
  const { user } = useAuth();
  if (!Number.isInteger(day) || day < 1 || day > 60 || (!user.completedDays?.includes(day) && !isUnlocked(day, user))) {
    return <div className="max-w-lg mx-auto text-center p-8">
      <p className="mb-6">Choose an unlocked day to continue.</p>
      <Link to="/dashboard" className="btn-primary">Back to challenge</Link>
    </div>;
  }
  return <Lesson key={day} number={day} />;
}

function Lesson({ number }) {
  const { user, updateUser } = useAuth();
  const [day, setDay] = useState(null);
  const [progress, setProgress] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState('');
  const [active, setActive] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [extra, setExtra] = useState(false);
  const panel = useRef(null);

  useEffect(() => {
    let live = true;
    setError('');
    window.scrollTo(0, 0);
    Promise.all([api.get(`/days/${number}`, { timeout: 15000 }), api.get(`/progress/${number}`, { timeout: 15000 })])
      .then(([content, history]) => {
        if (!live) return;
        const tasks = steps.map(s => content.data.tasks.find(t => t.type === s.type));
        if (tasks.some(t => !t) || content.data.tasks.length !== steps.length) {
          setError('This lesson is missing a required activity. Please check the course data.');
          return;
        }
        const record = history.data;
        const first = tasks.findIndex(t => !record.tasks.some(p => p.taskId === t._id && p.completed));
        setDay({ ...content.data, tasks });
        setProgress(record);
        if (first === -1 && !record.isCompleted) {
          setError('Could not match this lesson to your saved activities.');
          return;
        }
        setActive(record.isCompleted ? null : first);
      })
      .catch(() => { if (live) setError('Could not load this day. Check your connection and try again.'); });
    return () => { live = false; window.speechSynthesis?.cancel(); };
  }, [number, attempt]);

  if (error) return <div role="alert" className="max-w-lg mx-auto p-6 text-center space-y-5">
    <p>{error}</p>
    <button className="btn-primary" onClick={() => setAttempt(n => n + 1)}>Retry</button>
    <Link to="/dashboard" className="block text-blue-300">Back to challenge</Link>
  </div>;
  if (!day) return <div className="flex justify-center py-20"><Spinner size={40} /></div>;

  const checkpoint = isCheckpoint(number);
  const plan = practicePlan(user, number);
  const phase = phaseOf(number);
  const done = day.tasks.map(task => progress.tasks.some(p => p.taskId === task._id && p.completed));
  const count = done.filter(Boolean).length;
  const task = day.tasks[active];
  const label = i => i === 5 && checkpoint ? 'Phase test' : steps[i].label;
  const quiz = progress.lessonCheck;
  const select = i => {
    window.speechSynthesis?.cancel();
    setSaveError('');
    setActive(i);
    requestAnimationFrame(() => {
      panel.current?.focus({ preventScroll: true });
      panel.current?.scrollIntoView({ block: 'start' });
    });
  };

  const save = async lessonCheck => {
    if (saving) return;
    if (done[active] && !(lessonCheck && !progress.lessonCheck)) {
      const next = done.indexOf(false);
      select(next === -1 ? null : next);
      return;
    }
    setSaving(true);
    setSaveError('');
    try {
      const { data } = await api.put(`/progress/${number}/task/${task._id}`, { completed: true, lessonCheck }, { timeout: 15000 });
      if (!data.progress.tasks.some(p => p.taskId === task._id && p.completed)) {
        setSaveError('Your task list changed. Please reload this lesson.');
        return;
      }
      setProgress(data.progress);
      updateUser(data.user);
      const next = day.tasks.findIndex(t => !data.progress.tasks.some(p => p.taskId === t._id && p.completed));
      select(next === -1 ? null : next);
    } catch {
      setSaveError('Progress could not be saved. Check your connection, then try saving again.');
    } finally {
      setSaving(false);
    }
  };

  const finish = result => (
    <div className="space-y-3">
      {saveError && <p role="alert" className="text-amber-200 text-sm">{saveError}</p>}
      <Continue onClick={() => save(result)} disabled={saving}>
        {saving ? 'Saving…' : done[active] ? 'Finish review' : saveError ? 'Retry save' : count === 5 ? 'Complete day' : 'Save & continue'}
      </Continue>
    </div>
  );

  return (
    <div className="mx-auto max-w-5xl px-4 pb-8 space-y-5">
      <div className="flex items-center justify-between text-sm text-slate-300">
        <Link to="/dashboard" className="inline-flex items-center gap-2 hover:text-white"><ArrowLeft size={17} /> Challenge</Link>
        <span>Phase {phase} · {PHASES[phase - 1]}</span>
      </div>

      <header className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-950 via-slate-900 to-teal-950 p-5 sm:p-7 border border-blue-300/15">
        <div aria-hidden="true" className="absolute -right-12 -top-24 w-64 h-64 rounded-full border-[30px] border-cyan-200/5" />
        <div className="relative flex items-center justify-between text-sm">
          <span className="font-semibold text-blue-200">Day {number} of 60</span>
          <span className="inline-flex items-center gap-1 text-amber-200 font-bold"><Zap size={15} />{progress.totalXPEarned || 0} / {day.totalXP} XP</span>
        </div>
        <h1 className="font-black text-2xl sm:text-3xl tracking-tight mt-3">{day.title}</h1>
        <div className="flex gap-3 flex-wrap items-center mt-2 text-sm text-slate-200">
          <span className="flex gap-1.5 items-center"><Clock size={14} />{plan.minutes} min plan</span>
          <span>{count} / 6 activities</span>
          {checkpoint && <span className="text-amber-200 font-semibold">10-day assessment</span>}
        </div>
        <div className="grid grid-cols-6 gap-1.5 mt-5" aria-hidden="true">
          {steps.map(({ type }, i) => <div key={type} className={`rounded-full h-1.5 ${done[i] ? 'bg-teal-300' : active === i ? 'bg-blue-400' : 'bg-white/10'}`} />)}
        </div>
      </header>

      <div className="grid md:grid-cols-[16rem_minmax(0,1fr)] gap-4 sm:gap-6 items-start">
        <nav aria-label="Lesson activities" className="grid grid-cols-6 md:grid-cols-1 gap-1.5 md:gap-2">
          {day.tasks.map((t, i) => {
            const locked = i === 5 && !done.slice(0, 5).every(Boolean);
            const Icon = locked ? Lock : done[i] ? Check : icons[i];
            return (
              <button key={t._id} disabled={locked || saving} onClick={() => select(i)} aria-current={active === i ? 'step' : undefined}
                aria-label={label(i) + (done[i] ? ' completed' : locked ? ' locked' : '')}
                className={`flex flex-col md:flex-row justify-center md:justify-start items-center gap-1 md:gap-3 rounded-xl min-h-[52px] md:p-3 text-sm border
                ${active === i ? 'bg-blue-500/15 border-blue-400/60 text-blue-200' : done[i] ? 'bg-teal-400/5 text-teal-300 border-teal-400/20' : 'text-slate-300 border-white/10 bg-white/5 enabled:hover:bg-white/10'}`}>
                <Icon size={18} />
                <span className="md:hidden text-[10px]">{shortLabels[i]}</span>
                <span className="hidden md:block text-left">{label(i)}</span>
                {active === i && <ChevronRight size={15} className="ml-auto hidden md:block" />}
              </button>
            );
          })}
        </nav>

        <section ref={panel} tabIndex={-1} className="min-w-0 scroll-mt-20 outline-none rounded-3xl bg-slate-900 border border-white/10 p-4 sm:p-6 space-y-4">
          {task ? (
            <>
              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-300">
                <span className="text-blue-300 uppercase tracking-widest">Step {active + 1} / 6 · {plan.targets[active]} min</span>
                <span>{done[active] ? 'Review · already saved' : task.xp + ' XP'}</span>
              </div>
              <h2 className="font-bold text-xl">{label(active)}</h2>
              {active === 5 && <p className="text-slate-300 text-sm">{checkpoint ? `One question from each day, Days ${number - 9}–${number}.` : 'Three questions from today’s lesson.'} Correct any missed answers to finish.</p>}
              <Exercises key={task._id} day={number} type={task.type} plan={plan} finish={finish} />
              {active !== 5 && !done[5] && <p className="text-xs text-slate-300">Complete all five activities to unlock the {checkpoint ? 'phase test' : 'quick check'}.</p>}
              {done[active] && progress.isCompleted && <button onClick={() => select(null)} className="text-blue-200 text-sm">Back to results</button>}
            </>
          ) : (
            <div className="space-y-5">
              <Trophy className="text-amber-300" size={36} />
              <h2 className="text-2xl font-black">{number === 60 ? 'You finished the 60-day challenge!' : `Day ${number} complete`}</h2>
              {quiz && <div className="rounded-2xl bg-teal-400/10 p-4 space-y-3">
                <p className="text-teal-200 font-bold">{quiz.total - quiz.missed.length}/{quiz.total} correct on your first try</p>
                {quiz.missed.map(index => {
                  const q = checkQuestions(number)[index];
                  return q && <div key={index} className="text-sm space-y-1">
                    <p>Day {q.day} · {q.prompt}</p><p className="text-teal-100">{q.answer}</p>
                  </div>;
                })}
              </div>}
              <Link className="btn-primary flex gap-2 items-center justify-center" to={number < 60 ? `/day/${number + 1}` : '/progress'}>
                {number < 60 ? 'Start Day ' + (number + 1) : 'View my report'} <ArrowRight size={16} />
              </Link>
              <p className="text-sm text-slate-300">Select any activity to practice again without changing your XP.</p>
            </div>
          )}
        </section>
      </div>
      <div className="flex justify-between items-center gap-3 text-sm text-blue-200">
        {number > 1 && <Link className="flex gap-1 items-center" to={`/day/${number - 1}`}><ArrowLeft size={15} />Day {number - 1}</Link>}
        <Link className="ml-auto" to="/progress">My progress →</Link>
      </div>
      <details className="rounded-2xl border border-white/10 p-4" onToggle={e => setExtra(e.currentTarget.open)}>
        <summary className="font-semibold cursor-pointer">Extra practice · Writing, news & more</summary>
        {extra && <div className="space-y-4 mt-4">
          {day.tasks.filter(t => ['speaking', 'reading'].includes(t.type)).map(t => (
            <div key={t._id} className="space-y-2 text-sm"><h3 className="font-bold">{t.title}</h3><p className="text-slate-300">{t.description}</p></div>
          ))}
          <WritingFeedback /><DailyNews /><DailyQuote />
        </div>}
      </details>
    </div>
  );
}
