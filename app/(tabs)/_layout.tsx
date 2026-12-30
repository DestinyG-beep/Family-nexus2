import { Tabs } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppTheme } from '../../src/theme/useAppTheme';

export default function TabLayout() {
  const { width } = useWindowDimensions();
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, 8);
  const desktop = width >= 768;

  return (
    <Tabs
      screenOptions={({ route }) => ({
            headerShown: false,
            tabBarActiveTintColor: colors.primary,
            tabBarInactiveTintColor: colors.muted,
            tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
            tabBarStyle: desktop ? { display: 'none' } : {
              backgroundColor: colors.surface,
              borderTopColor: colors.border,
              borderTopWidth: StyleSheet.hairlineWidth,
              height: 58 + bottomPadding,
              paddingBottom: bottomPadding,
              paddingTop: 6,
            },
            tabBarIcon: ({ color, size }) => {
              const iconMap: Record<string, ComponentProps<typeof Feather>['name']> = {
                index: 'home',
                calendar: 'calendar',
                profile: 'user',
                settings: 'settings',
              };
              return <Feather name={iconMap[route.name] ?? 'circle'} size={size} color={color} />;
            },
      })}
    >
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="media" options={{ href: null }} />
      <Tabs.Screen name="calendar" options={{ title: 'Calendar' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
    </Tabs>
  );
}
