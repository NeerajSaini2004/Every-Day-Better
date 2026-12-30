import { render, screen, fireEvent } from '@testing-library/react';
import Grammar from './Grammar';
import api from '../utils/api';

jest.mock('../utils/api', () => ({ get: jest.fn() }));

test('a failed request offers a retry and an empty result offers filters', async () => {
  api.get.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({ data: [] });
  render(<Grammar />);
  const retry = await screen.findByRole('button', { name: 'Retry' });
  expect(screen.queryByText(/No rules found/)).not.toBeInTheDocument();
  fireEvent.click(retry);
  expect(await screen.findByText(/No rules found/)).toBeInTheDocument();
  expect(api.get).toHaveBeenCalledTimes(2);
});
