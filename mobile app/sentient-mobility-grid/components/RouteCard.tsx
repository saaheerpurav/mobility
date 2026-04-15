import { Pressable, StyleSheet, Text, View } from 'react-native';
import { RouteOption } from '../types';
import { GlassCard } from './GlassCard';
import { riskColor } from '../utils/riskEngine';
import { theme } from '../utils/theme';

type Props = {
  route: RouteOption;
  selected: boolean;
  onPress: () => void;
};

export function RouteCard({ route, selected, onPress }: Props) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.pressable, pressed && styles.pressed]}>
      <GlassCard>
        <View style={styles.topRow}>
          <Text style={styles.title}>{route.label}</Text>
          <Text style={[styles.riskBadge, { color: riskColor(route.riskScore) }]}>
            {route.riskScore.toFixed(0)}%
          </Text>
        </View>

        <View style={styles.metaRow}>
          <Text style={styles.meta}>ETA {route.etaMins} min</Text>
          <Text style={styles.meta}>{route.distanceKm.toFixed(1)} km</Text>
          <Text style={styles.meta}>Pred {route.predictedRiskScore.toFixed(0)}%</Text>
        </View>

        <Text style={styles.explanation}>{route.explanation}</Text>
        {selected ? <Text style={styles.selectedTag}>ACTIVE ROUTE</Text> : null}
      </GlassCard>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressable: { marginBottom: 10 },
  pressed: { transform: [{ scale: 0.98 }] },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { color: theme.textPrimary, fontWeight: '700', fontSize: 15 },
  riskBadge: { fontWeight: '800', fontSize: 16 },
  metaRow: { flexDirection: 'row', marginTop: 8, gap: 12 },
  meta: { color: theme.textSecondary, fontSize: 12 },
  explanation: { color: '#cad6f7', marginTop: 8, fontSize: 12 },
  selectedTag: {
    marginTop: 10,
    color: theme.neonGreen,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
});
