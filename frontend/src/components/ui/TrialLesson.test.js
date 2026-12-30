import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import TrialLesson from './TrialLesson';

test('a guest can finish, see corrections and restart without signing up', () => {
  render(<MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><TrialLesson /></MemoryRouter>);
  const click = text => fireEvent.click(screen.getByText(text));
  click('I name is Riya.');
  expect(screen.getByRole('status')).toHaveTextContent('My name is Riya.');
  click('Next');
  click('I am from Delhi.');
  click('Next');
  click('I like reading.');
  click('Finish');
  expect(screen.getByText(/2\/3 correct/)).toBeInTheDocument();
  expect(screen.getByRole('link')).toHaveAttribute('href', '/register');
  click('Try again');
  expect(screen.getByText('मेरा नाम रिया है।')).toBeInTheDocument();
});
