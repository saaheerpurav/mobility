import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';
import { useMobilityStore } from '../store/useMobilityStore';
import { theme } from '../utils/theme';
import { riskColor } from '../utils/riskEngine';

export function RouteViewScreen() {
  const { routes, selectedRouteId, setSelectedRoute } = useMobilityStore(
    useShallow((state) => ({
      routes: state.routes,
      selectedRouteId: state.selectedRouteId,
      setSelectedRoute: state.setSelectedRoute,
    })),
  );

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Route View</Text>
      <Text style={styles.subtitle}>Pick the route that feels safest and most comfortable right now.</Text>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.list}>
        {routes.map((route) => {
          const selected = route.id === selectedRouteId;
          return (
            <Pressable
              key={route.id}
              onPress={() => setSelectedRoute(route.id)}
              style={({ pressed }) => [styles.card, selected && styles.cardSelected, pressed && styles.pressed]}>
              <View style={styles.row}>
                <Text style={styles.cardTitle}>{route.label}</Text>
                <Text style={[styles.risk, { color: riskColor(route.riskScore) }]}>
                  {Math.round(route.riskScore)}%
                </Text>
              </View>
              <Text style={styles.meta}>
                ETA {route.etaMins} min · {route.distanceKm.toFixed(1)} km · Pred {Math.round(route.predictedRiskScore)}%
              </Text>
              <Text style={styles.reason}>{humanReason(route.riskScore)}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#090b11',
    paddingTop: 56,
    paddingHorizontal: 16,
    paddingBottom: 104,
  },
  title: { color: '#f0f5ff', fontWeight: '900', fontSize: 28 },
  subtitle: { marginTop: 6, color: '#95a1b9' },
  list: { paddingTop: 16, paddingBottom: 20, gap: 12 },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#495476',
    backgroundColor: '#121726',
    padding: 14,
  },
  cardSelected: { borderColor: theme.neonGreen, backgroundColor: '#0f2a22' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardTitle: { color: '#f2f7ff', fontWeight: '800', fontSize: 17 },
  risk: { fontWeight: '900', fontSize: 16 },
  meta: { marginTop: 6, color: '#a9b6d2', fontSize: 12 },
  reason: { marginTop: 8, color: '#c5d0e5', fontSize: 12, lineHeight: 18 },
  pressed: { transform: [{ scale: 0.98 }] },
});

function humanReason(risk: number) {
  if (risk < 42) return 'Better lighting, less crowding, and steady movement around you.';
  if (risk < 65) return 'Bit crowded here, but still okay if you stay on active streets.';
  return 'This route feels quieter and less safe right now. Consider the recommended option.';
}
