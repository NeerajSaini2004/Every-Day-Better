import { phaseCounts } from './course';
import { compareSentence } from './shadowing';
import dailyWords from './dailyWords';
import { hindiMeanings } from '../data/hindiMeanings';

test('counts unique days in the right phase even with gaps', () => {
  expect(phaseCounts([1, 1, 10, 11, 31, 60, 61])).toEqual([2, 1, 0, 1, 0, 1]);
  expect(phaseCounts(Array.from({length: 60}, (_, i) => i + 1))).toEqual([10, 10, 10, 10, 10, 10]);
});

test('all days have five Hindi glosses', () => {
  for (let day = 1; day <= 60; day++) {
    expect(dailyWords[day]).toHaveLength(5);
    dailyWords[day].forEach(word => expect(hindiMeanings[word]).toMatch(/[अ-ह]/));
  }
});

test('recognition ignores case, punctuation and whitespace', () => {
  expect(compareSentence("It's fine!", ' IT’S   fine ').score).toBe(100);
  expect(compareSentence('hello', '').score).toBe(0);
});

test('scrambling the same words loses credit', () => {
  const result = compareSentence('I am going to school.', 'School going am I to.');
  expect(result.outOfOrder).toBe(true);
  expect(result.score).toBe(40);
  expect(result.missing).toEqual([]);
});

test('words are consumed once and extra words count against the score', () => {
  expect(compareSentence('to be or not to be', 'to be or not').missing).toEqual(['to', 'be']);
  expect(compareSentence('we can go', 'we can go go')).toEqual({
    score: 75, extra: ['go'], missing: [], outOfOrder: false,
  });
});
