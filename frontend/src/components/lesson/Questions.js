import React, { useState, useRef } from 'react';
import { ArrowRight, Check, RotateCcw, Volume2, X } from 'lucide-react';
import { shuffle } from '../../utils/lessonPlan';

export function Listen({ text, onHeard, label = 'Listen' }) {
  const [unavailable, setUnavailable] = useState(false);
  const play = () => {
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
      setUnavailable(true);
      return;
    }
    const voice = new SpeechSynthesisUtterance(text);
    voice.lang = 'en-IN';
    voice.rate = 0.85;
    voice.onend = () => onHeard?.();
    voice.onerror = () => setUnavailable(true);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(voice);
  };
  return unavailable ? <span className="text-sm text-amber-200">Audio unavailable · Read aloud</span> : (
    <button type="button" onClick={play} className="inline-flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold bg-sky-400/10 text-sky-200 hover:bg-sky-400/20">
      <Volume2 size={17} /> {label}
    </button>
  );
}

export function Continue({ onClick, disabled, children = 'Continue' }) {
  return <button disabled={disabled} onClick={onClick} className="btn-primary w-full flex justify-center items-center gap-2 disabled:opacity-50">
    {children} <ArrowRight size={17} />
  </button>;
}

function Choice({ question, listening, onAnswer, last }) {
  const [answers] = useState(() => shuffle(question.options));
  const [selected, setSelected] = useState(null);
  const [heard, setHeard] = useState(!listening);
  const [showText, setShowText] = useState(!listening);
  const correct = selected === question.answer;
  return (
    <>
      {listening && (
        <div className="space-y-3">
          <p lang="hi" className="text-slate-300">वाक्य सुनें और उसका सही अर्थ चुनें।</p>
          <div className="flex flex-wrap gap-3 items-center">
            <Listen text={question.prompt} onHeard={() => setHeard(true)} label={heard ? 'Listen again' : 'Play sentence'} />
            <button className="text-sm text-blue-200 underline underline-offset-4" onClick={() => { setShowText(true); setHeard(true); }}>Read transcript</button>
          </div>
        </div>
      )}
      {(showText || selected) && <p className="text-xl font-bold break-words">{question.prompt}</p>}
      {heard && (
        <div className="space-y-2">
          {answers.map((option, i) => {
            const right = selected && option === question.answer;
            const wrong = selected === option && !right;
            return (
              <button key={option} disabled={!!selected} onClick={() => setSelected(option)}
                className={`flex items-center gap-3 w-full text-left p-3 rounded-xl border font-medium ${right ? 'border-emerald-400 bg-emerald-500/10' : wrong ? 'border-rose-400 bg-rose-500/10' : 'border-white/10 bg-white/5 enabled:hover:border-blue-400'}`}>
                <span className="text-xs text-slate-300">{'ABCDE'[i]}</span>
                <span lang={/[अ-ह]/.test(option) ? 'hi' : 'en'}>{option}</span>
                {right && <Check className="ml-auto shrink-0 text-emerald-300" size={18} />}
                {wrong && <X className="ml-auto shrink-0 text-rose-300" size={18} />}
              </button>
            );
          })}
        </div>
      )}
      {selected && <>
        <div role="status" className="p-3 rounded-xl bg-slate-950/60 space-y-1">
          <p className={correct ? 'text-emerald-300' : 'text-amber-200'}>{correct ? 'Correct!' : 'Answer · ' + question.answer}</p>
          <p className="text-slate-200 text-sm leading-relaxed" lang="hi">{question.explanation}</p>
        </div>
        <Continue onClick={() => onAnswer(correct)}>{last && correct ? 'Finish' : correct ? 'Next' : 'Review again'}</Continue>
      </>}
    </>
  );
}

export default function Questions({ items, listening, finish, assessment = false }) {
  const heading = useRef(null);
  const [queue, setQueue] = useState(() => items.map((_, i) => i));
  const [missed, setMissed] = useState([]);
  const [attempt, setAttempt] = useState(0);
  const current = queue[0];
  const question = items[current];
  const result = { total: items.length, missed };
  const next = correct => {
    const rest = queue.slice(1);
    if (!correct) {
      if (!missed.includes(current)) setMissed([...missed, current]);
      rest.push(current);
    }
    setQueue(rest);
    setAttempt(attempt + 1);
    requestAnimationFrame(() => heading.current?.scrollIntoView?.({ block: 'nearest' }));
  };

  if (!question) return (
    <div className="space-y-4" role="status">
      <p className="flex items-center gap-2 text-emerald-300 font-bold"><Check size={18} /> {missed.length ? 'All corrections complete' : 'All correct'}</p>
      {assessment && <p className="text-2xl font-bold">{items.length - missed.length}/{items.length} <span className="text-sm text-slate-300">on the first try</span></p>}
      {missed.map(i => <div className="text-sm bg-white/5 rounded-xl p-3" key={i}>
        <p className="text-slate-300">Day {items[i].day} · {items[i].prompt}</p>
        <p className="mt-1 font-semibold">{items[i].answer}</p>
      </div>)}
      {finish(assessment ? result : undefined)}
    </div>
  );
  return (
    <>
      <div ref={heading} className="flex flex-wrap items-center gap-2 text-sm text-blue-200 font-semibold scroll-mt-24">
        {missed.includes(current) && <RotateCcw size={15} />}
        {question.label} · Day {question.day}
        {items.length > 1 && <span className="ml-auto text-slate-300 text-xs">{queue.length} left</span>}
      </div>
      <Choice key={attempt} question={question} listening={listening} onAnswer={next} last={queue.length === 1} />
    </>
  );
}
