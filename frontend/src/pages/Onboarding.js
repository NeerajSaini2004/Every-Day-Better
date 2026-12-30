import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { ArrowRight, ArrowLeft } from 'lucide-react';

const steps = [
  {
    id: 1,
    title: 'What is your English level?',
    subtitle: 'We will customize your learning path',
    field: 'englishLevel',
    options: [
      { value: 'beginner', label: 'Beginner', emoji: '🌱', desc: 'I know very little English' },
      { value: 'basic', label: 'Basic', emoji: '📚', desc: 'I know some words and sentences' },
      { value: 'intermediate', label: 'Intermediate', emoji: '🗣️', desc: 'I can have simple conversations' },
    ],
  },
  {
    id: 2,
    title: 'What is your goal?',
    subtitle: 'We will focus on what matters most to you',
    field: 'goal',
    options: [
      { value: 'job', label: 'Get a Job', emoji: '💼', desc: 'Interview prep, professional English' },
      { value: 'exam', label: 'Pass an Exam', emoji: '📝', desc: 'Grammar, vocabulary, writing' },
      { value: 'speaking', label: 'Speak Confidently', emoji: '🎤', desc: 'Speaking practice and pronunciation' },
      { value: 'general', label: 'General Improvement', emoji: '⭐', desc: 'All-round English improvement' },
    ],
  },
  {
    id: 3,
    title: 'How much time daily?',
    subtitle: 'Consistency beats perfection',
    field: 'dailyTime',
    options: [
      { value: 15, label: '15 minutes', emoji: '⚡', desc: 'Quick daily practice' },
      { value: 30, label: '30 minutes', emoji: '🎯', desc: 'Recommended for best results' },
      { value: 45, label: '45 minutes', emoji: '🔥', desc: 'Serious learner mode' },
    ],
  },
];

const hindi = [
  {
    title: 'आपको कितनी अंग्रेज़ी आती है?',
    subtitle: 'अपने लिए सही स्तर चुनें।',
    options: {
      beginner: ['शुरुआत', 'मुझे बहुत कम अंग्रेज़ी आती है।'],
      basic: ['बुनियादी समझ', 'मुझे कुछ शब्द और वाक्य आते हैं।'],
      intermediate: ['मध्यम स्तर', 'मैं आसान बातचीत कर सकता या सकती हूँ।'],
    },
  },
  {
    title: 'आपका लक्ष्य क्या है?',
    subtitle: 'अंग्रेज़ी सीखने की सबसे बड़ी वजह चुनें।',
    options: {
      job: ['नौकरी पाना', 'इंटरव्यू और कामकाज की अंग्रेज़ी'],
      exam: ['परीक्षा पास करना', 'व्याकरण, शब्दावली और लेखन'],
      speaking: ['बेझिझक बोलना', 'बातचीत और उच्चारण का अभ्यास'],
      general: ['अंग्रेज़ी सुधारना', 'पढ़ना, लिखना, सुनना और बोलना'],
    },
  },
  {
    title: 'रोज़ कितना समय दे सकते हैं?',
    subtitle: 'ऐसा समय चुनें जो आप रोज़ निकाल सकें।',
    options: {
      15: ['15 मिनट', 'थोड़ा अभ्यास रोज़'],
      30: ['30 मिनट', 'नियमित अभ्यास के लिए सुझाव'],
      45: ['45 मिनट', 'गहन अभ्यास'],
    },
  },
];

export default function Onboarding() {
  const [inHindi, setInHindi] = useState(false);
  const { updateUser, user } = useAuth();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({ englishLevel: '', goal: '', dailyTime: '' });
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const current = steps[step];

  const copy = inHindi ? hindi[step] : current;
  if (!user) return <Navigate to="/register" replace />;

  const select = (value) => setAnswers({ ...answers, [current.field]: value });
  const selected = answers[current.field];

  const handleNext = async () => {
    if (!selected) return toast.error('Please select an option');
    if (step < steps.length - 1) { setStep(step + 1); return; }
    setLoading(true);
    try {
      const { data } = await api.post('/auth/onboarding', answers);
      updateUser(data.user);
      toast.success(inHindi ? 'अभ्यास शुरू करें!' : 'Setup complete! Let\'s begin 🚀');
      navigate('/dashboard');
    } catch { toast.error(inHindi ? 'सेव नहीं हुआ। दोबारा कोशिश करें।' : 'Could not save. Please try again.'); }
    finally { setLoading(false); }
  };

  return (
    <div lang={inHindi ? "hi" : "en"} className="min-h-screen flex items-center justify-center px-4 py-6">
      <div className="w-full max-w-lg">
        <div className="flex justify-between items-center mb-6">
          <span className="font-bold text-blue-300" lang="en">Every Day Better</span>
          <button className="btn-secondary text-sm py-2 px-4" lang={inHindi ? 'en' : 'hi'} onClick={() => setInHindi(!inHindi)}>
            {inHindi ? 'English' : 'हिंदी'}
          </button>
        </div>
        <div className="flex items-center gap-2 mb-8 justify-center">
          {steps.map((s, i) => (
            <div key={s.id} className={`h-2 rounded-full transition-all duration-500 ${i <= step ? 'bg-blue-500 w-16' : 'bg-white/10 w-8'}`} />
          ))}
        </div>

        <div className="text-center mb-8">
          <p className="text-blue-400 text-sm font-semibold mb-2">{inHindi ? `चरण ${step + 1} / ${steps.length}` : `Step ${step + 1} of ${steps.length}`}</p>
          <h1 className="text-2xl sm:text-3xl font-black text-white mb-2">{copy.title}</h1>
          <p className="text-gray-400 text-sm">{copy.subtitle}</p>
        </div>

        <div className="space-y-3 mb-8">
          {current.options.map((opt) => (
            <button
              key={opt.value}
              aria-pressed={selected === opt.value}
              onClick={() => select(opt.value)}
              className={`w-full flex items-center gap-4 p-4 rounded-2xl border transition-all duration-200 text-left ${
                selected === opt.value
                  ? 'border-blue-500 bg-blue-500/10 shadow-lg shadow-blue-500/10'
                  : 'border-white/10 bg-white/5 hover:border-white/20 hover:bg-white/10'
              }`}
            >
              <span className="text-3xl">{opt.emoji}</span>
              <div>
                <p className="font-bold text-white">{inHindi ? copy.options[opt.value][0] : opt.label}</p>
                <p className="text-xs text-gray-400 mt-0.5">{inHindi ? copy.options[opt.value][1] : opt.desc}</p>
              </div>
              {selected === opt.value && (
                <div className="ml-auto w-5 h-5 rounded-full bg-blue-500 flex items-center justify-center shrink-0">
                  <span className="text-white text-xs">✓</span>
                </div>
              )}
            </button>
          ))}
        </div>

        <div className="flex gap-3">
          {step > 0 && (
            <button onClick={() => setStep(step - 1)} className="btn-secondary flex items-center gap-2 px-5">
              <ArrowLeft size={16} /> {inHindi ? 'पीछे' : 'Back'}
            </button>
          )}
          <button
            onClick={handleNext}
            disabled={!selected || loading}
            className="btn-primary flex-1 flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {inHindi ? (loading ? 'सेव हो रहा है…' : step === steps.length - 1 ? 'अभ्यास शुरू करें' : 'आगे') : loading ? 'Setting up...' : step === steps.length - 1 ? 'Start Learning 🚀' : 'Next'}
            {!loading && <ArrowRight size={16} />}
          </button>
        </div>
      </div>
    </div>
  );
}
