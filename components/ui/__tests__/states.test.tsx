import React from 'react';
import { fireEvent, renderWithProviders, screen } from '../../../test/render';
import EmptyState from '../EmptyState';
import ErrorState from '../ErrorState';

describe('EmptyState', () => {
  it('renders title and message', async () => {
    await renderWithProviders(<EmptyState title="No vehicles" message="Add one to get started." />);
    expect(screen.getByText('No vehicles')).toBeTruthy();
    expect(screen.getByText('Add one to get started.')).toBeTruthy();
  });

  it('shows the action only when both label and handler are given', async () => {
    const onAction = jest.fn();
    await renderWithProviders(<EmptyState title="Empty" actionLabel="Book a service" onAction={onAction} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Book a service' }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('hides the action without a handler', async () => {
    await renderWithProviders(<EmptyState title="Empty" actionLabel="Book a service" />);
    expect(screen.queryByText('Book a service')).toBeNull();
  });
});

describe('ErrorState', () => {
  it('uses default copy and calls onRetry', async () => {
    const onRetry = jest.fn();
    await renderWithProviders(<ErrorState onRetry={onRetry} />);
    expect(screen.getByText('Something went wrong')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('omits the retry button without a handler', async () => {
    await renderWithProviders(<ErrorState message="Failed to load" />);
    expect(screen.getByText('Failed to load')).toBeTruthy();
    expect(screen.queryByText('Try again')).toBeNull();
  });
});
