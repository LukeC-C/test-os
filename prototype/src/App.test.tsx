import { render, screen } from '@testing-library/react';
import App from './App';

it('renders the shell root', () => {
  render(<App />);
  expect(screen.getByTestId('shell')).toBeInTheDocument();
});
