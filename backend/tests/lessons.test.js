const express = require('express');
const request = require('supertest');
const Day = require('../models/Day');
const Progress = require('../models/Progress');
const User = require('../models/User');
const router = require('../routes/progress');

jest.mock('../middleware/auth', () => ({
  protect: (req, res, next) => { req.user = { _id: 'student' }; next(); },
}));

const app = express().use(express.json()).use('/progress', router);
let day, progress;
beforeEach(() => {
  day = new Day({ dayNumber: 10, title: 'Daily routine', tasks: ['speaking','listening','reading','vocabulary','grammar','confidence'].map(type => ({
    type, title: type, xp: 10,
  })) });
  progress = new Progress({
    day: day._id, dayNumber: 10,
    tasks: day.tasks.map(t => ({ taskId: t._id, taskType: t.type, completed: t.type !== 'confidence', xpEarned: t.type !== 'confidence' ? 10 : 0 })),
  });
  jest.spyOn(Day, 'findOne').mockResolvedValue(day);
  jest.spyOn(Progress, 'findOne').mockResolvedValue(progress);
  jest.spyOn(Progress, 'find').mockResolvedValue([progress]);
  jest.spyOn(progress, 'save').mockResolvedValue(progress);
  jest.spyOn(User, 'findById').mockResolvedValue({ streak: 0, badges: [], save: jest.fn() });
});
afterEach(() => jest.restoreAllMocks());

const submit = lessonCheck => request(app).put('/progress/10/task/' + day.tasks[5]._id).send({ completed: true, lessonCheck });

test('phase result persists once and replaying does not add XP', async () => {
  const result = { total: 10, missed: [1, 3] };
  const first = await submit(result).expect(200);
  expect(first.body.progress.lessonCheck).toEqual(result);
  expect(first.body.user.completedDays).toEqual([10]);
  const retry = await submit({ total: 10, missed: [] }).expect(200);
  expect(retry.body.progress.lessonCheck).toEqual(result);
  expect(retry.body.user.xp).toBe(60);
});
test('cannot complete the check before other activities', async () => {
  progress.tasks[0].completed = false;
  await submit({ total: 10, missed: [] }).expect(400);
  expect(progress.save).not.toHaveBeenCalled();
});
test('missing or invalid results cannot grant phase XP', async () => {
  for (const invalid of [undefined, { total: 3, missed: [] }, { total: 10, missed: [3,3] }, { total: 10, missed: [10] }]) {
    await submit(invalid).expect(400);
  }
  expect(progress.save).not.toHaveBeenCalled();
});

test('a revised lesson can resume using the original activity types and XP', async () => {
  const old = new Day({ tasks: day.tasks.map(t => ({ type: t.type, title: t.type })) });
  progress.tasks.forEach((t, i) => { t.taskId = old.tasks[i]._id; });
  progress.tasks[0].xpEarned = 20;
  jest.spyOn(Progress, 'findOneAndUpdate').mockResolvedValue(progress);
  const resumed = await request(app).get('/progress/10').expect(200);
  expect(resumed.body.tasks[0].taskId).toBe(String(day.tasks[0]._id));
  expect(resumed.body.tasks[0].completed).toBe(true);
  expect(progress.save).not.toHaveBeenCalled();
  const submitted = await submit({ total: 10, missed: [] }).expect(200);
  expect(submitted.body.user.xp).toBe(70);
});
