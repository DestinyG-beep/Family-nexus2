import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '../context/AuthContext';
import { radii, spacing } from '../theme/tokens';
import { useAppTheme } from '../theme/useAppTheme';

export default function ProfileSetupForm() {
  const router = useRouter();
  const { updateProfile, profile, session } = useAuth();
  const { colors, layout } = useAppTheme();
  const insets = useSafeAreaInsets();
  const [name, setName] = useState(profile?.name ?? session?.name ?? '');
  const [email, setEmail] = useState(profile?.email ?? session?.email ?? '');
  const [phone, setPhone] = useState(profile?.phone_number ?? '');
  const [residence, setResidence] = useState(profile?.residence ?? '');
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Name required', 'Please provide a name before entering the family app.');
      return;
    }

    setLoading(true);

    try {
      await updateProfile({
        name: name.trim(),
        email: email.trim() || null,
        phone_number: phone.trim() || null,
        residence: residence.trim() || null,
      });

      router.replace('/');
    } catch (error) {
      Alert.alert('Profile update failed', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={[styles.flex, { backgroundColor: colors.background }]} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
    <ScrollView contentContainerStyle={[styles.container, { paddingHorizontal: layout.gutter, paddingBottom: Math.max(insets.bottom, 16) + spacing.lg }]} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.heading }]}>Complete your profile</Text>
        <Text style={[styles.subtitle, { color: colors.body }]}>Name is required before you can access the family app.</Text>

        <TextInput accessibilityLabel="Name" style={[styles.input, { color: colors.heading, borderColor: colors.border, backgroundColor: colors.surfaceMuted }]} placeholder="Name" placeholderTextColor={colors.muted} value={name} onChangeText={setName} />
        <TextInput
          style={[styles.input, { color: colors.heading, borderColor: colors.border, backgroundColor: colors.surfaceMuted }]}
          accessibilityLabel="Email"
          placeholder="Email"
          placeholderTextColor={colors.muted}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <TextInput accessibilityLabel="Phone" style={[styles.input, { color: colors.heading, borderColor: colors.border, backgroundColor: colors.surfaceMuted }]} placeholder="Phone" placeholderTextColor={colors.muted} value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        <TextInput accessibilityLabel="Residence" style={[styles.input, { color: colors.heading, borderColor: colors.border, backgroundColor: colors.surfaceMuted }]} placeholder="Residence" placeholderTextColor={colors.muted} value={residence} onChangeText={setResidence} />

        <Pressable accessibilityRole="button" accessibilityState={{ disabled: loading }} style={[styles.primaryButton, { backgroundColor: colors.primary }, loading && styles.disabled]} onPress={handleSave} disabled={loading}>
          {loading ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={[styles.primaryButtonText, { color: colors.onPrimary }]}>Continue to app</Text>}
        </Pressable>
      </View>
    </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    paddingVertical: spacing.xl,
  },
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radii.lg,
    padding: spacing.xl,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    marginBottom: 20,
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: radii.sm,
    paddingHorizontal: 14,
    marginBottom: 14,
  },
  primaryButton: {
    minHeight: 48,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    fontWeight: '700',
  },
  disabled: { opacity: 0.6 },
});
