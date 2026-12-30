import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import InfoButton from './InfoButton';
import { joinFamilyByCredentials } from '../lib/familyService';
import { useAppTheme } from '../theme/useAppTheme';

export default function FamilyJoinForm() {
  const router = useRouter();
  const { colors, layout } = useAppTheme();
  const [familyName, setFamilyName] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const join = async () => {
    if (familyName.trim().length < 5) {
      setError('Enter the family name. It must be at least 5 characters.');
      return;
    }
    if (password.length < 8) {
      setError('Enter a family password with at least 8 characters.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const result = await joinFamilyByCredentials(familyName.trim(), password);
      switch (result.status) {
        case 'joined':
          router.replace({ pathname: '/(tabs)', params: { familyJoined: '1' } });
          return;
        case 'already_member':
          setError('You already belong to this family.');
          return;
        case 'family_full':
          setError('This family has reached its maximum size and cannot accept new members.');
          return;
        case 'restricted':
          setError('Your access to this family is restricted. Contact a family Admin.');
          return;
        default:
          setError('We could not match that family and password. Check the details and try again.');
      }
    } catch (joinError) {
      console.warn('Family join form failed', joinError instanceof Error ? joinError.message : 'unknown error');
      setError(joinError instanceof Error ? joinError.message : 'We could not join this family. Try again later.');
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
          <View style={[styles.iconWrap, { backgroundColor: `${colors.primary}18` }]}><Feather name="user-plus" size={24} color={colors.primary} /></View>
          <Text style={[styles.title, { color: colors.heading }]}>Join a family</Text>
          <Text style={[styles.subtitle, { color: colors.body }]}>Join an existing family with its name and private family password. Invitation links can also take you straight here.</Text>
        </View>

        <View style={[styles.form, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.fieldHeading}>
            <Text style={[styles.label, { color: colors.heading }]}>Family name</Text>
            <InfoButton title="Family name" message="Enter the family name exactly as the family recognizes it. The family name and password are checked together. We do not reveal whether a family exists." />
          </View>
          <TextInput
            style={[styles.input, { color: colors.heading, borderColor: colors.border, backgroundColor: colors.surfaceMuted }]}
            accessibilityLabel="Family name"
            placeholder="The Martins"
            placeholderTextColor={colors.muted}
            value={familyName}
            onChangeText={setFamilyName}
            autoCapitalize="words"
            returnKeyType="next"
          />

          <View style={styles.fieldHeading}>
            <Text style={[styles.label, { color: colors.heading }]}>Family password</Text>
            <InfoButton title="Family password" message="A family Admin shares this password with trusted people. It is verified securely by the server and is never returned to the app. Invitation links also require this password to finish joining." />
          </View>
          <TextInput
            style={[styles.input, { color: colors.heading, borderColor: colors.border, backgroundColor: colors.surfaceMuted }]}
            accessibilityLabel="Family password"
            placeholder="Enter the family password"
            placeholderTextColor={colors.muted}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            returnKeyType="done"
            onSubmitEditing={() => void join()}
          />

          {error ? <Text accessibilityRole="alert" style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}

          <Pressable accessibilityRole="button" accessibilityState={{ disabled: loading }} style={[styles.primaryButton, { backgroundColor: colors.primary }, loading && styles.disabled]} onPress={() => void join()} disabled={loading}>
            {loading ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={[styles.primaryText, { color: colors.onPrimary }]}>Join Family</Text>}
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
  error: { fontSize: 14, lineHeight: 20, marginVertical: 9 },
  primaryButton: { minHeight: 48, borderRadius: 8, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  primaryText: { fontSize: 15, fontWeight: '700' },
  disabled: { opacity: 0.65 },
});
