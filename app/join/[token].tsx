import { Feather } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import InfoButton from '../../src/components/InfoButton';
import { useAuth } from '../../src/context/AuthContext';
import { FamilyInvitationPreview, getFamilyInvitation, joinFamilyWithInvitation } from '../../src/lib/familyService';
import { useAppTheme } from '../../src/theme/useAppTheme';

export default function InvitationRoute() {
  const router = useRouter();
  const { token: routeToken } = useLocalSearchParams<{ token?: string }>();
  const token = Array.isArray(routeToken) ? routeToken[0] : routeToken;
  const { session } = useAuth();
  const { colors, layout } = useAppTheme();
  const [preview, setPreview] = useState<FamilyInvitationPreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState('');
  const [password, setPassword] = useState('');

  const loadInvitation = useCallback(async () => {
    if (!token || !/^[a-f0-9]{64}$/i.test(token)) {
      return { status: 'invalid' } as FamilyInvitationPreview;
    }
    return getFamilyInvitation(token);
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void loadInvitation()
        .then((result) => {
          if (active) {
            setPreview(result);
            setError('');
          }
        })
        .catch((loadError) => {
          console.warn('Invitation preview failed', loadError instanceof Error ? loadError.message : 'unknown error');
          if (active) setError(loadError instanceof Error ? loadError.message : 'This invitation could not be checked. Try again later.');
        })
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }, [loadInvitation])
  );

  const retryInvitation = () => {
    setLoading(true);
    setError('');
    void loadInvitation()
      .then((result) => setPreview(result))
      .catch(() => setError('This invitation could not be checked. Try again later.'))
      .finally(() => setLoading(false));
  };

  const acceptInvitation = async () => {
    if (!session) {
      router.push({ pathname: '/', params: { next: `/join/${token}` } });
      return;
    }
    if (password.length < 8) {
      setError('Enter the family password with at least 8 characters.');
      return;
    }

    setJoining(true);
    setError('');
    try {
      const result = await joinFamilyWithInvitation(token, password);
      if (result.status === 'joined' || result.status === 'already_member') {
        router.replace({ pathname: '/(tabs)', params: { familyJoined: result.status === 'joined' ? '1' : undefined } });
        return;
      }
      if (result.status === 'family_full') {
        setError('This family has reached its maximum size. Ask the owner for help.');
      } else if (result.status === 'invitation_expired' || result.status === 'invitation_exhausted') {
        setError('This invitation has expired or has already been used. Ask for a new link.');
      } else if (result.status === 'restricted') {
        setError('Your access to this family is restricted. Contact a family Admin.');
      } else if (result.status === 'membership_not_allowed') {
        setError('Your previous membership was removed by a family Admin. Contact an Admin if access should be restored.');
      } else if (result.status === 'invalid_password') {
        setError('That family password is incorrect. Check it and try again.');
      } else {
        setError('This invitation is no longer valid. Ask for a new link.');
      }
    } catch (joinError) {
      console.warn('Invitation acceptance failed', joinError instanceof Error ? joinError.message : 'unknown error');
      setError(joinError instanceof Error ? joinError.message : 'We could not complete this invitation. Try again.');
    } finally {
      setJoining(false);
    }
  };

  const invitationMessage = (status: FamilyInvitationPreview['status']) => {
    if (status === 'expired') return 'This invitation has expired. Ask for a new link.';
    if (status === 'revoked') return 'This invitation is no longer active. Ask for a new link.';
    if (status === 'exhausted') return 'This invitation has already been used.';
    return 'This invitation could not be found. Check the link or ask for another.';
  };

  const canJoin = preview?.status === 'valid';
  const alreadyMember = preview?.status === 'already_member';

  return (
    <KeyboardAvoidingView style={[styles.flex, { backgroundColor: colors.background }]} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
    <ScrollView style={styles.scroll} contentContainerStyle={[styles.content, { paddingHorizontal: layout.gutter }]} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}>
      <View style={[styles.inviteIcon, { backgroundColor: `${colors.primary}18` }]}><Feather name="users" size={34} color={colors.primary} /></View>
      {loading ? (
        <View style={styles.loading}><ActivityIndicator color={colors.primary} /><Text style={[styles.body, { color: colors.body }]}>Checking invitation...</Text></View>
      ) : preview?.family_name ? (
        <>
          <Text style={[styles.title, { color: colors.heading }]}>{preview.family_name}</Text>
          <Text style={[styles.body, { color: colors.body }]}>You&apos;ve been invited to join this family on Family Nexus.</Text>
          {alreadyMember ? <Text style={[styles.note, { color: colors.secondary }]}>You already belong to this family.</Text> : null}
          {canJoin || alreadyMember ? (
            <>
              {session && canJoin ? (
                <View style={styles.passwordSection}>
                  <View style={styles.passwordHeading}>
                    <Text style={[styles.passwordLabel, { color: colors.heading }]}>Family password</Text>
                    <InfoButton title="Invitation password" message="Anyone with this invitation link can request to join this family. The family password is still required to complete the request." />
                  </View>
                  <TextInput
                    style={[styles.passwordInput, { color: colors.heading, borderColor: colors.border, backgroundColor: colors.surface }]}
                    accessibilityLabel="Family password"
                    placeholder="Enter the family password"
                    placeholderTextColor={colors.muted}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                    autoCapitalize="none"
                    returnKeyType="done"
                    onSubmitEditing={() => void acceptInvitation()}
                  />
                </View>
              ) : null}
              <Pressable accessibilityRole="button" onPress={() => void (alreadyMember ? router.replace('/(tabs)') : acceptInvitation())} disabled={joining} style={[styles.primaryButton, { backgroundColor: colors.primary }, joining && styles.disabled]}>
                {joining ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={[styles.primaryText, { color: colors.onPrimary }]}>
                  {alreadyMember ? 'Go to Home' : joining ? 'Joining family...' : `Join ${preview.family_name}`}
                </Text>}
              </Pressable>
            </>
          ) : (
            <Text accessibilityRole="alert" style={styles.error}>{invitationMessage(preview.status)}</Text>
          )}
        </>
      ) : (
        <>
            <Text style={[styles.title, { color: colors.heading }]}>Family invitation</Text>
          <Text accessibilityRole="alert" style={[styles.error, { color: colors.danger }]}>{error || (preview ? invitationMessage(preview.status) : 'This invitation could not be loaded.')}</Text>
          <Pressable accessibilityRole="button" onPress={retryInvitation} style={[styles.secondaryButton, { borderColor: colors.border }]}>
            <Text style={[styles.secondaryText, { color: colors.primary }]}>Try again</Text>
          </Pressable>
        </>
      )}
      {error && preview?.family_name ? <Text accessibilityRole="alert" style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
      {!session && canJoin ? <Text style={[styles.footnote, { color: colors.muted }]}>You&apos;ll sign in or create an account before joining. This link does not reveal private family content.</Text> : null}
    </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { flex: 1 },
  content: { flexGrow: 1, width: '100%', maxWidth: 600, alignSelf: 'center', justifyContent: 'center', alignItems: 'center', paddingVertical: 24 },
  inviteIcon: { width: 68, height: 68, borderRadius: 34, alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
  title: { fontSize: 26, fontWeight: '700', textAlign: 'center', marginBottom: 10 },
  body: { fontSize: 15, lineHeight: 22, textAlign: 'center' },
  loading: { minHeight: 100, justifyContent: 'center', alignItems: 'center', gap: 12 },
  note: { color: '#176b63', marginTop: 14, fontWeight: '600' },
  primaryButton: { width: '100%', minHeight: 48, borderRadius: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, marginTop: 22 },
  primaryText: { fontSize: 15, fontWeight: '700' },
  secondaryButton: { minHeight: 48, borderRadius: 7, borderWidth: 1, borderColor: '#a8bcb2', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, marginTop: 15 },
  secondaryText: { color: '#176b63', fontWeight: '700' },
  footnote: { color: '#74817c', fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 18 },
  passwordSection: { width: '100%', marginTop: 22 },
  passwordHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  passwordLabel: { color: '#203a36', fontWeight: '700', fontSize: 14 },
  passwordInput: { width: '100%', minHeight: 48, borderWidth: 1, borderRadius: 8, paddingHorizontal: 13, fontSize: 15 },
  error: { color: '#9b332b', fontSize: 14, lineHeight: 20, textAlign: 'center', marginTop: 16 },
  disabled: { opacity: 0.65 },
});