import React, { useState } from 'react';
import { View } from 'react-native';
import { Tabs } from 'expo-router';
import { TabBar } from '../../components/navigation/TabBar';
import { FloatingActionButton } from '../../components/navigation/FloatingActionButton';
import { QuickActionsSheet } from '../../components/navigation/QuickActionsSheet';
import { useTheme } from '../../hooks/useTheme';

export default function TabsLayout() {
  const { colors } = useTheme();
  const [sheetOpen, setSheetOpen] = useState(false);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarHideOnKeyboard: true,
        }}
        tabBar={(props) => <TabBar {...props} />}
      >
        <Tabs.Screen name="index" options={{ title: 'Home' }} />
        <Tabs.Screen name="transactions" options={{ title: 'Activity' }} />
        <Tabs.Screen name="statistics" options={{ title: 'Insights' }} />
        <Tabs.Screen name="budgets" options={{ title: 'Budgets' }} />
        <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
      </Tabs>

      <FloatingActionButton expanded={sheetOpen} onPress={() => setSheetOpen(true)} />
      <QuickActionsSheet visible={sheetOpen} onClose={() => setSheetOpen(false)} />
    </View>
  );
}
