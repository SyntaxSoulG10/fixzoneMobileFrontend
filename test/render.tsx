import React from 'react';
import { render, RenderOptions } from '@testing-library/react-native';
import { ThemeProvider } from '../context/theme_context';

/** render() wrapped in the providers every themed component needs. */
export function renderWithProviders(ui: React.ReactElement, options?: RenderOptions) {
  return render(ui, { wrapper: ({ children }) => <ThemeProvider>{children}</ThemeProvider>, ...options });
}

export * from '@testing-library/react-native';
