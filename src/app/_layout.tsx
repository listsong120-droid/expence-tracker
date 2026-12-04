import React, { useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
// Weight subpaths keep the bundle to the five faces Spendly actually renders.
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { Inter_800ExtraBold } from '@expo-google-fonts/inter/800ExtraBold';
import { Logo, Wordmark } from '../components/ui/Logo';
import { LockScreen } from '../components/ui/LockScreen';
import { AppText } from '../components/ui/AppText';
import { spacing } from '../constants/theme';
import { useTheme } from '../hooks/useTheme';
import { configureNotificationHandler, ensureNotificationChannel } from '../services/notifications';
import { isLockEnabled } from '../services/security';
import { useAppStore } from '../store/useAppStore';

configureNotificationHandler();

export default function RootLayout() {
  const { colors, scheme } = useTheme();
  const ready = useAppStore((state) => state.ready);
  const bootstrap = useAppStore((state) => state.bootstrap);
  const biometricEnabled = useAppStore((state) => state.preferences.biometricEnabled);

  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
  });

  const [locked, setLocked] = useState(false);
  const [lockChecked, setLockChecked] = useState(false);
  const backgroundedAt = useRef<number | null>(null);

  useEffect(() => {
    bootstrap();
    ensureNotificationChannel().catch(() => undefined);
  }, [bootstrap]);

  useEffect(() => {
    if (!ready) return;
    let active = true;
    (async () => {
      const enabled = biometricEnabled && (await isLockEnabled());
      if (active) {
        setLocked(enabled);
        setLockChecked(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [ready, biometricEnabled]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', async (state) => {
      if (state === 'background' || state === 'inactive') {
        backgroundedAt.current = Date.now();
        return;
      }
      if (state === 'active' && backgroundedAt.current) {
        const away = Date.now() - backgroundedAt.current;
        backgroundedAt.current = null;
        if (away > 60_000 && biometricEnabled && (await isLockEnabled())) {
          setLocked(true);
        }
      }
    });
    return () => subscription.remove();
  }, [biometricEnabled]);

  if (!fontsLoaded || !ready) {
    return (
      <View style={[styles.loading, { backgroundColor: colors.background }]}>
        <Logo size={72} />
        <View style={{ height: spacing.lg }} />
        <Wordmark size="title" />
        <AppText variant="caption" muted style={{ marginTop: spacing.xs }}>
          Your money. Your control.
        </AppText>
      </View>
    );
  }

  if (locked && lockChecked) {
    return <LockScreen onUnlocked={() => setLocked(false)} />;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
            animation: 'slide_from_right',
          }}
        >
          <Stack.Screen name="index" options={{ animation: 'fade' }} />
          <Stack.Screen name="onboarding/index" options={{ animation: 'fade' }} />
          <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
          <Stack.Screen
            name="transaction/add"
            options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
          />
          <Stack.Screen
            name="transaction/edit/[id]"
            options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
          />
          <Stack.Screen name="transaction/details/[id]" />
          <Stack.Screen name="accounts/index" />
          <Stack.Screen name="accounts/add" options={{ presentation: 'modal' }} />
          <Stack.Screen name="categories/index" />
          <Stack.Screen name="goals/index" />
          <Stack.Screen name="goals/add" options={{ presentation: 'modal' }} />
          <Stack.Screen name="settings/index" />
          <Stack.Screen name="settings/appearance" />
          <Stack.Screen name="settings/currency" />
          <Stack.Screen name="settings/notifications" />
          <Stack.Screen name="settings/security" />
          <Stack.Screen name="settings/data" />
          <Stack.Screen name="settings/about" />
          <Stack.Screen name="budget-form" options={{ presentation: 'modal' }} />
          <Stack.Screen name="search" options={{ animation: 'fade' }} />
        </Stack>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
