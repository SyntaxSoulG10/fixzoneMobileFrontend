import React from 'react';
import { fireEvent, renderWithProviders, screen } from '../../../test/render';
import AppButton from '../AppButton';

describe('AppButton', () => {
  it('is announced as a button with its label and fires onPress', async () => {
    const onPress = jest.fn();
    await renderWithProviders(<AppButton label="Save" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not fire while disabled', async () => {
    const onPress = jest.fn();
    await renderWithProviders(<AppButton label="Save" onPress={onPress} disabled />);
    const button = screen.getByRole('button', { name: 'Save' });
    expect(button).toBeDisabled();
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('reports busy while loading', async () => {
    await renderWithProviders(<AppButton label="Save" onPress={jest.fn()} loading />);
    expect(screen.getByRole('button', { name: 'Save' })).toBeBusy();
  });
});
