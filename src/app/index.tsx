import React from 'react';
import { Redirect } from 'expo-router';
import { useAppStore } from '../store/useAppStore';

/**
 * Boot gate: onboarding is shown until the user finishes it, after which the
 * tab navigator is the permanent entry point.
 */
export default function Index() {
  const onboardingComplete = useAppStore((state) => state.preferences.onboardingComplete);
  return <Redirect href={onboardingComplete ? '/(tabs)' : '/onboarding'} />;
}
