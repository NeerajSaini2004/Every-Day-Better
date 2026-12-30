import { compareSentence } from '../utils/shadowing';
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Mic, MicOff, Play, Pause, RotateCcw, Volume2, CheckCircle, XCircle, Sparkles, Loader } from 'lucide-react';
import { useRecorder } from '../hooks/useRecorder';
import { useTimer } from '../hooks/useTimer';
import api from '../utils/api';
import { topics, shadowingSentences, pronunciationCards } from '../data/speakingData';

const todayTopicIdx = new Date().getDay() % topics.length;

// Speech Recognition hook
function useSpeechRecognition() {
  const [transcript, setTranscript] = useState('');
  const [listening, setListening] = useState(false);
  const [supported] = useState(() => 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window);
  const recogRef = useRef(null);

  useEffect(() => () => {
    if (recogRef.current) {
      recogRef.current.onend = null;
      recogRef.current.onerror = null;
      recogRef.current.onresult = null;
      recogRef.current.abort();
    }
  }, []);

  const start = useCallback((onResult, onFailure) => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const r = new SR();
    r.lang = 'en-US';
    r.interimResults = false;
    let received = false;
    r.onresult = (e) => {
      const text = e.results[0][0].transcript;
      received = true;
      setTranscript(text);
      onResult?.(text);
    };
    const finish = (event) => {
      if (recogRef.current !== r) return;
      recogRef.current = null;
      setListening(false);
      if (!received) onFailure?.(event?.error);
    };
    r.onend = finish;
    r.onerror = finish;
    recogRef.current = r;
    setListening(true);
    setTranscript('');
    try { r.start(); } catch { finish(); }
  }, []);

  const stop = useCallback(() => {
    recogRef.current?.stop();
    setListening(false);
  }, []);

  return { transcript, listening, supported, start, stop, setTranscript };
}

export default function Speaking() {
  const [selectedTopic, setSelectedTopic] = useState(topics[todayTopicIdx]);
  const [duration, setDuration] = useState(120);
  const [practiceTranscript, setPracticeTranscript] = useState('');
  const [aiFeedback, setAiFeedback] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [shadowIdx, setShadowIdx] = useState(0);
  const [shadowPhase, setShadowPhase] = useState('idle');
  const [shadowTranscript, setShadowTranscript] = useState('');
  const [shadowScores, setShadowScores] = useState([]);
  const [shadowError, setShadowError] = useState('');
  const utterance = useRef(null);
  useEffect(() => () => {
    if (utterance.current) {
      utterance.current.onend = null;
      utterance.current.onerror = null;
      window.speechSynthesis.cancel();
    }
  }, []);
  const recorder = useRecorder();
  const timer = useTimer(duration);
  const practiceSr = useSpeechRecognition();
  const shadowSr = useSpeechRecognition();
  const timerRef = useRef(null);

  // Reset timer when topic changes
  useEffect(() => { timer.reset(); }, [selectedTopic]); // eslint-disable-line

  // Sync timer when duration changes
  useEffect(() => { timer.reset(); }, [duration]); // eslint-disable-line

  // Auto-stop recording when timer finishes
  useEffect(() => {
    if (timer.done && recorder.recording) recorder.stop();
    if (timer.done && practiceSr.listening) practiceSr.stop();
  }, [timer.done]); // eslint-disable-line

  const getAIFeedback = async () => {
    if (!practiceTranscript.trim()) return;
    setAiLoading(true);
    setAiFeedback(null);
    try {
      const topicInfo = selectedTopic ? `Topic: "${selectedTopic.title}" — ${selectedTopic.prompt}` : 'Free speaking practice';
      const { data } = await api.post('/gemini/chat', {
        messages: [{
          role: 'user',
          content: `You are an English speaking coach for Indian students. Analyze this spoken English transcript and give feedback.

${topicInfo}

Transcript: "${practiceTranscript}"

Give feedback in this EXACT format (keep it short and clear):
SCORE: [0-100]
FLUENCY: [1 sentence]
GRAMMAR MISTAKES: [list up to 3 mistakes with corrections, or "None found"]
VOCABULARY: [1 sentence tip]
TIP: [1 actionable improvement tip]`
        }]
      });
      setAiFeedback(data.content);
    } catch {
      setAiFeedback('ERROR: Could not get feedback. Please try again.');
    }
    setAiLoading(false);
  };

  const parseFeedback = (text) => {
    const lines = text.split('\n').filter(Boolean);
    const get = (key) => lines.find(l => l.startsWith(key))?.replace(key, '').trim() || '';
    const score = parseInt(get('SCORE:')) || 0;
    return {
      score,
      fluency: get('FLUENCY:'),
      grammar: get('GRAMMAR MISTAKES:'),
      vocabulary: get('VOCABULARY:'),
      tip: get('TIP:'),
    };
  };

  const canPlay = Boolean(window.speechSynthesis && window.SpeechSynthesisUtterance);
  const speakSentence = (text) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    u.rate = 0.85;
    window.speechSynthesis.speak(u);
  };

  const handleShadowPlay = () => {
    setShadowError('');
    setShadowTranscript('');
    setShadowPhase('playing');
    const u = new SpeechSynthesisUtterance(shadowingSentences[shadowIdx].text);
    u.lang = 'en-US';
    u.rate = 0.8;
    utterance.current = u;
    u.onerror = () => {
      utterance.current = null;
      setShadowPhase('idle');
      setShadowError('Audio unavailable. Check your speech settings or try another browser.');
    };
    u.onend = () => {
      utterance.current = null;
      if (!shadowSr.supported) {
        setShadowPhase('idle');
        return;
      }
      setShadowPhase('listening');
      shadowSr.start((t) => {
        setShadowTranscript(t);
        setShadowPhase('result');
      }, (reason) => {
        setShadowPhase('idle');
        setShadowError(reason === 'not-allowed' ? 'Allow microphone access in your browser and try again.' : 'No speech detected. Check your microphone and connection, then try again.');
      });
    };
    window.speechSynthesis.speak(u);
  };

  const { score: shadowScore, missing, extra, outOfOrder } =
    compareSentence(shadowingSentences[shadowIdx].text, shadowTranscript);

  const handleShadowNext = () => {
    if (shadowPhase === 'result') setShadowScores(prev => [...prev, shadowScore]);
    setShadowIdx(i => (i + 1) % shadowingSentences.length);
    setShadowPhase('idle');
    setShadowError('');
    setShadowTranscript('');
  };

  const handleTopicClick = (topic) => {
    const isSame = selectedTopic?.id === topic.id;
    setSelectedTopic(isSame ? null : topic);
    if (!isSame) {
      setTimeout(() => timerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    }
  };

  const handleSpeakNow = () => {
    setAiFeedback(null);
    setPracticeTranscript('');
    timer.reset();
    setTimeout(() => {
      timer.start();
      recorder.start();
      if (practiceSr.supported) {
        practiceSr.start((t) => setPracticeTranscript(prev => prev ? prev + ' ' + t : t));
      }
    }, 50);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-black text-white">Speaking Practice 🎤</h1>
        <p className="text-gray-400 text-sm mt-1">Build confidence by speaking every day</p>
      </div>

      {/* Shadowing Mode */}
      <div className="glass-card">
        <div className="flex items-center justify-between mb-1">
          <h2 className="font-bold text-white">🪞 Shadowing Mode</h2>
          {shadowScores.length > 0 && (
            <span className="text-xs text-gray-400 bg-white/5 px-3 py-1 rounded-full">
              Avg: {Math.round(shadowScores.reduce((a, b) => a + b, 0) / shadowScores.length)}% • {shadowScores.length} done
            </span>
          )}
        </div>
        <p className="text-sm text-gray-300 mb-4">Listen and repeat. The score checks words and order in the transcript, not pronunciation.</p>

        {/* Sentence display */}
        <div className="bg-white/5 rounded-xl p-4 mb-4 text-center">
          <div className="flex items-center justify-center gap-2 mb-2">
            <span className="text-xs bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded-full">{shadowingSentences[shadowIdx].category}</span>
            <span className="text-xs text-gray-500">{shadowIdx + 1} / {shadowingSentences.length}</span>
          </div>
          {shadowPhase === 'playing'
            ? <p className="text-white text-base font-medium animate-pulse">🔊 Listen carefully...</p>
            : <p className="text-white text-base font-medium">{shadowingSentences[shadowIdx].text}</p>
          }
        </div>

        {shadowPhase === 'idle' && (
          <div className="text-center">
            {canPlay && (
              <button onClick={handleShadowPlay} className="flex items-center gap-2 mx-auto bg-blue-500/20 text-blue-300 hover:bg-blue-500/30 px-6 py-3 rounded-xl font-semibold">
                <Volume2 size={18} /> {shadowSr.supported ? 'Play & Shadow' : 'Listen'}
              </button>
            )}
            {(!canPlay || !shadowSr.supported) && <p className="text-sm text-gray-300 mt-3">Voice scoring is unavailable here. Practice reading aloud.</p>}
            {shadowError && <p role="alert" className="text-sm text-amber-200 mt-3">{shadowError}</p>}
            {(!canPlay || !shadowSr.supported || shadowError) && <button className="mt-3 btn-secondary" onClick={handleShadowNext}>Next sentence</button>}
          </div>
        )}

        {shadowPhase === 'playing' && (
          <p className="text-center text-sm text-gray-400 animate-pulse">🎧 Listening... get ready to repeat</p>
        )}

        {shadowPhase === 'listening' && (
          <div className="text-center space-y-2">
            <p className="text-sm text-red-400 font-semibold animate-pulse">🎤 Now repeat the sentence!</p>
            <p className="text-xs text-gray-500">Speak clearly and naturally</p>
          </div>
        )}

        {shadowPhase === 'result' && (
          <div className="space-y-3">
            <div className="bg-white/5 rounded-xl px-4 py-2">
              <p className="text-xs text-gray-500 mb-1">You said:</p>
              <p className="text-xs text-gray-300 italic">"{shadowTranscript}"</p>
            </div>
            <div className="flex items-center gap-3">
              {shadowScore === 100
                ? <CheckCircle size={18} className="text-green-400 shrink-0" />
                : <XCircle size={18} className="text-red-400 shrink-0" />}
              <div className="flex-1 bg-white/10 rounded-full h-2">
                <div className={`h-2 rounded-full transition-all ${
                  shadowScore === 100 ? 'bg-green-400' : shadowScore >= 50 ? 'bg-yellow-400' : 'bg-red-400'
                }`} style={{ width: `${shadowScore}%` }} />
              </div>
              <span className={`text-sm font-black ${
                shadowScore === 100 ? 'text-green-400' : shadowScore >= 50 ? 'text-yellow-400' : 'text-red-400'
              }`}>{shadowScore}%</span>
            </div>
            <div role="status" className="space-y-1 text-sm text-gray-200">
              <p>{shadowScore === 100 ? 'Exact match!' : 'Compare your answer with the sentence above.'}</p>
              {outOfOrder && <p className="text-amber-200">Check the word order.</p>}
              {missing.length > 0 && <p>Missing words · {missing.join(', ')}</p>}
              {extra.length > 0 && <p>Extra words · {extra.join(', ')}</p>}
            </div>
            <div className="flex gap-2 justify-center">
              <button onClick={handleShadowPlay} className="btn-secondary text-sm px-4">Try again</button>
              <button onClick={handleShadowNext} className="btn-primary text-sm px-4">Next →</button>
            </div>
          </div>
        )}
      </div>

      {/* Speaking Timer + Recorder */}
      <div className="glass-card" ref={timerRef}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-white">⏱️ Speaking Timer</h2>
          {selectedTopic && (
            <span className="text-xs text-gray-400 bg-white/5 px-3 py-1 rounded-full">{selectedTopic.icon} {selectedTopic.title}</span>
          )}
        </div>

        {selectedTopic && (
          <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl px-4 py-3 mb-4 flex flex-col sm:flex-row items-start justify-between gap-3">
            <p className="text-sm text-blue-200">{selectedTopic.prompt}</p>
            {(!timer.running && !timer.done) && (
              <button onClick={handleSpeakNow} className="shrink-0 bg-green-500/20 text-green-400 hover:bg-green-500/30 text-xs font-bold px-3 py-1.5 rounded-lg transition-all">
                Speak Now ▶
              </button>
            )}
          </div>
        )}

        {/* Live transcript while speaking */}
        {timer.running && practiceTranscript && (
          <div className="bg-white/5 rounded-xl px-4 py-2 mb-3">
            <p className="text-xs text-gray-500 mb-1">📝 Live transcript:</p>
            <p className="text-xs text-gray-300 italic">"{practiceTranscript}"</p>
          </div>
        )}

        {/* State Machine Status Pill */}
        <div className="flex items-center justify-center gap-2 mb-4">
          <div className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-bold transition-all ${
            aiLoading
              ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
              : timer.running && recorder.recording
              ? 'bg-red-500/20 text-red-400 border border-red-500/30 animate-pulse'
              : !timer.running && timer.seconds > 0 && !timer.done
              ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
              : timer.done
              ? 'bg-green-500/20 text-green-400 border border-green-500/30'
              : 'bg-white/5 text-gray-400 border border-white/10'
          }`}>
            <span className="w-2 h-2 rounded-full bg-current" />
            {aiLoading
              ? 'Step: Analyzing Speech with AI'
              : timer.running && recorder.recording
              ? 'Step: Recording Voice & Transcribing...'
              : !timer.running && timer.seconds > 0 && !timer.done
              ? 'Step: Paused'
              : timer.done
              ? 'Step: Completed — Ready for Feedback'
              : 'Step: Ready to Speak'}
          </div>
        </div>

        {/* Duration selector */}
        <div className="flex items-center gap-2 mb-4 justify-center">
          <span className="text-xs text-gray-500">Duration:</span>
          {[60, 120, 180, 300].map((d) => (
            <button
              key={d}
              onClick={() => setDuration(d)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                duration === d ? 'bg-blue-600 text-white' : 'bg-white/5 text-gray-400 hover:bg-white/10'
              }`}
            >
              {d === 60 ? '1 min' : d === 120 ? '2 min' : d === 180 ? '3 min' : '5 min'}
            </button>
          ))}
        </div>

        {/* Timer display */}
        <div className="text-center mb-3">
          <p className={`text-6xl font-black font-mono transition-colors ${
            timer.done ? 'text-green-400' : timer.seconds <= 10 && timer.running ? 'text-red-400 animate-pulse' : 'text-white'
          }`}>
            {timer.format()}
          </p>
          <p className="text-gray-500 text-sm mt-1">
            {timer.done ? '🎉 Great job! You spoke for the full time!' : timer.running ? 'Keep speaking — don\'t stop!' : 'Press Start when ready'}
          </p>
        </div>

        {/* Progress bar */}
        <div className="w-full bg-white/10 rounded-full h-2 mb-4">
          <div
            className={`h-2 rounded-full transition-all duration-1000 ${
              timer.done ? 'bg-green-400' : timer.seconds <= 10 ? 'bg-red-400' : 'bg-blue-500'
            }`}
            style={{ width: `${(timer.seconds / duration) * 100}%` }}
          />
        </div>

        <div className="flex gap-3 justify-center mb-4">
          <button
            onClick={() => {
              if (timer.running) {
                timer.pause();
                if (recorder.recording) recorder.stop();
              } else {
                timer.start();
                if (!recorder.recording) recorder.start();
              }
            }}
            disabled={timer.done}
            className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold transition-all disabled:opacity-40 ${
              timer.running ? 'bg-yellow-500/20 text-yellow-400' : 'bg-green-500/20 text-green-400'
            }`}
          >
            {timer.running ? <><Pause size={18} /> Pause</> : <><Play size={18} /> Start</>}
          </button>
          <button
            onClick={() => { timer.reset(); if (recorder.recording) recorder.stop(); }}
            className="flex items-center gap-2 px-4 py-3 rounded-xl bg-white/10 text-gray-400 hover:bg-white/20 font-semibold transition-all"
          >
            <RotateCcw size={18} />
          </button>
        </div>

        {/* AI Feedback Button + Result */}
        {(timer.done || practiceTranscript) && !timer.running && (
          <div className="border-t border-white/10 pt-4 mb-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-semibold text-gray-300">🤖 AI Pronunciation Feedback</p>
              {practiceTranscript && (
                <button
                  onClick={getAIFeedback}
                  disabled={aiLoading || !practiceTranscript.trim()}
                  className="flex items-center gap-2 bg-purple-500/20 text-purple-400 hover:bg-purple-500/30 disabled:opacity-50 px-4 py-2 rounded-xl text-sm font-semibold transition-all"
                >
                  {aiLoading ? <><Loader size={14} className="animate-spin" /> Analyzing...</> : <><Sparkles size={14} /> Get Feedback</>}
                </button>
              )}
            </div>

            {!practiceTranscript && (
              <p className="text-xs text-gray-500">💡 Press "Speak Now ▶" above to start — your speech will be captured automatically</p>
            )}

            {practiceTranscript && !aiFeedback && !aiLoading && (
              <div className="bg-white/5 rounded-xl px-4 py-2">
                <p className="text-xs text-gray-500 mb-1">Your speech captured:</p>
                <p className="text-xs text-gray-300 italic">"{practiceTranscript}"</p>
              </div>
            )}

            {aiFeedback && (() => {
              if (aiFeedback.startsWith('ERROR:')) return <p className="text-xs text-red-400">{aiFeedback}</p>;
              const fb = parseFeedback(aiFeedback);
              return (
                <div className="space-y-3">
                  {/* Score */}
                  <div className="flex items-center gap-3">
                    <div className={`text-3xl font-black ${
                      fb.score >= 80 ? 'text-green-400' : fb.score >= 60 ? 'text-yellow-400' : 'text-red-400'
                    }`}>{fb.score}<span className="text-sm font-normal text-gray-500">/100</span></div>
                    <div className="flex-1">
                      <div className="bg-white/10 rounded-full h-2">
                        <div className={`h-2 rounded-full transition-all ${
                          fb.score >= 80 ? 'bg-green-400' : fb.score >= 60 ? 'bg-yellow-400' : 'bg-red-400'
                        }`} style={{ width: `${fb.score}%` }} />
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        {fb.score >= 80 ? '🎉 Excellent!' : fb.score >= 60 ? '👍 Good, keep improving' : '💪 Keep practicing!'}
                      </p>
                    </div>
                  </div>
                  {/* Details */}
                  <div className="grid grid-cols-1 gap-2">
                    {fb.fluency && (
                      <div className="bg-blue-500/10 rounded-xl px-3 py-2">
                        <p className="text-xs text-blue-400 font-semibold mb-0.5">🗣️ Fluency</p>
                        <p className="text-xs text-gray-300">{fb.fluency}</p>
                      </div>
                    )}
                    {fb.grammar && (
                      <div className="bg-red-500/10 rounded-xl px-3 py-2">
                        <p className="text-xs text-red-400 font-semibold mb-0.5">✏️ Grammar</p>
                        <p className="text-xs text-gray-300">{fb.grammar}</p>
                      </div>
                    )}
                    {fb.vocabulary && (
                      <div className="bg-yellow-500/10 rounded-xl px-3 py-2">
                        <p className="text-xs text-yellow-400 font-semibold mb-0.5">📚 Vocabulary</p>
                        <p className="text-xs text-gray-300">{fb.vocabulary}</p>
                      </div>
                    )}
                    {fb.tip && (
                      <div className="bg-green-500/10 rounded-xl px-3 py-2">
                        <p className="text-xs text-green-400 font-semibold mb-0.5">💡 Tip</p>
                        <p className="text-xs text-gray-300">{fb.tip}</p>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* Voice Recorder */}
        <div className="border-t border-white/10 pt-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-semibold text-gray-300">🎙️ Voice Recorder</p>
            {recorder.recording && <span className="flex items-center gap-1 text-red-400 text-xs animate-pulse"><span className="w-2 h-2 bg-red-400 rounded-full" /> Recording</span>}
          </div>
          <div className="flex gap-3">
            <button onClick={recorder.recording ? recorder.stop : recorder.start} className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all ${recorder.recording ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30' : 'bg-blue-500/20 text-blue-400 hover:bg-blue-500/30'}`}>
              {recorder.recording ? <><MicOff size={16} /> Stop</> : <><Mic size={16} /> Record</>}
            </button>
            {recorder.audioURL && (
              <button onClick={recorder.clear} className="px-4 py-2.5 rounded-xl bg-white/10 text-gray-400 hover:bg-white/20 text-sm font-semibold">Clear</button>
            )}
          </div>
          {recorder.error && <p className="mt-2 text-xs text-red-400">{recorder.error}</p>}
          {recorder.audioURL && (
            <div className="mt-3">
              <p className="text-xs text-gray-500 mb-1">Your recording:</p>
              <audio src={recorder.audioURL} controls className="w-full rounded-lg" />
            </div>
          )}
        </div>
      </div>

      {/* Pronunciation Word Cards */}
      <div className="glass-card">
        <h2 className="font-bold text-white mb-4">🅰️ Pronunciation Cards</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {pronunciationCards.map((card) => (
            <div key={card.word} className="bg-white/5 rounded-xl p-3 flex items-start gap-3">
              <button disabled={!canPlay} onClick={() => speakSentence(card.word)} className="p-2 rounded-lg bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 shrink-0 transition-all">
                <Volume2 size={14} />
              </button>
              <div>
                <p className="font-bold text-white text-sm">{card.word}</p>
                <p className="text-xs text-blue-300 font-mono">{card.phonetic}</p>
                <p className="text-xs text-gray-500 mt-0.5">{card.tip}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Speaking Topics */}
      <div>
        <h2 className="font-bold text-white mb-4">📋 Speaking Topics <span className="text-xs text-gray-500 font-normal ml-1">{topics.length} topics</span></h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {topics.map((topic, idx) => (
            <div
              key={topic.id}
              onClick={() => handleTopicClick(topic)}
              className={`glass-card cursor-pointer transition-all duration-300 hover:scale-[1.02] ${selectedTopic?.id === topic.id ? 'border-blue-500/50 bg-blue-500/5' : 'hover:border-white/20'}`}
            >
              <div className="flex items-start gap-3">
                <span className="text-2xl">{topic.icon}</span>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <h3 className="font-semibold text-white text-sm">{topic.title}</h3>
                    <span className={`badge text-xs ${topic.level === 'Beginner' ? 'bg-green-500/20 text-green-400' : topic.level === 'Intermediate' ? 'bg-yellow-500/20 text-yellow-400' : 'bg-red-500/20 text-red-400'}`}>{topic.level}</span>
                    {idx === todayTopicIdx && <span className="badge text-xs bg-purple-500/20 text-purple-400">📌 Today</span>}
                  </div>
                  {selectedTopic?.id === topic.id && (
                    <p className="text-xs text-gray-400">{topic.prompt}</p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
