import { lessons } from '../data/lessons';
import { hindiMeanings } from '../data/hindiMeanings';
import { getDayWords } from './dailyWords';
import { DAYS_PER_PHASE } from './course';

export const steps = [
  { type: 'vocabulary', label: 'Five words' },
  { type: 'listening', label: 'Listen & understand' },
  { type: 'reading', label: 'Build a sentence' },
  { type: 'grammar', label: 'Grammar in context' },
  { type: 'speaking', label: 'Speak aloud' },
  { type: 'confidence', label: 'Quick check' },
];

export const isCheckpoint = day => day % DAYS_PER_PHASE === 0;

export function practicePlan(user = {}, day) {
  const minutes = [15, 30, 45].includes(user.dailyTime) ? user.dailyTime : 30;
  const beginner = user.englishLevel === 'beginner';
  const focus = {
    job: 'Say it again as if you were talking to a colleague. Keep it polite.',
    exam: 'Write your answer first. Check the tense and read it aloud.',
    speaking: 'Repeat without looking. Try to pause between ideas.',
    general: 'Change one detail and say the new version aloud.',
  };
  return {
    minutes,
    targets: minutes === 15 ? [3, 2, 2, 2, 3, 3] : minutes === 45 ? [8, 5, 5, 7, 13, 7] : [6, 4, 4, 4, 7, 5],
    beginner,
    focus: focus[user.goal] || focus.general,
    seconds: Math.min(minutes * 4, (beginner ? 15 : user.englishLevel === 'intermediate' ? 60 : 30) + 15 * Math.floor((day - 1) / 10)),
    reviewDays: [2, 7, 14].slice(0, minutes / 15).map(gap => day - gap).filter(d => d > 0),
  };
}

export function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function wordQuestion(day, index) {
  const words = getDayWords(day);
  const word = words[index];
  return {
    day, label: 'Word meaning', prompt: word, answer: hindiMeanings[word],
    options: [...new Set(words.map(w => hindiMeanings[w]))],
    explanation: word + ' · ' + hindiMeanings[word],
  };
}

export function grammarQuestion(day, assessment = false) {
  const { gap, check, answer, distractor, tip } = lessons[day - 1];
  return { day, label: 'Fill the gap', prompt: assessment ? check : gap, answer, options: [answer, distractor], explanation: tip };
}

export function meaningQuestion(day) {
  const { text, hindi } = lessons[day - 1];
  const start = Math.floor((day - 1) / DAYS_PER_PHASE) * DAYS_PER_PHASE;
  const others = lessons.slice(start, start + DAYS_PER_PHASE).filter(l => l.hindi !== hindi);
  return {
    day, label: 'Choose the Hindi meaning', prompt: text, answer: hindi,
    options: [hindi, others[day % 4].hindi, others[4 + day % 5].hindi],
    explanation: text + ' · ' + hindi,
  };
}

// Fixed order makes the first-attempt mistake indices useful on later visits.
// Only the answer buttons are shuffled.
export function checkQuestions(day) {
  if (isCheckpoint(day)) {
    return Array.from({ length: DAYS_PER_PHASE }, (_, i) => {
      const source = day - DAYS_PER_PHASE + i + 1;
      if (i % 3 === 0) return grammarQuestion(source, true);
      if (i % 3 === 1) return wordQuestion(source, (i + day / 10) % 5);
      return meaningQuestion(source);
    });
  }
  return [wordQuestion(day, day % 5), grammarQuestion(day, true), meaningQuestion(day)];
}
