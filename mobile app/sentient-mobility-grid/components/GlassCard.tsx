import { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { theme } from '../utils/theme';

export function GlassCard({ children }: PropsWithChildren) {
  return (
    <View style={styles.wrapper}>
      <BlurView intensity={35} tint="dark" style={styles.blur}>
        {children}
      </BlurView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: theme.stroke,
    backgroundColor: theme.card,
    shadowColor: '#0ea5ff',
    shadowOpacity: 0.2,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  blur: {
    padding: 14,
  },
});
