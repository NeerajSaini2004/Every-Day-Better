import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, RotateCcw, Volume2 } from 'lucide-react';

const questions = [
  {
    prompt: 'मेरा नाम रिया है।',
    options: ['I name is Riya.', 'My name is Riya.', 'My name are Riya.'],
    answer: 1,
    hint: 'अपना नाम बताने के लिए “My name is…” बोलें।',
  },
  {
    prompt: 'मैं दिल्ली से हूँ।',
    options: ['I am from Delhi.', 'I am in Delhi.', 'I from Delhi.'],
    answer: 0,
    hint: '“From” बताता है आप कहाँ से हैं। “In” बताता है आप कहाँ हैं।',
  },
  {
    prompt: 'मुझे पढ़ना पसंद है।',
    options: ['I likes reading.', 'I like read.', 'I like reading.'],
    answer: 2,
    hint: '“I” के साथ “like” आता है। इसके बाद “reading” या “to read” कह सकते हैं।',
  },
];

export default function TrialLesson({ signedIn }) {
  const [step, setStep] = useState(0);
  const [choice, setChoice] = useState(null);
  const [score, setScore] = useState(0);
  const [audioError, setAudioError] = useState(false);
  const question = questions[step];
  const answered = choice !== null;
  const correct = choice === question?.answer;

  const listen = () => {
    const speech = new SpeechSynthesisUtterance(question.options[question.answer]);
    speech.lang = 'en-IN';
    speech.rate = 0.85;
    speech.onerror = () => setAudioError(true);
    window.speechSynthesis.speak(speech);
  };

  return (
    <section id="try-lesson" tabIndex={-1} aria-label="Free lesson"
      className="scroll-mt-20 rounded-3xl bg-gray-900 border border-blue-300/20 shadow-2xl shadow-blue-950/40 text-left p-5 sm:p-7 w-full max-w-md mx-auto">
      <div className="flex justify-between items-center gap-2 text-sm font-semibold">
        <span className="text-blue-300">Free lesson · Introductions</span>
        <span className="text-gray-300">{Math.min(step + 1, questions.length)} / {questions.length}</span>
      </div>
      <div className="flex gap-1.5 mt-3 mb-6" aria-hidden="true">
        {questions.map((q, i) => <div key={q.prompt} className={`h-1 flex-1 rounded-full ${i < step ? 'bg-green-400' : i === step ? 'bg-blue-400' : 'bg-white/10'}`} />)}
      </div>
      {question ? (
        <>
          <div aria-live="polite">
            <p className="text-sm text-gray-300">How would you say this in English?</p>
            <h2 lang="hi" className="font-bold text-xl my-3">{question.prompt}</h2>
          </div>
          <div className="space-y-2">
            {question.options.map((option, i) => {
              const right = answered && i === question.answer;
              return (
                <button key={option} disabled={answered} onClick={() => {
                  setChoice(i);
                  if (i === question.answer) setScore(score + 1);
                }} className={`flex items-center gap-3 w-full rounded-xl border px-3 py-3 text-left text-sm font-medium
                  ${right ? 'border-green-400 bg-green-400/10' : i === choice ? 'border-red-400 bg-red-400/10' : 'border-white/10 bg-white/5 enabled:hover:border-blue-400'}`}>
                  <span className="text-gray-300">{'ABC'[i]}</span>{option}
                  {right && <Check size={18} className="ml-auto text-green-300" />}
                </button>
              );
            })}
          </div>
          <div role="status" className="mt-4 text-sm">
            {!answered ? <p className="text-gray-400">Choose one answer · बिना लॉगिन अभ्यास करें</p> : (
              <>
                <p className={correct ? 'text-green-300' : 'text-amber-200'}>
                  {correct ? 'Correct!' : 'Answer'} · {question.options[question.answer]}
                </p>
                <p lang="hi" className="mt-1 text-gray-200 leading-relaxed">{question.hint}</p>
                <div className="flex justify-between mt-4 gap-2">
                  {window.speechSynthesis && window.SpeechSynthesisUtterance && !audioError &&
                    <button onClick={listen} className="flex gap-2 items-center text-blue-300"><Volume2 size={18} /> Listen</button>}
                  <button className="btn-primary flex gap-2 items-center ml-auto" onClick={() => {
                    setStep(step + 1);
                    setChoice(null);
                  }}>{step === questions.length - 1 ? 'Finish' : 'Next'} <ArrowRight size={16} /></button>
                </div>
                {audioError && <p>Audio unavailable. Read the answer aloud.</p>}
              </>
            )}
          </div>
        </>
      ) : (
        <div aria-live="polite">
          <h2 className="font-bold text-xl mb-3">Lesson complete · {score}/{questions.length} correct</h2>
          <p lang="hi" className="text-gray-300 mb-4">अब अपने नाम, शहर और शौक के साथ ये तीन वाक्य बोलें।</p>
          {questions.map(q => <p key={q.prompt} className="mb-2">{q.options[q.answer]}</p>)}
          <Link to={signedIn ? '/dashboard' : '/register'} className="mt-6 btn-primary block text-center">{signedIn ? 'Open dashboard' : 'Start the 60-day challenge'}</Link>
          <button className="mx-auto mt-4 flex gap-2 items-center text-blue-300" onClick={() => {
            setStep(0);
            setScore(0);
          }}><RotateCcw size={16} /> Try again</button>
        </div>
      )}
    </section>
  );
}
