import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Appearance, Platform } from 'react-native';
import * as Linking from 'expo-linking';
import type { User } from '@supabase/supabase-js';

import { hasSupabaseConfig, requireSupabase, supabase } from '../lib/supabase';

export type ProfileRecord = {
  id: string;
  name: string | null;
  email: string | null;
  phone_number: string | null;
  residence: string | null;
  avatar_media_id: string | null;
  profile_completed: boolean | null;
  username: string | null;
  created_at: string;
  updated_at: string;
};

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  pendingEmail: string | null;
};

export type ThemePreference = 'SYSTEM' | 'LIGHT' | 'DARK';

type AuthContextValue = {
  session: SessionUser | null;
  profile: ProfileRecord | null;
  isLoading: boolean;
  isPasswordRecovery: boolean;
  isProfileComplete: boolean;
  refreshProfile: () => Promise<ProfileRecord | null>;
  themePreference: ThemePreference;
  setThemePreference: (preference: ThemePreference) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signInWithGoogle: (nextPath?: string) => Promise<void>;
  signUp: (name: string, email: string, password: string, emailRedirectTo?: string) => Promise<'signed-in' | 'confirmation-required'>;
  requestPasswordReset: (email: string, redirectTo: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  markPasswordRecovery: () => void;
  updateProfile: (input: {
    name?: string;
    email?: string | null;
    phone_number?: string | null;
    residence?: string | null;
    avatar_media_id?: string | null;
  }) => Promise<ProfileRecord>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

async function fetchProfile(userId: string): Promise<ProfileRecord | null> {
  if (!supabase) {
    return null;
  }

  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();

  if (error && error.code !== 'PGRST116') {
    throw error;
  }

  return (data as ProfileRecord | null) ?? null;
}

async function ensureProfileRecord(userId: string, fallbackName?: string, email?: string | null) {
  const client = requireSupabase();
  const existing = await fetchProfile(userId);

  if (existing) {
    return existing;
  }

  const profilePayload = {
    id: userId,
    name: fallbackName?.trim() || 'Family member',
    email: email ?? null,
    profile_completed: false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await client.from('profiles').insert(profilePayload).select('*').single();

  if (error) {
    throw error;
  }

  return data as ProfileRecord;
}

async function getProfileForAuthUser(user: User) {
  const existing = await ensureProfileRecord(user.id, user.user_metadata?.name, user.email ?? null);
  if (existing.email === (user.email ?? null)) {
    return existing;
  }

  const { data, error } = await requireSupabase()
    .from('profiles')
    .update({ email: user.email ?? null, updated_at: new Date().toISOString() })
    .eq('id', user.id)
    .select('*')
    .single();

  if (error || !data) {
    console.warn('Confirmed account email could not be synchronized with the profile', {
      code: error?.code,
    });
    return existing;
  }

  return data as ProfileRecord;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<SessionUser | null>(null);
  const [profile, setProfile] = useState<ProfileRecord | null>(null);
  const [isLoading, setIsLoading] = useState(() => !!supabase);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);
  const [themePreference, setThemePreferenceState] = useState<ThemePreference>('LIGHT');

  useEffect(() => {
    void AsyncStorage.getItem('family-nexus-theme').then((stored) => {
      if (stored === 'SYSTEM' || stored === 'LIGHT' || stored === 'DARK') {
        setThemePreferenceState(stored);
      }
    });
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'web' && typeof Appearance.setColorScheme === 'function') {
      Appearance.setColorScheme(themePreference === 'SYSTEM' ? 'unspecified' : themePreference.toLowerCase() as 'light' | 'dark');
    }
  }, [themePreference]);

  const syncAuthState = async () => {
    if (!hasSupabaseConfig || !supabase) {
      return;
    }

    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) {
      throw sessionError;
    }

    const active = sessionData.session?.user;
    if (!active) {
      setSession(null);
      setProfile(null);
      setIsPasswordRecovery(false);
      setIsLoading(false);
      return;
    }

    const nextProfile = await getProfileForAuthUser(active);
    const nextSession: SessionUser = {
      id: active.id,
      email: active.email ?? '',
      name: nextProfile?.name ?? active.user_metadata?.name ?? 'Family member',
      pendingEmail: active.new_email ?? null,
    };

    setSession(nextSession);
    setProfile(nextProfile);
    setIsLoading(false);
  };

  useEffect(() => {
    if (!supabase) {
      return undefined;
    }

    void Promise.resolve().then(syncAuthState);

    const { data: authListener } = supabase.auth.onAuthStateChange(async (event, nextSession) => {
      if (!nextSession?.user) {
        setSession(null);
        setProfile(null);
        setIsPasswordRecovery(false);
        setIsLoading(false);
        return;
      }

      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
      }

      const nextProfile = await getProfileForAuthUser(nextSession.user);
      setSession({
        id: nextSession.user.id,
        email: nextSession.user.email ?? '',
        name: nextProfile?.name ?? nextSession.user.user_metadata?.name ?? 'Family member',
        pendingEmail: nextSession.user.new_email ?? null,
      });
      setProfile(nextProfile);
      setIsLoading(false);
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    const client = requireSupabase();
    const { data, error } = await client.auth.signInWithPassword({ email, password });

    if (error || !data.user) {
      throw new Error(error?.message ?? 'Unable to sign in.');
    }

    const nextProfile = await ensureProfileRecord(data.user.id, data.user.user_metadata?.name, data.user.email ?? email);
    setSession({
      id: data.user.id,
      email: data.user.email ?? email,
      name: nextProfile?.name ?? data.user.user_metadata?.name ?? 'Family member',
      pendingEmail: data.user.new_email ?? null,
    });
    setProfile(nextProfile);
  };

  const signInWithGoogle = async (nextPath?: string) => {
    const client = requireSupabase();
    const redirectTo = Platform.OS === 'web' && typeof window !== 'undefined'
      ? `${window.location.origin}${nextPath ? `/?next=${encodeURIComponent(nextPath)}` : '/'}`
      : Linking.createURL('', nextPath ? { queryParams: { next: nextPath } } : undefined);
    const { data, error } = await client.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        skipBrowserRedirect: Platform.OS !== 'web',
      },
    });

    if (error) throw error;
    if (Platform.OS !== 'web' && data.url) {
      await Linking.openURL(data.url);
    }
  };

  const requestPasswordReset = async (email: string, redirectTo: string) => {
    const { error } = await requireSupabase().auth.resetPasswordForEmail(email.trim(), { redirectTo });
    if (error) throw error;
  };

  const updatePassword = async (password: string) => {
    const { error } = await requireSupabase().auth.updateUser({ password });
    if (error) throw error;
    setIsPasswordRecovery(false);
  };

  const markPasswordRecovery = useCallback(() => setIsPasswordRecovery(true), []);

  const signUp = async (name: string, email: string, password: string, emailRedirectTo?: string) => {
    const client = requireSupabase();
    const { data, error } = await client.auth.signUp({
      email,
      password,
      options: {
        data: { name },
        ...(emailRedirectTo ? { emailRedirectTo } : {}),
      },
    });

    if (error || !data.user) {
      throw new Error(error?.message ?? 'Unable to create account.');
    }

    if (!data.session) {
      setSession(null);
      setProfile(null);
      setIsPasswordRecovery(false);
      return 'confirmation-required';
    }

    const nextProfile = await ensureProfileRecord(data.user.id, name, data.user.email ?? email);
    setSession({
      id: data.user.id,
      email: data.user.email ?? email,
      name: nextProfile?.name ?? name,
      pendingEmail: data.user.new_email ?? null,
    });
    setProfile(nextProfile);
    return 'signed-in';
  };

  const updateProfile = useCallback(async (input: {
    name?: string;
    email?: string | null;
    phone_number?: string | null;
    residence?: string | null;
    avatar_media_id?: string | null;
  }) => {
    const client = requireSupabase();
    const { data: authData, error: authError } = await client.auth.getUser();
    const currentUser = authData.user;

    if (authError || !currentUser) {
      throw new Error('Authentication required to update profile.');
    }

    const requestedEmail = input.email?.trim();
    let pendingEmail = currentUser.new_email ?? null;
    if (
      requestedEmail &&
      requestedEmail.toLowerCase() !== (currentUser.email ?? '').toLowerCase() &&
      requestedEmail.toLowerCase() !== (currentUser.new_email ?? '').toLowerCase()
    ) {
      const emailRedirectTo = Platform.OS === 'web' && typeof window !== 'undefined'
        ? window.location.origin
        : Linking.createURL('');
      const { data: updatedAuth, error: emailError } = await client.auth.updateUser(
        { email: requestedEmail },
        { emailRedirectTo }
      );
      if (emailError || !updatedAuth.user) {
        throw new Error(emailError?.message ?? 'The account email could not be updated.');
      }
      pendingEmail = updatedAuth.user.new_email ?? requestedEmail;
    }

    const payload = {
      id: currentUser.id,
      name: input.name ?? profile?.name ?? '',
      email: currentUser.email ?? null,
      phone_number: input.phone_number ?? profile?.phone_number ?? null,
      residence: input.residence ?? profile?.residence ?? null,
      avatar_media_id: input.avatar_media_id ?? profile?.avatar_media_id ?? null,
      profile_completed: true,
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await client.from('profiles').upsert(payload).select('*').single();

    if (error || !data) {
      throw new Error(error?.message ?? 'Unable to save profile.');
    }

    const nextProfile = data as ProfileRecord;
    setProfile(nextProfile);
    setSession((current) => current ? { ...current, pendingEmail } : current);
    setSession((current) =>
      current
        ? {
            ...current,
            name: nextProfile.name ?? current.name,
            email: nextProfile.email ?? current.email,
          }
        : current
    );

    return nextProfile;
  }, [profile]);

  const refreshProfile = useCallback(async () => {
    const userId = session?.id ?? (await requireSupabase().auth.getUser()).data.user?.id;
    if (!userId) return null;
    const nextProfile = await fetchProfile(userId);
    setProfile(nextProfile);
    setSession((current) => current && nextProfile ? { ...current, name: nextProfile.name ?? current.name, email: nextProfile.email ?? current.email } : current);
    return nextProfile;
  }, [session]);

  const signOut = async () => {
    if (!supabase) {
      throw new Error('Supabase is not configured.');
    }

    const { error } = await supabase.auth.signOut();
    if (error) {
      throw new Error(error.message);
    }

    setSession(null);
    setProfile(null);
    setIsPasswordRecovery(false);
  };

  const setThemePreference = async (preference: ThemePreference) => {
    setThemePreferenceState(preference);
    await AsyncStorage.setItem('family-nexus-theme', preference);
  };

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      profile,
      isLoading,
      isPasswordRecovery,
      isProfileComplete: !!profile?.profile_completed && !!profile?.name && profile.name.trim().length > 0,
      refreshProfile,
      themePreference,
      setThemePreference,
      signIn,
      signInWithGoogle,
      signUp,
      requestPasswordReset,
      updatePassword,
      markPasswordRecovery,
      updateProfile,
      signOut,
    }),
    [session, profile, isLoading, isPasswordRecovery, themePreference, updateProfile, refreshProfile, markPasswordRecovery]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);

  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }

  return ctx;
}
