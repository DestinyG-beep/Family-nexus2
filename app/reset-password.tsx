import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '../src/context/AuthContext';
import { radii, spacing } from '../src/theme/tokens';
import { useAppTheme } from '../src/theme/useAppTheme';

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default function ResetPasswordScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ code?: string; token_hash?: string; error?: string; error_code?: string; error_description?: string }>();
  const { isLoading, isPasswordRecovery, updatePassword } = useAuth();
  const { colors, layout } = useAppTheme();
  const insets = useSafeAreaInsets();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [callbackTimedOut, setCallbackTimedOut] = useState(false);

  const callbackPresent = !!(firstParam(params.code) || firstParam(params.token_hash));
  const linkError = firstParam(params.error_code) || firstParam(params.error);
  const checkingLink = !linkError && !isPasswordRecovery && callbackPresent && !callbackTimedOut;

  useEffect(() => {
    if (!callbackPresent || isPasswordRecovery || linkError) return undefined;
    const timer = setTimeout(() => setCallbackTimedOut(true), 10000);
    return () => clearTimeout(timer);
  }, [callbackPresent, isPasswordRecovery, linkError]);

  const savePassword = async () => {
    if (saving) return;
    if (password.length < 8) {
      setError('Use a password with at least 8 characters.');
      return;
    }
    if (password !== confirmation) {
      setError('The passwords do not match.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await updatePassword(password);
      router.replace('/(tabs)');
    } catch (updateError) {
      const message = updateError instanceof Error ? updateError.message.toLowerCase() : '';
      setError(message.includes('password') ? 'Choose a stronger password and try again.' : 'Your password could not be updated. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const showChecking = isLoading || checkingLink;
  const linkExpired = !!linkError || (callbackTimedOut && !isPasswordRecovery);
  const showForm = isPasswordRecovery && !linkExpired;

  return (
    <KeyboardAvoidingView style={[styles.screen, { backgroundColor: colors.background }]} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
    <ScrollView style={styles.scroll} contentContainerStyle={[styles.container, { paddingHorizontal: layout.gutter, paddingBottom: Math.max(insets.bottom, 16) + spacing.lg }]} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        {showChecking ? (
          <>
            <ActivityIndicator color={colors.primary} />
            <Text style={[styles.body, { color: colors.body }]}>Verifying your password reset link…</Text>
          </>
        ) : showForm ? (
          <>
            <Text style={[styles.eyebrow, { color: colors.primary }]}>ACCOUNT RECOVERY</Text>
            <Text style={[styles.title, { color: colors.heading }]}>Choose a new password</Text>
            <Text style={[styles.body, { color: colors.body }]}>Your new password must be at least 8 characters.</Text>
            <TextInput
              accessibilityLabel="New password"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!saving}
              placeholder="New password"
              placeholderTextColor={colors.muted}
              secureTextEntry
              textContentType="newPassword"
              value={password}
              onChangeText={setPassword}
              style={[styles.input, { color: colors.heading, borderColor: colors.border, backgroundColor: colors.surfaceMuted }]}
            />
            <TextInput
              accessibilityLabel="Confirm new password"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!saving}
              onSubmitEditing={() => void savePassword()}
              placeholder="Confirm new password"
              placeholderTextColor={colors.muted}
              returnKeyType="done"
              secureTextEntry
              textContentType="newPassword"
              value={confirmation}
              onChangeText={setConfirmation}
              style={[styles.input, { color: colors.heading, borderColor: colors.border, backgroundColor: colors.surfaceMuted }]}
            />
            {error ? <Text accessibilityRole="alert" style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
            <Pressable accessibilityRole="button" disabled={saving} onPress={() => void savePassword()} style={[styles.primaryButton, { backgroundColor: colors.primary }, saving && styles.disabled]}>
              {saving ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={[styles.primaryText, { color: colors.onPrimary }]}>Update password</Text>}
            </Pressable>
          </>
        ) : (
          <>
            <Text style={[styles.title, { color: colors.heading }]}>Reset link unavailable</Text>
            <Text accessibilityRole="alert" style={[styles.body, { color: colors.body }]}>
              {linkExpired
                ? 'This password reset link is invalid or has expired. Request a new link to continue.'
                : 'Open the password reset link from your email, or request a new one.'}
            </Text>
            <Pressable accessibilityRole="button" onPress={() => router.replace('/forgot-password' as never)} style={[styles.primaryButton, { backgroundColor: colors.primary }]}>
              <Text style={[styles.primaryText, { color: colors.onPrimary }]}>Request a new link</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => router.replace('/')} style={styles.backButton}>
              <Text style={[styles.backText, { color: colors.primary }]}>Back to login</Text>
            </Pressable>
          </>
        )}
      </View>
    </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scroll: { flex: 1 },
  container: { flexGrow: 1, justifyContent: 'center', width: '100%', maxWidth: 600, alignSelf: 'center', paddingVertical: 24 },
  card: { borderWidth: StyleSheet.hairlineWidth, borderRadius: radii.lg, padding: spacing.xl, gap: 12 },
  eyebrow: { fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  title: { fontSize: 27, fontWeight: '700' },
  body: { fontSize: 15, lineHeight: 22 },
  input: { minHeight: 48, borderWidth: 1, borderRadius: radii.sm, paddingHorizontal: 14, fontSize: 16 },
  error: { fontSize: 14, lineHeight: 20 },
  primaryButton: { minHeight: 48, borderRadius: radii.sm, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14, marginTop: 4 },
  primaryText: { fontSize: 15, fontWeight: '700' },
  disabled: { opacity: 0.65 },
  backButton: { minHeight: 42, alignItems: 'center', justifyContent: 'center' },
  backText: { fontSize: 14, fontWeight: '600' },
});
