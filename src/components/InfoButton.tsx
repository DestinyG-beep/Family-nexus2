import { useState } from 'react';
import { Feather } from '@expo/vector-icons';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '../theme/useAppTheme';

type InfoButtonProps = {
  title: string;
  message: string;
};

export default function InfoButton({ title, message }: InfoButtonProps) {
  const { colors } = useAppTheme();
  const [visible, setVisible] = useState(false);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`More information about ${title}`}
        onPress={() => setVisible(true)}
        style={styles.trigger}
        hitSlop={8}
      >
        <Feather name="info" size={17} color={colors.primary} />
      </Pressable>
      <Modal visible={visible} transparent animationType="fade" onRequestClose={() => setVisible(false)}>
        <View style={styles.backdrop}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close information dialog"
            onPress={() => setVisible(false)}
            style={StyleSheet.absoluteFill}
          />
          <View style={[styles.dialog, { backgroundColor: colors.surface }]}>
            <Text style={[styles.title, { color: colors.heading }]}>{title}</Text>
            <Text style={[styles.message, { color: colors.body }]}>{message}</Text>
            <Pressable accessibilityRole="button" onPress={() => setVisible(false)} style={styles.closeButton}>
              <Text style={[styles.closeText, { color: colors.primary }]}>Got it</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: 'rgba(12, 31, 29, 0.42)',
  },
  dialog: {
    width: '100%',
    maxWidth: 360,
    padding: 22,
    borderRadius: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
  },
  message: {
    fontSize: 15,
    lineHeight: 22,
  },
  closeButton: {
    alignSelf: 'flex-end',
    marginTop: 20,
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  closeText: {
    fontWeight: '700',
  },
});
