import React, { useEffect, useState } from 'react';
import { Check, Download, Mic, RotateCcw, Square, X } from 'lucide-react';
import { getDayWords } from '../../utils/dailyWords';
import { hindiMeanings } from '../../data/hindiMeanings';
import { lessons } from '../../data/lessons';
import { checkQuestions, grammarQuestion, meaningQuestion, shuffle, wordQuestion } from '../../utils/lessonPlan';
import { useRecorder } from '../../hooks/useRecorder';
import Questions, { Continue, Listen } from './Questions';

function Words({ day, plan, finish }) {
  const [practice, setPractice] = useState(false);
  const words = getDayWords(day);
  const reviews = plan.reviewDays.map((d, i) => wordQuestion(d, (day + i) % 5));
  if (practice) return (
    <>
      <button onClick={() => setPractice(false)} className="text-sm text-blue-200 underline">Study the words again</button>
      <Questions items={[...words.map((_, i) => wordQuestion(day, i)), ...reviews]} finish={finish} />
    </>
  );
  return (
    <>
      <p className="text-sm text-slate-300" lang="hi">हर शब्द सुनें और बोलें। फिर बिना देखे उसका अर्थ चुनें।</p>
      <div className="divide-y divide-white/10">
        {words.map(word => (
          <div className="flex items-center justify-between gap-2 py-3" key={word}>
            <div className="min-w-0 break-words">
              <p className="font-bold capitalize">{word}</p>
              <p className="text-slate-300 mt-1" lang="hi">{hindiMeanings[word]}</p>
            </div>
            <Listen text={word} />
          </div>
        ))}
      </div>
      {reviews.length > 0 && <p className="text-sm text-teal-200">Plus a word from each earlier lesson · {plan.reviewDays.map(d => 'Day ' + d).join(', ')}</p>}
      <Continue onClick={() => setPractice(true)}>Check my recall</Continue>
    </>
  );
}

function Builder({ lesson, plan, finish }) {
  const [bank] = useState(() => {
    const tokens = lesson.text.split(' ');
    const mixed = shuffle(tokens);
    return mixed.join(' ') === lesson.text ? tokens.reverse() : mixed;
  });
  const [picked, setPicked] = useState([]);
  const [checked, setChecked] = useState(false);
  const sentence = picked.map(i => bank[i]).join(' ');
  const correct = checked && sentence === lesson.text;
  const change = next => {
    setPicked(next);
    setChecked(false);
  };
  return (
    <>
      <p className="text-sm text-slate-300">Tap the words to rebuild the sentence you heard. Tap again to remove.</p>
      <p className="font-semibold text-xl" lang="hi">{lesson.hindi}</p>
      {plan.beginner && <p className="text-sm text-sky-200">Start with “{lesson.text.split(' ')[0]}”</p>}
      <div className="rounded-2xl border border-dashed border-blue-400/40 min-h-24 p-3 bg-blue-400/5 flex flex-wrap content-start gap-2">
        {!picked.length && <p className="text-slate-400 text-sm" lang="hi">शब्द चुनकर वाक्य बनाएँ</p>}
        {picked.map(i => <button key={i} disabled={correct} className="px-3 py-2 rounded-lg bg-blue-500/25 inline-flex items-center gap-1"
          onClick={() => change(picked.filter(index => index !== i))}>{bank[i]} {!correct && <X size={13} />}</button>)}
      </div>
      {!correct && <div className="flex gap-2 flex-wrap">
        {bank.map((word, i) => <button key={i} disabled={picked.includes(i)} className="rounded-xl py-2.5 px-3 border border-white/15 bg-white/5 disabled:opacity-30 hover:border-blue-400"
          onClick={() => change([...picked, i])}>{word}</button>)}
      </div>}
      {checked && <div role="status" className={correct ? 'text-emerald-300' : 'text-amber-200'}>
        <p>{correct ? 'Exactly right. Read it aloud.' : 'Try this word order.'}</p>
        <p className="mt-2 font-bold">{lesson.text}</p>
      </div>}
      {correct ? finish() : <>
        <div className="flex justify-between">
          <button className="flex items-center gap-2 text-slate-300 text-sm" onClick={() => change([])}><RotateCcw size={15} /> Reset</button>
          <Listen text={lesson.text} />
        </div>
        <Continue disabled={picked.length !== bank.length || checked} onClick={() => setChecked(true)}>Check sentence</Continue>
      </>}
    </>
  );
}

function CompareRecording() {
  const [file, setFile] = useState(null);
  const [url, setUrl] = useState('');
  useEffect(() => {
    if (!file) return;
    const src = URL.createObjectURL(file);
    setUrl(src);
    return () => URL.revokeObjectURL(src);
  }, [file]);
  return (
    <div className="rounded-xl bg-white/5 p-4 space-y-3">
      <label className="block text-sm">Compare with a recording saved on this device
        <input type="file" accept="audio/*,.webm" className="mt-2 block w-full text-xs file:bg-slate-700 file:border-0 file:rounded-lg file:p-2 file:text-white" onChange={e => setFile(e.target.files[0])} />
      </label>
      {file && url && <audio controls className="w-full" src={url} />}
      <p className="text-sm text-slate-300">Compare pauses, clarity and how many ideas you can express. No old clip? Say your Day 1 introduction again.</p>
    </div>
  );
}

function Speak({ day, lesson, plan, finish }) {
  const recorder = useRecorder();
  const [reflected, setReflected] = useState(false);
  const [draft, setDraft] = useState('');
  const writing = [33, 43].includes(day);
  return (
    <>
      <div className="bg-sky-400/5 border border-sky-400/20 rounded-xl p-4 space-y-2">
        <p className="text-lg font-bold">{lesson.text}</p>
        <p lang="hi" className="text-slate-300">{lesson.hindi}</p>
        <Listen text={lesson.text} />
      </div>
      <p className="text-xs uppercase tracking-widest text-teal-300 font-semibold">Your turn · aim for {plan.seconds} sec</p>
      <p className="font-semibold">{lesson.prompt}</p>
      {day === 1 && <p className="text-sky-200">My name is ___. I am from ___. I like ___.</p>}
      {plan.beginner && <p className="text-slate-300 text-sm" lang="hi">पहले उदाहरण दोहराएँ। फिर अपनी बात एक छोटे वाक्य में कहें।</p>}
      <p className="text-sm text-slate-200">{plan.focus}</p>
      {plan.minutes >= 30 && <p className="text-sm text-slate-300">Second round · Add a reason or example. {plan.minutes === 45 && 'Then answer a follow-up question without reading your notes.'}</p>}
      {(writing || plan.minutes === 45) && <label className="block text-sm">Your draft · stays on this page
        <textarea rows={4} className="input-field mt-2" value={draft} onChange={e => setDraft(e.target.value)} placeholder={day === 33 ? 'Dear…' : 'Write your ideas here…'} />
      </label>}
      <div className="space-y-3">
        <button className="btn-secondary inline-flex items-center gap-2 text-sm" onClick={() => {
          window.speechSynthesis?.cancel();
          if (recorder.recording) recorder.stop();
          else recorder.start();
        }}>
          {recorder.recording ? <><Square size={16} className="text-rose-400" /> Stop recording</> : <><Mic size={16} /> {recorder.audioURL ? 'Record again' : 'Record a take'}</>}
        </button>
        <p className="text-xs leading-relaxed text-slate-300">Optional · Audio stays on this page. Download before leaving to compare later.</p>
        {recorder.error && <p role="alert" className="text-amber-200 text-sm">{recorder.error} You can practice aloud without recording.</p>}
        {recorder.audioURL && !recorder.recording && <>
          <audio controls className="w-full" src={recorder.audioURL} />
          <a href={recorder.audioURL} download={`English-Day-${day}.${recorder.extension}`} className="inline-flex items-center gap-2 text-blue-200 text-sm"><Download size={16} /> Save Day {day} audio</a>
        </>}
      </div>
      {(day % 10 === 0 || day === 58) && <CompareRecording />}
      <button disabled={recorder.recording} aria-pressed={reflected} className={`w-full text-left text-sm flex items-center gap-2 border p-3 rounded-xl ${reflected ? 'border-teal-400 text-teal-200' : 'border-white/20'}`} onClick={() => setReflected(!reflected)}>
        <span className="w-5 h-5 shrink-0 rounded border border-current">{reflected && <Check size={17} />}</span> I spoke aloud and repeated one difficult phrase.
      </button>
      {reflected && !recorder.recording && (!writing || draft.trim().split(/\s+/).length >= 5) && finish()}
      {writing && <p className="text-xs text-slate-300">Write at least five words in your draft and read it aloud to continue.</p>}
    </>
  );
}

export default function Exercises({ day, type, plan, finish }) {
  const lesson = lessons[day - 1];
  switch (type) {
    case 'vocabulary': return <Words day={day} plan={plan} finish={finish} />;
    case 'listening': return <Questions listening items={[meaningQuestion(day)]} finish={finish} />;
    case 'reading': return <Builder lesson={lesson} plan={plan} finish={finish} />;
    case 'grammar': return <Questions items={[grammarQuestion(day)]} finish={finish} />;
    case 'speaking': return <Speak day={day} lesson={lesson} plan={plan} finish={finish} />;
    case 'confidence': return <Questions assessment items={checkQuestions(day)} finish={finish} />;
    default: return null;
  }
}
