import { render, screen, fireEvent } from '@testing-library/react';
import Questions from './Questions';
import { grammarQuestion } from '../../utils/lessonPlan';

test('a first-try error must be corrected before the quiz can be saved', () => {
  const finish = jest.fn(() => <p>Ready to save</p>);
  render(<Questions assessment items={[grammarQuestion(1)]} finish={finish} />);
  fireEvent.click(screen.getByText('am'));
  expect(screen.getByRole('status')).toHaveTextContent('एकवचन');
  fireEvent.click(screen.getByText('Review again'));
  expect(finish).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('is'));
  fireEvent.click(screen.getByText('Finish'));
  expect(finish).toHaveBeenCalledWith({ total: 1, missed: [0] });
});

test('listening works with a transcript when audio is unavailable', () => {
  render(<Questions listening items={[grammarQuestion(1)]} finish={() => null} />);
  expect(screen.queryByText('is')).toBeNull();
  fireEvent.click(screen.getByText('Play sentence'));
  fireEvent.click(screen.getByText('Read transcript'));
  expect(screen.getByText('is')).toBeInTheDocument();
});
