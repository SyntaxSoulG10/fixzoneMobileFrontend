import "../global.css";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useRouter, useSegments } from "expo-router";
import { Drawer } from "expo-router/drawer";
import { AuthProvider, useAuth } from "../context/auth_context";
import { useEffect, useMemo } from "react";
import { View, ActivityIndicator } from "react-native";
import { DarkTheme, DefaultTheme, ThemeProvider as NavigationThemeProvider } from "@react-navigation/native";
import CustomDrawer from "../components/navigation/CustomDrawer";

import Toast from 'react-native-toast-message';
import { toastConfig } from '../components/ui/Toast';
import OfflineBanner from '../components/ui/OfflineBanner';
import { StripeProvider } from '@stripe/stripe-react-native';
import NotificationPoller from '../components/NotificationPoller';
import { StatusBar } from 'expo-status-bar';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '../services/queryClient';
import { ThemeProvider, useTheme } from '../context/theme_context';

// Catches render errors anywhere below the root layout
export { default as ErrorBoundary } from '../components/ui/AppErrorBoundary';

function ThemedStatusBar() {
  const { isDark } = useTheme();
  return <StatusBar style={isDark ? 'light' : 'dark'} />;
}

function RootLayoutNav() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const { colors, isDark } = useTheme();

  // Keep React Navigation's own colors (screen backgrounds, drawer) in sync with our theme.
  const navigationTheme = useMemo(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: colors.primary,
        background: colors.background,
        card: colors.card,
        text: colors.text,
        border: colors.border,
        notification: colors.primary,
      },
    };
  }, [colors, isDark]);
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === "(auth)";
    const isVerifyScreen = segments.join('/') === '(auth)/verify-otp';
    const isPasswordResetScreen = 
      segments.join('/') === '(auth)/set-new-password' || 
      segments.join('/') === '(auth)/reset-password';

    if (!isAuthenticated && !inAuthGroup) {
      router.replace("/(auth)/login");
    } else if (isAuthenticated) {
      if (!user?.emailVerified && !isVerifyScreen) {
        // Redirect to verification screen if not verified
        router.replace({ pathname: "/(auth)/verify-otp", params: { email: user?.email } });
      } else if (user?.emailVerified && inAuthGroup && !isPasswordResetScreen && !isVerifyScreen) {
        router.replace("/(tabs)");
      }
    }
  }, [isAuthenticated, user?.emailVerified, segments, isLoading]);

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <NavigationThemeProvider value={navigationTheme}>
        <Drawer
          drawerContent={(props) => <CustomDrawer {...props} />}
          screenOptions={{
            headerShown: false,
            drawerStyle: {
              width: '80%',
              backgroundColor: colors.background,
            },
          }}
        >
          <Drawer.Screen name="index" options={{ drawerItemStyle: { display: 'none' } }} />
          <Drawer.Screen name="(tabs)" options={{ drawerLabel: 'Home' }} />
          <Drawer.Screen name="(auth)" options={{ drawerItemStyle: { display: 'none' } }} />
          <Drawer.Screen name="service-center/[id]" options={{ drawerItemStyle: { display: 'none' } }} />
          <Drawer.Screen name="about" options={{ drawerItemStyle: { display: 'none' } }} />
          <Drawer.Screen name="support" options={{ drawerItemStyle: { display: 'none' } }} />
          <Drawer.Screen name="privacy" options={{ drawerItemStyle: { display: 'none' } }} />
          <Drawer.Screen name="business-policy" options={{ drawerItemStyle: { display: 'none' } }} />
        </Drawer>
      </NavigationThemeProvider>
    </GestureHandlerRootView>
  );
}

export default function Layout() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <StripeProvider publishableKey={process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY || ''}>
          <AuthProvider>
            <ThemedStatusBar />
            <RootLayoutNav />
            <NotificationPoller />
            <OfflineBanner />
            <Toast config={toastConfig} />
          </AuthProvider>
        </StripeProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}