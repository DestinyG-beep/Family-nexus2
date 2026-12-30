import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '../src/context/AuthContext';
import { radii, spacing } from '../src/theme/tokens';
import { useAppTheme } from '../src/theme/useAppTheme';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { requestPasswordReset } = useAuth();
  const { colors, layout } = useAppTheme();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const sendRecoveryEmail = async () => {
    if (loading) return;
    if (!email.trim()) {
      setError('Enter the email address for your account.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const redirectTo = Platform.OS === 'web' && typeof window !== 'undefined'
        ? new URL('/reset-password', window.location.origin).toString()
        : Linking.createURL('reset-password');
      await requestPasswordReset(email.trim(), redirectTo);
      setSent(true);
    } catch (requestError) {
      console.warn('Password recovery request failed');
      const message = requestError instanceof Error ? requestError.message.toLowerCase() : '';
      setError(message.includes('rate limit')
        ? 'Too many recovery requests. Wait a while, then try again.'
        : 'We could not send a recovery email. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={[styles.flex, { backgroundColor: colors.background }]} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={[styles.container, { paddingHorizontal: layout.gutter, paddingBottom: Math.max(insets.bottom, 16) + spacing.lg }]} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.eyebrow, { color: colors.primary }]}>ACCOUNT RECOVERY</Text>
          <Text style={[styles.title, { color: colors.heading }]}>Forgot your password?</Text>
          <Text style={[styles.body, { color: colors.body }]}>
            Enter your account email and we will send a secure password reset link.
          </Text>

          {sent ? (
            <Text accessibilityLiveRegion="polite" style={[styles.body, styles.sent, { color: colors.success }]}>
              If an account exists for this address, a recovery link is on its way. Check your inbox and spam folder.
            </Text>
          ) : (
            <>
              <Text style={[styles.label, { color: colors.heading }]}>Email</Text>
              <TextInput
                accessibilityLabel="Account email"
                autoCapitalize="none"
                autoCorrect={false}
                editable={!loading}
                keyboardType="email-address"
                placeholder="you@example.com"
                placeholderTextColor={colors.muted}
                returnKeyType="send"
                onSubmitEditing={() => void sendRecoveryEmail()}
                textContentType="emailAddress"
                value={email}
                onChangeText={setEmail}
                style={[styles.input, { color: colors.heading, borderColor: colors.border, backgroundColor: colors.surfaceMuted }]}
              />
              {error ? <Text accessibilityRole="alert" style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
              <Pressable
                accessibilityRole="button"
                disabled={loading}
                onPress={() => void sendRecoveryEmail()}
                style={[styles.primaryButton, { backgroundColor: colors.primary }, loading && styles.disabled]}
              >
                {loading ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={[styles.primaryText, { color: colors.onPrimary }]}>Send recovery email</Text>}
              </Pressable>
            </>
          )}

          <Pressable accessibilityRole="button" disabled={loading} onPress={() => router.replace('/')} style={styles.backButton}>
            <Text style={[styles.backText, { color: colors.primary }]}>Back to login</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flexGrow: 1, justifyContent: 'center', width: '100%', maxWidth: 600, alignSelf: 'center', paddingVertical: 24 },
  card: { borderWidth: StyleSheet.hairlineWidth, borderRadius: radii.lg, padding: spacing.xl, gap: 10 },
  eyebrow: { fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  title: { fontSize: 28, fontWeight: '700', marginTop: 4 },
  body: { fontSize: 15, lineHeight: 22 },
  sent: { marginTop: 8 },
  label: { fontSize: 14, fontWeight: '600', marginTop: 12 },
  input: { minHeight: 48, borderWidth: 1, borderRadius: radii.sm, paddingHorizontal: 14, fontSize: 16 },
  error: { fontSize: 14, lineHeight: 20 },
  primaryButton: { minHeight: 48, borderRadius: radii.sm, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14, marginTop: 4 },
  primaryText: { fontSize: 15, fontWeight: '700' },
  disabled: { opacity: 0.65 },
  backButton: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  backText: { fontSize: 14, fontWeight: '600' },
});
