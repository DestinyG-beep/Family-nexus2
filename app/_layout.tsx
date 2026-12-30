import * as Linking from 'expo-linking';
import { Feather } from '@expo/vector-icons';
import { Stack, usePathname, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ComponentProps } from 'react';
import { useEffect } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaProvider, SafeAreaView, initialWindowMetrics, useSafeAreaInsets } from 'react-native-safe-area-context';
import { NavigationBar } from 'expo-navigation-bar';

import MemberAvatar from '../src/components/MemberAvatar';
import { AuthProvider, useAuth } from '../src/context/AuthContext';
import { supabase } from '../src/lib/supabase';
import { useAppTheme } from '../src/theme/useAppTheme';

const shellItems: { label: string; href: string; icon: ComponentProps<typeof Feather>['name'] }[] = [
  { label: 'Home', href: '/', icon: 'home' },
  { label: 'Calendar', href: '/calendar', icon: 'calendar' },
  { label: 'Media', href: '/media', icon: 'image' },
  { label: 'Profile', href: '/profile', icon: 'user' },
  { label: 'Settings', href: '/settings', icon: 'settings' },
];

function AuthRedirectHandler() {
  const url = Linking.useLinkingURL();
  const router = useRouter();
  const { markPasswordRecovery } = useAuth();

  useEffect(() => {
    if (Platform.OS === 'web' || !url || !supabase) return;

    const { queryParams, path, hostname } = Linking.parse(url);
    const code = queryParams?.code;
    const tokenHash = queryParams?.token_hash;
    const type = queryParams?.type;
    const isRecovery = type === 'recovery' ||
      path?.includes('reset-password') === true ||
      hostname === 'reset-password';
    const callbackError = queryParams?.error || queryParams?.error_description;

    if (typeof code === 'string') {
      void supabase.auth.exchangeCodeForSession(code).then(({ error }) => {
        if (error) {
          console.warn('Auth redirect could not be completed', {
            code: error.code,
          });
          if (isRecovery) router.replace('/reset-password?error=invalid_recovery_link' as never);
          else router.replace('/?authError=1' as never);
          return;
        }
        if (isRecovery) markPasswordRecovery();
        const next = queryParams?.next;
        if (typeof next === 'string' && /^\/join\/[a-f0-9]{64}$/i.test(next)) router.replace(next as never);
      });
      return;
    }

    if (typeof callbackError === 'string') {
      console.warn('Authentication redirect returned an error');
      router.replace('/?authError=1' as never);
      return;
    }

    if (typeof tokenHash === 'string' && (
      type === 'signup' ||
      type === 'email' ||
      type === 'email_change' ||
      type === 'recovery'
    )) {
      void supabase.auth
        .verifyOtp({
          token_hash: tokenHash,
          type,
        })
        .then(({ error }) => {
          if (error) {
            console.warn('Email confirmation could not be completed', {
              code: error.code,
            });
            if (type === 'recovery') router.replace('/reset-password?error=invalid_recovery_link' as never);
            else router.replace('/?authError=1' as never);
            return;
          }
          if (type === 'recovery') markPasswordRecovery();
        });
    }
  }, [markPasswordRecovery, router, url]);

  return null;
}

function AuthNavigationGuard() {
  const { session, isLoading } = useAuth();
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    if (isLoading) return;

    const firstSegment: string | undefined = segments[0];

    // The root "/" route is public because it contains AuthScreen.
    const isRootRoute = !firstSegment;

    // Invitation links must remain accessible while logged out.
    const isInvitationRoute = firstSegment === 'join';
    const isPasswordRecoveryRoute =
      firstSegment === 'forgot-password' || firstSegment === 'reset-password';

    if (!session && !isRootRoute && !isInvitationRoute && !isPasswordRecoveryRoute) {
      router.replace('/');
    }
  }, [session, isLoading, segments, router]);

  return null;
}

function RootNavigator() {
  const router = useRouter();
  const pathname = usePathname();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { session, profile } = useAuth();
  const { colors, isDark } = useAppTheme();
  const desktop = !!session && width >= 768;
  const nativeStackRoute = !!session && width < 768 && !['/', '/calendar', '/profile', '/settings'].includes(pathname);
  const expandedSidebar = width >= 1100;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar style={isDark ? 'light' : 'dark'} hidden={false} />
      {Platform.OS === 'android' ? <NavigationBar hidden={false} style={isDark ? 'dark' : 'light'} /> : null}
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top', 'left', 'right']}>
        <AuthRedirectHandler />
        <AuthNavigationGuard />
        <View style={styles.shell}>
          {desktop ? <View style={[styles.sidebar, { width: expandedSidebar ? 252 : 78, backgroundColor: colors.surface, borderRightColor: colors.border }]}>
            <View style={[styles.brand, !expandedSidebar && styles.brandCompact]}>
              <View style={[styles.brandMark, { backgroundColor: colors.secondary }]}><Feather name="users" size={19} color="#fff" /></View>
              {expandedSidebar ? <View style={styles.brandCopy}><Text style={[styles.brandName, { color: colors.heading }]}>Family Nexus</Text><Text style={[styles.brandCaption, { color: colors.muted }]}>Together, in one place</Text></View> : null}
            </View>
            <View style={styles.navList}>
              {shellItems.map((item) => {
                const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
                return <Pressable key={item.href} accessibilityRole="button" accessibilityLabel={item.label} accessibilityState={{ selected: active }} onPress={() => router.push(item.href as never)} style={[styles.navItem, expandedSidebar && styles.navItemExpanded, active && { backgroundColor: colors.surfaceMuted, borderLeftColor: colors.secondary }]}>
                  <Feather name={item.icon} size={19} color={active ? colors.primary : colors.muted} />
                  {expandedSidebar ? <Text style={[styles.navLabel, { color: active ? colors.heading : colors.body }, active && styles.navLabelActive]}>{item.label}</Text> : null}
                  {expandedSidebar && active ? <View style={[styles.navDot, { backgroundColor: colors.secondary }]} /> : null}
                </Pressable>;
              })}
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Open profile" onPress={() => router.push('/profile' as never)} style={[styles.profileLink, !expandedSidebar && styles.profileLinkCompact, { borderTopColor: colors.border }]}>
              <MemberAvatar name={profile?.name || session?.name || 'Family member'} size={38} />
              {expandedSidebar ? <View style={styles.profileCopy}><Text numberOfLines={1} style={[styles.profileName, { color: colors.heading }]}>{profile?.name || session?.name || 'Your profile'}</Text><Text numberOfLines={1} style={[styles.profileEmail, { color: colors.muted }]}>{session?.email || 'Account'}</Text></View> : null}
              {expandedSidebar ? <Feather name="chevron-right" size={16} color={colors.muted} /> : null}
            </Pressable>
          </View> : null}
          <View style={styles.main}>
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />
          </View>
        </View>
        {nativeStackRoute ? <View style={[styles.mobileBar, { height: 58 + Math.max(insets.bottom, 8), paddingBottom: Math.max(insets.bottom, 8), backgroundColor: colors.surface, borderTopColor: colors.border }]}>
          {shellItems.map((item) => <Pressable key={item.href} accessibilityRole="button" accessibilityLabel={item.label} onPress={() => router.push(item.href as never)} style={styles.mobileItem}>
            <Feather name={item.icon} size={19} color={pathname.startsWith(item.href) ? colors.primary : colors.muted} />
            <Text style={[styles.mobileLabel, { color: pathname.startsWith(item.href) ? colors.primary : colors.muted }]}>{item.label}</Text>
          </Pressable>)}
        </View> : null}
      </SafeAreaView>
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1, flexDirection: 'row' },
  sidebar: { flexShrink: 0, borderRightWidth: StyleSheet.hairlineWidth, paddingHorizontal: 14, paddingTop: 24, paddingBottom: 12 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 11, minHeight: 52, paddingHorizontal: 4, marginBottom: 34 },
  brandCompact: { justifyContent: 'center' },
  brandMark: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  brandCopy: { flex: 1, gap: 2 },
  brandName: { fontSize: 16, fontWeight: '700' },
  brandCaption: { fontSize: 11 },
  navList: { flex: 1, gap: 6 },
  navItem: { height: 48, borderLeftWidth: 3, borderLeftColor: 'transparent', borderRadius: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 12 },
  navItemExpanded: { justifyContent: 'flex-start' },
  navLabel: { flex: 1, fontSize: 14 },
  navLabelActive: { fontWeight: '700' },
  navDot: { width: 6, height: 6, borderRadius: 3 },
  profileLink: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: 3, paddingTop: 10 },
  profileLinkCompact: { justifyContent: 'center' },
  profileCopy: { flex: 1, minWidth: 0, gap: 2 },
  profileName: { fontSize: 13, fontWeight: '600' },
  profileEmail: { fontSize: 11 },
  main: { flex: 1, minWidth: 0 },
  mobileBar: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 5 },
  mobileItem: { flex: 1, minWidth: 0, alignItems: 'center', justifyContent: 'center', gap: 2 },
  mobileLabel: { fontSize: 10 },
});