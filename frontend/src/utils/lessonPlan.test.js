import { lessons } from '../data/lessons';
import { checkQuestions, grammarQuestion, meaningQuestion, practicePlan, wordQuestion } from './lessonPlan';

test('all sixty lessons have correct blanks and unambiguous answer buttons', () => {
  expect(lessons).toHaveLength(60);
  lessons.forEach((lesson, i) => {
    const day = i + 1;
    expect(lesson.gap.replace('___', lesson.answer)).toBe(lesson.text);
    expect(lesson.check).toContain('___');
    expect(lesson.check).not.toBe(lesson.gap);
    expect(lesson.tip).toMatch(/[अ-ह]/);
    expect(lesson.prompt).toBeTruthy();
    const questions = [grammarQuestion(day), meaningQuestion(day), ...Array.from({ length: 5 }, (_, j) => wordQuestion(day, j))];
    for (const question of questions) {
      expect(question.options).toContain(question.answer);
      expect(question.options.every(Boolean)).toBe(true);
      expect(new Set(question.options).size).toBe(question.options.length);
    }
  });
});

test('phase assessments cover exactly the preceding ten days and daily quizzes stay on topic', () => {
  for (let day = 1; day <= 60; day++) {
    const sources = checkQuestions(day).map(q => q.day);
    expect(sources).toEqual(day % 10 ? [day, day, day] : Array.from({ length: 10 }, (_, i) => day - 9 + i));
  }
});

test('review and speaking adapt to time, level and goal', () => {
  const first = practicePlan({ englishLevel: 'beginner', dailyTime: 15 }, 1);
  for (const dailyTime of [15, 30, 45]) {
    expect(practicePlan({ dailyTime }, 10).targets.reduce((a, b) => a + b)).toBe(dailyTime);
  }
  expect(first.seconds).toBe(15);
  expect(first.reviewDays).toEqual([]);
  expect(practicePlan({ dailyTime: 15 }, 18).reviewDays).toEqual([16]);
  const long = practicePlan({ dailyTime: 45, goal: 'job' }, 18);
  expect(long.reviewDays).toEqual([16, 11, 4]);
  expect(long.focus).toMatch(/colleague/);
});
