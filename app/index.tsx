import { Href, Redirect, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import AuthScreen from '../src/components/AuthScreen';
import { useAuth } from '../src/context/AuthContext';
import { useAppTheme } from '../src/theme/useAppTheme';

export default function AppEntry() {
  const { session, isLoading } = useAuth();
  const { colors } = useAppTheme();
  const { next, authError } = useLocalSearchParams<{ next?: string; authError?: string }>();
  const nextPath = typeof next === 'string' && /^\/join\/[a-f0-9]{64}$/i.test(next) ? next : undefined;

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.heading }]}>Loading Family App...</Text>
      </View>
    );
  }

  if (!session) {
    return <AuthScreen nextPath={nextPath} callbackError={authError === '1'} />;
  }

  return <Redirect href={(nextPath ?? '/(tabs)') as Href} />;
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f5f2e9',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#202922',
  },
});
