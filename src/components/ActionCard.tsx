import { Feather } from '@expo/vector-icons';
import { Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';

import { useAppTheme } from '../theme/useAppTheme';
import { radii, spacing } from '../theme/tokens';

export default function ActionCard({ icon, title, description, onPress, accent = 'primary', style }: { icon: React.ComponentProps<typeof Feather>['name']; title: string; description: string; onPress: () => void; accent?: 'primary' | 'secondary'; style?: StyleProp<ViewStyle> }) {
  const { colors } = useAppTheme();
  const accentColor = accent === 'secondary' ? colors.secondary : colors.primary;
  return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.card, { backgroundColor: colors.surface, borderColor: colors.border }, style, pressed && { backgroundColor: colors.surfaceMuted }]}>
    <View style={[styles.icon, { backgroundColor: `${accentColor}18` }]}><Feather name={icon} size={20} color={accentColor} /></View>
    <View style={styles.copy}><Text style={[styles.title, { color: colors.heading }]}>{title}</Text><Text style={[styles.description, { color: colors.body }]}>{description}</Text></View>
    <Feather name="chevron-right" size={19} color={colors.muted} />
  </Pressable>;
}

const styles = StyleSheet.create({
  card: { minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderWidth: StyleSheet.hairlineWidth, borderRadius: radii.md },
  icon: { width: 42, height: 42, borderRadius: radii.sm, alignItems: 'center', justifyContent: 'center' },
  copy: { flex: 1, gap: 3 },
  title: { fontSize: 15, fontWeight: '700' },
  description: { fontSize: 13, lineHeight: 18 },
});
