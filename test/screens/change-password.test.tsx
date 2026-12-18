import React from 'react';
import { fireEvent, renderWithProviders, screen, waitFor } from '../render';
import ChangePasswordScreen from '../../app/change-password';
import { authService } from '../../services/authService';
import { showSuccess, showError } from '../../utils/feedback';

const mockBack = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ back: mockBack, push: jest.fn() }) }));
jest.mock('../../context/auth_context', () => ({ useAuth: () => ({ user: { email: 'user@example.com' } }) }));
jest.mock('../../services/authService', () => ({
  authService: { changePassword: jest.fn(), forgotPassword: jest.fn() },
}));
jest.mock('../../utils/feedback', () => ({ showSuccess: jest.fn(), showError: jest.fn(), showInfo: jest.fn() }));

const changePassword = authService.changePassword as jest.Mock;

async function fillForm(current: string, next: string, confirm: string) {
  await fireEvent.changeText(screen.getByPlaceholderText('Enter current password'), current);
  await fireEvent.changeText(screen.getByPlaceholderText('Enter new password'), next);
  await fireEvent.changeText(screen.getByPlaceholderText('Re-enter new password'), confirm);
}


describe('ChangePasswordScreen', () => {
  beforeEach(() => jest.clearAllMocks());

  it('submits a valid change and goes back', async () => {
    changePassword.mockResolvedValueOnce(undefined);
    await renderWithProviders(<ChangePasswordScreen />);

    await fillForm('OldPass1!', 'NewPass1!', 'NewPass1!');
    await waitFor(() => expect(screen.getByText('Passwords match')).toBeTruthy());

    await fireEvent.press(screen.getAllByText('Change Password').at(-1)!);

    await waitFor(() => expect(changePassword).toHaveBeenCalledWith('OldPass1!', 'NewPass1!'));
    expect(showSuccess).toHaveBeenCalled();
    expect(mockBack).toHaveBeenCalled();
  });

  it('shows mismatch feedback and does not submit', async () => {
    await renderWithProviders(<ChangePasswordScreen />);

    await fillForm('OldPass1!', 'NewPass1!', 'Different1!');
    await waitFor(() => expect(screen.getByText('Passwords do not match')).toBeTruthy());

    await fireEvent.press(screen.getAllByText('Change Password').at(-1)!);
    expect(changePassword).not.toHaveBeenCalled();
  });

  it('reports a failed change', async () => {
    changePassword.mockRejectedValueOnce(new Error('Current password is incorrect'));
    await renderWithProviders(<ChangePasswordScreen />);

    await fillForm('OldPass1!', 'NewPass1!', 'NewPass1!');
    await waitFor(() => expect(screen.getByText('Passwords match')).toBeTruthy());
    await fireEvent.press(screen.getAllByText('Change Password').at(-1)!);

    await waitFor(() =>
      expect(showError).toHaveBeenCalledWith('Password change failed', 'Current password is incorrect')
    );
    expect(mockBack).not.toHaveBeenCalled();
  });
});

