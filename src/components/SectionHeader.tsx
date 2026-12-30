import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '../theme/useAppTheme';
import { typography } from '../theme/tokens';

export default function SectionHeader({ eyebrow, title, subtitle }: { eyebrow?: string; title: string; subtitle?: string }) {
  const { colors } = useAppTheme();
  return <View style={styles.wrap}>
    {eyebrow ? <Text style={[styles.eyebrow, { color: colors.primary }]}>{eyebrow}</Text> : null}
    <Text style={[styles.title, { color: colors.heading }]}>{title}</Text>
    {subtitle ? <Text style={[styles.subtitle, { color: colors.body }]}>{subtitle}</Text> : null}
  </View>;
}

const styles = StyleSheet.create({
  wrap: { gap: 3, flexShrink: 1 },
  eyebrow: { fontSize: typography.size.caption, fontWeight: '700' },
  title: { fontSize: typography.size.section, fontWeight: '700' },
  subtitle: { fontSize: typography.size.small, lineHeight: typography.lineHeight.compact },
});
