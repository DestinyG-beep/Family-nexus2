import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import InfoButton from './InfoButton';
import { createFamily } from '../lib/familyService';
import { useAppTheme } from '../theme/useAppTheme';

function FieldHeading({ label, title, message }: { label: string; title: string; message: string }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.fieldHeading}>
      <Text style={[styles.label, { color: colors.heading }]}>{label}</Text>
      <InfoButton title={title} message={message} />
    </View>
  );
}

export default function FamilyCreationForm() {
  const router = useRouter();
  const { colors, layout } = useAppTheme();
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [memberLimit, setMemberLimit] = useState('12');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = async () => {
    if (name.trim().length < 5) {
      setError('Use a family name with at least 5 characters.');
      return;
    }
    if (password.trim().length < 8) {
      setError('Use a family password with at least 8 characters.');
      return;
    }

    const parsedLimit = Number(memberLimit);
    if (!Number.isInteger(parsedLimit) || parsedLimit <= 0) {
      setError('Maximum members must be a positive whole number.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      await createFamily({ name: name.trim(), password: password.trim(), memberLimit: parsedLimit });
      router.replace({ pathname: '/(tabs)', params: { familyCreated: '1' } });
    } catch (createError) {
      console.warn('Family creation form failed', createError instanceof Error ? createError.message : 'unknown error');
      setError(createError instanceof Error ? createError.message : 'We could not create the family. Try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={[styles.flex, { backgroundColor: colors.background }]} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={[styles.container, { paddingHorizontal: layout.gutter }]} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}>
        <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.backButton}>
          <Feather name="arrow-left" size={19} color={colors.primary} />
          <Text style={[styles.backText, { color: colors.primary }]}>Home</Text>
        </Pressable>

        <View style={styles.intro}>
          <View style={[styles.iconWrap, { backgroundColor: `${colors.primary}18` }]}><Feather name="users" size={25} color={colors.primary} /></View>
          <Text style={[styles.title, { color: colors.heading }]}>Create your family</Text>
          <Text style={[styles.subtitle, { color: colors.body }]}>Create a private family space where your family can share and stay connected.</Text>
        </View>

        <View style={[styles.form, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <FieldHeading
            label="Family name"
            title="Family name"
            message="This is the name family members will see. Choose one they will recognize."
          />
          <TextInput
            style={[styles.input, { color: colors.heading, borderColor: colors.border, backgroundColor: colors.surfaceMuted }]}
            accessibilityLabel="Family name"
            placeholder="The Martins"
            placeholderTextColor={colors.muted}
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
            maxLength={80}
            returnKeyType="next"
          />

          <FieldHeading
            label="Family password"
            title="Family password"
            message="This password is used when someone joins your family directly. Keep it private and only share it with people you trust."
          />
          <TextInput
            style={[styles.input, { color: colors.heading, borderColor: colors.border, backgroundColor: colors.surfaceMuted }]}
            accessibilityLabel="Family password"
            placeholder="Enter a private family password"
            placeholderTextColor={colors.muted}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            returnKeyType="next"
          />

          <FieldHeading
            label="Maximum members"
            title="Maximum members"
            message="This limits how many people can belong to the family. Lowering the limit does not remove existing members. New people cannot join once the limit is reached."
          />
          <TextInput
            style={[styles.input, { color: colors.heading, borderColor: colors.border, backgroundColor: colors.surfaceMuted }]}
            value={memberLimit}
            accessibilityLabel="Maximum members"
            onChangeText={setMemberLimit}
            keyboardType="number-pad"
            returnKeyType="done"
          />
          <Text style={[styles.fieldHint, { color: colors.muted }]}>Starting maximum: 12 people. Change this value as needed; current members will not be removed if you lower it.</Text>

          {error ? <Text accessibilityRole="alert" style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}

          <Pressable accessibilityRole="button" accessibilityState={{ disabled: loading }} style={[styles.primaryButton, { backgroundColor: colors.primary }, loading && styles.disabled]} onPress={handleCreate} disabled={loading}>
            {loading ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={[styles.primaryText, { color: colors.onPrimary }]}>Create Family</Text>}
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { width: '100%', maxWidth: 760, alignSelf: 'center', paddingVertical: 20, paddingBottom: 44 },
  backButton: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start' },
  backText: { color: '#176b63', fontSize: 15, fontWeight: '700' },
  intro: { marginTop: 15, marginBottom: 25 },
  iconWrap: { width: 48, height: 48, borderRadius: 8, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  title: { fontSize: 26, fontWeight: '700' },
  subtitle: { fontSize: 15, lineHeight: 22, marginTop: 8, maxWidth: 560 },
  form: { padding: 18, borderRadius: 10, borderWidth: StyleSheet.hairlineWidth },
  fieldHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 9, marginBottom: 2 },
  label: { fontSize: 14, fontWeight: '700' },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 8, paddingHorizontal: 13, fontSize: 15, marginBottom: 10 },
  fieldHint: { fontSize: 12, lineHeight: 18, marginTop: -4, marginBottom: 8 },
  error: { fontSize: 14, lineHeight: 20, marginVertical: 9 },
  primaryButton: { minHeight: 48, borderRadius: 8, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  primaryText: { fontSize: 15, fontWeight: '700' },
  disabled: { opacity: 0.65 },
});