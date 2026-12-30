import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ActivityIndicator,
  AppState,
  ImageBackground,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { AUTH_BACKGROUND_IMAGE_URL } from '../config/branding';
import { useAuth } from '../context/AuthContext';
import { elevation, radii, spacing } from '../theme/tokens';
import { useAppTheme } from '../theme/useAppTheme';

export default function AuthScreen({ nextPath, callbackError = false }: { nextPath?: string; callbackError?: boolean }) {
  const { signIn, signInWithGoogle, signUp } = useAuth();
  const { colors, layout } = useAppTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [googlePending, setGooglePending] = useState(false);
  const [callbackErrorDismissed, setCallbackErrorDismissed] = useState(false);
  const [message, setMessage] = useState('');
  const [backgroundFailed, setBackgroundFailed] = useState(false);
  const busy = loading || googlePending;

  useEffect(() => {
    if (!googlePending) return undefined;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setGooglePending(false);
    });
    return () => subscription.remove();
  }, [googlePending]);

  const handleSubmit = async () => {
    if (busy) return;
    setCallbackErrorDismissed(true);
    if (mode === 'register' && !name.trim()) {
      setMessage('Enter your name to create an account.');
      return;
    }
    if (!email.trim() || !password) {
      setMessage('Enter your email and password to continue.');
      return;
    }

    setLoading(true);
    setMessage('');
    try {
      if (mode === 'register') {
        const emailRedirectTo = nextPath
          ? Platform.OS === 'web' && typeof window !== 'undefined'
            ? `${window.location.origin}${nextPath}`
            : Linking.createURL(nextPath.replace(/^\//, ''))
          : undefined;
        const result = await signUp(name.trim(), email.trim(), password, emailRedirectTo);
        if (result === 'confirmation-required') {
          setMessage('Your account is ready. Confirm your email, then log in to continue.');
        }
      } else {
        await signIn(email.trim(), password);
      }
    } catch (error) {
      const errorText = error instanceof Error ? error.message.toLowerCase() : '';
      console.warn('Authentication request failed');
      if (errorText.includes('invalid login credentials') || errorText.includes('invalid credentials')) {
        setMessage('Email or password is incorrect.');
      } else if (errorText.includes('rate limit')) {
        setMessage('Too many attempts. Wait a while, then try again.');
      } else if (errorText.includes('network') || errorText.includes('fetch')) {
        setMessage('Unable to connect to the server. Check your internet connection and try again.');
      } else if (errorText.includes('supabase') && errorText.includes('configuration')) {
        setMessage('The app is missing its server configuration. Please update the app configuration.');
      } else {
        setMessage('We could not complete sign-in. Check your details and try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (busy) return;
    setCallbackErrorDismissed(true);
    setLoading(true);
    setMessage('');
    try {
      await signInWithGoogle(nextPath);
      if (Platform.OS !== 'web') setGooglePending(true);
    } catch (error) {
      setGooglePending(false);
      const errorText = error instanceof Error ? error.message.toLowerCase() : '';
      console.warn('Google authentication request failed');
      if (errorText.includes('provider is not enabled') || errorText.includes('google')) {
        setMessage('Google sign-in is unavailable. Check the Google provider configuration and try again.');
      } else if (errorText.includes('network') || errorText.includes('fetch')) {
        setMessage('Unable to connect to the server. Check your internet connection and try again.');
      } else {
        setMessage('We could not start Google sign-in. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const switchMode = () => {
    if (busy) return;
    setCallbackErrorDismissed(true);
    setMessage('');
    setMode((currentMode) => currentMode === 'login' ? 'register' : 'login');
  };

  const displayedMessage = message || (
    callbackError && !callbackErrorDismissed
      ? 'Sign-in could not be completed. Try again or use email and password.'
      : ''
  );

  const content = (
    <ScrollView
      contentContainerStyle={[styles.container, { paddingHorizontal: layout.gutter, paddingBottom: Math.max(insets.bottom, 16) + spacing.lg }]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
    >
      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        <View style={[styles.mark, { backgroundColor: colors.primary }]}>
          <Text style={[styles.markText, { color: colors.onPrimary }]}>FN</Text>
        </View>
        <Text style={[styles.title, { color: colors.heading }]}>Family Nexus</Text>
        <Text style={[styles.subtitle, { color: colors.body }]}>
          Welcome to the private family workspace.
        </Text>

        {mode === 'login' ? (
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Continue with Google"
              accessibilityState={{ disabled: busy }}
              style={({ pressed }) => [
                styles.googleButton,
                { borderColor: colors.border, backgroundColor: colors.surface },
                pressed && !busy && styles.buttonPressed,
                busy && styles.buttonDisabled,
              ]}
              onPress={() => void handleGoogleSignIn()}
              disabled={busy}
            >
              {loading ? <ActivityIndicator color={colors.primary} /> : null}
              {!loading && googlePending ? <ActivityIndicator color={colors.primary} /> : null}
              {!busy ? <Text style={[styles.googleMark, { color: colors.primary }]}>G</Text> : null}
              {!loading ? (
                <Text style={[styles.googleButtonText, { color: colors.heading }]}>
                  {googlePending ? 'Waiting for Google…' : 'Continue with Google'}
                </Text>
              ) : null}
            </Pressable>
            <View style={styles.divider}>
              <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
              <Text style={[styles.dividerText, { color: colors.muted }]}>OR CONTINUE WITH EMAIL</Text>
              <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
            </View>
          </>
        ) : null}

        {mode === 'register' ? (
          <TextInput
            style={[styles.input, { color: colors.heading, borderColor: colors.border, backgroundColor: colors.surfaceMuted }]}
            accessibilityLabel="Full name"
            placeholder="Full name"
            placeholderTextColor={colors.muted}
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
            autoCorrect={false}
            editable={!busy}
          />
        ) : null}

        <TextInput
          style={[styles.input, { color: colors.heading, borderColor: colors.border, backgroundColor: colors.surfaceMuted }]}
          accessibilityLabel="Email"
          placeholder="Email"
          placeholderTextColor={colors.muted}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          editable={!busy}
          textContentType="emailAddress"
          returnKeyType="next"
        />
        <TextInput
          style={[styles.input, { color: colors.heading, borderColor: colors.border, backgroundColor: colors.surfaceMuted }]}
          accessibilityLabel="Password"
          placeholder="Password"
          placeholderTextColor={colors.muted}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          editable={!busy}
          textContentType={mode === 'login' ? 'password' : 'newPassword'}
          onSubmitEditing={() => void handleSubmit()}
        />

        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.primaryButton,
            { backgroundColor: colors.primary },
            pressed && !busy && styles.buttonPressed,
            busy && styles.buttonDisabled,
          ]}
          onPress={() => void handleSubmit()}
          disabled={busy}
        >
          {loading ? (
            <ActivityIndicator color={colors.onPrimary} />
          ) : (
            <Text style={[styles.primaryButtonText, { color: colors.onPrimary }]}>
              {mode === 'login' ? 'Login with email' : 'Create account'}
            </Text>
          )}
        </Pressable>

        {displayedMessage ? (
          <Text accessibilityRole="alert" style={[styles.message, { color: colors.danger }]}>
            {displayedMessage}
          </Text>
        ) : null}

        {mode === 'login' ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/forgot-password' as never)}
            disabled={busy}
            style={styles.forgotButton}
          >
            <Text style={[styles.forgotText, { color: colors.primary }]}>Forgot password?</Text>
          </Pressable>
        ) : null}

        <Pressable accessibilityRole="button" onPress={switchMode} disabled={busy}>
          <Text style={[styles.switchText, { color: colors.primary }]}>
            {mode === 'login' ? 'Need an account? Register' : 'Already have an account? Login'}
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );

  if (AUTH_BACKGROUND_IMAGE_URL && !backgroundFailed) {
    return (
      <ImageBackground
        source={{ uri: AUTH_BACKGROUND_IMAGE_URL }}
        onError={() => setBackgroundFailed(true)}
        style={styles.background}
        imageStyle={styles.backgroundImage}
      >
        <View style={styles.overlay}>{content}</View>
      </ImageBackground>
    );
  }

  return <View style={[styles.fallback, { backgroundColor: colors.background }]}>{content}</View>;
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: spacing.xl,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  background: {
    flex: 1,
    minHeight: '100%',
  },
  backgroundImage: {
    opacity: 0.58,
  },
  overlay: {
    flex: 1,
    minHeight: '100%',
    backgroundColor: 'rgba(35, 24, 19, 0.34)',
  },
  fallback: {
    flex: 1,
  },
  card: {
    borderRadius: radii.lg,
    padding: 24,
    borderWidth: StyleSheet.hairlineWidth,
    ...elevation.card,
  },
  mark: {
    width: 46,
    height: 46,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  markText: {
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 1,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    marginBottom: 20,
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: radii.sm,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 14,
    fontSize: 16,
  },
  googleButton: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: radii.sm,
    paddingHorizontal: 14,
  },
  googleMark: {
    fontSize: 20,
    fontWeight: '800',
  },
  googleButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 18,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  primaryButton: {
    minHeight: 48,
    borderRadius: radii.sm,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  buttonPressed: {
    opacity: 0.9,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  message: {
    marginTop: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  forgotButton: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  forgotText: {
    fontSize: 14,
    fontWeight: '600',
  },
  switchText: {
    marginTop: 20,
    textAlign: 'center',
    fontWeight: '600',
  },
});
