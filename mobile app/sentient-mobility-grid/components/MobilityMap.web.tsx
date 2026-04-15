import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { Coordinate, RouteOption, Zone } from '../types';
import { baseRiskFromMetrics } from '../utils/riskEngine';
import { theme } from '../utils/theme';

type Props = {
  source: Coordinate;
  destination: Coordinate;
  zones: Zone[];
  routes: RouteOption[];
  selectedRouteId: string | null;
};

export function MobilityMap({ source, destination, zones, routes, selectedRouteId }: Props) {
  return (
    <View style={styles.mapFallback}>
      <View style={styles.gridLayer} />
      <View style={styles.routeLayer}>
        {routes.map((route, index) => (
          <View
            key={route.id}
            style={[
              styles.routeLine,
              { top: 70 + index * 55, opacity: route.id === selectedRouteId ? 1 : 0.45 },
              route.riskScore > 70
                ? { borderColor: theme.neonRed }
                : route.id === selectedRouteId
                ? { borderColor: theme.neonGreen }
                : { borderColor: '#76a3de' },
            ]}
          />
        ))}
      </View>

      <View style={styles.zoneLayer}>
        {zones.slice(0, 3).map((zone, index) => (
          <RiskBlob key={zone.id} risk={baseRiskFromMetrics(zone.metrics)} x={38 + index * 28} y={24 + index * 15} />
        ))}
      </View>

      <View style={styles.infoPill}>
        <Text style={styles.pillText}>OpenStreetMap mode (web visual fallback)</Text>
      </View>
      <View style={styles.coordPill}>
        <Text style={styles.coordText}>
          {source.latitude.toFixed(3)}, {source.longitude.toFixed(3)} → {destination.latitude.toFixed(3)},{' '}
          {destination.longitude.toFixed(3)}
        </Text>
      </View>
    </View>
  );
}

function RiskBlob({ risk, x, y }: { risk: number; x: number; y: number }) {
  const scale = useSharedValue(0.9);
  const opacity = useSharedValue(0.7);

  useEffect(() => {
    scale.value = withRepeat(withTiming(1.25, { duration: 1800 }), -1, true);
    opacity.value = withRepeat(withTiming(0.28, { duration: 1800 }), -1, true);
  }, [opacity, scale]);

  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  const color = risk > 70 ? '#FF3B3B' : risk > 45 ? '#FFC857' : '#00FFB2';
  return <Animated.View style={[styles.blob, style, { left: `${x}%`, top: `${y}%`, backgroundColor: color }]} />;
}

const styles = StyleSheet.create({
  mapFallback: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#08090e',
    overflow: 'hidden',
  },
  gridLayer: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.18,
    backgroundColor: '#090f1f',
    borderColor: '#2f4f7e',
    borderWidth: 1,
  },
  routeLayer: {
    ...StyleSheet.absoluteFillObject,
    paddingHorizontal: 26,
  },
  routeLine: {
    position: 'absolute',
    left: 26,
    right: 26,
    borderWidth: 2,
    borderRadius: 999,
    height: 0,
    shadowColor: '#00FFB2',
    shadowOpacity: 0.45,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
  },
  zoneLayer: {
    ...StyleSheet.absoluteFillObject,
  },
  blob: {
    position: 'absolute',
    width: 70,
    height: 70,
    borderRadius: 35,
    opacity: 0.35,
    shadowColor: '#ffffff',
    shadowOpacity: 0.2,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 4 },
  },
  infoPill: {
    position: 'absolute',
    top: 16,
    left: 14,
    backgroundColor: '#0f1322dd',
    borderWidth: 1,
    borderColor: '#4263a0',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  pillText: { color: '#b8c8ea', fontSize: 11, fontWeight: '700' },
  coordPill: {
    position: 'absolute',
    bottom: 18,
    left: 14,
    right: 14,
    backgroundColor: '#0a101ed6',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#3f557e',
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  coordText: { color: '#9db0d3', fontSize: 11 },
});
