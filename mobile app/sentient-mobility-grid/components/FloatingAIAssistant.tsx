import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { theme } from '../utils/theme';

type Props = {
  onAsk: () => void;
  answer: string;
};

export function FloatingAIAssistant({ onAsk, answer }: Props) {
  return (
    <View style={styles.wrap}>
      <LinearGradient colors={['#1e2a45cc', '#151b2ecc']} style={styles.card}>
        <Text style={styles.title}>AI Copilot</Text>
        <Text style={styles.subtitle}>Ask: "Is this route safe?"</Text>
        <Pressable onPress={onAsk} style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
          <Text style={styles.buttonText}>🎙 Ask Voice AI</Text>
        </Pressable>
        {answer ? <Text style={styles.answer}>{answer}</Text> : null}
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    right: 14,
    left: 14,
    bottom: 14,
    zIndex: 8,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#5c9bff55',
    padding: 12,
  },
  title: { color: theme.neonBlue, fontWeight: '700' },
  subtitle: { color: theme.textSecondary, marginTop: 3, fontSize: 12 },
  button: {
    marginTop: 8,
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#193052',
  },
  pressed: { transform: [{ scale: 0.97 }] },
  buttonText: { color: theme.textPrimary, fontWeight: '700', fontSize: 12 },
  answer: { color: '#d8e6ff', marginTop: 8, fontSize: 12 },
});
