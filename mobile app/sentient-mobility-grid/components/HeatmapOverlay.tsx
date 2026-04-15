import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Circle, Marker } from 'react-native-maps';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { Zone } from '../types';
import { baseRiskFromMetrics, riskColor } from '../utils/riskEngine';

type Props = {
  zones: Zone[];
};

export function HeatmapOverlay({ zones }: Props) {
  return (
    <>
      {zones.map((zone) => {
        const risk = baseRiskFromMetrics(zone.metrics);
        const color = riskColor(risk);
        const alpha = risk > 70 ? '4a' : risk > 45 ? '36' : '2f';

        return (
          <Circle
            key={zone.id}
            center={zone.center}
            radius={zone.radius}
            strokeWidth={1.2}
            strokeColor={color}
            fillColor={`${color}${alpha}`}
          />
        );
      })}
      {zones.map((zone) => {
        const risk = baseRiskFromMetrics(zone.metrics);
        return (
          <Marker key={`${zone.id}-pulse`} coordinate={zone.center} anchor={{ x: 0.5, y: 0.5 }}>
            <MarkerPulse risk={risk} />
          </Marker>
        );
      })}
    </>
  );
}

function MarkerPulse({ risk }: { risk: number }) {
  const scale = useSharedValue(0.8);
  const opacity = useSharedValue(0.45);
  const color = risk >= 70 ? '#E86A6A' : risk >= 45 ? '#E6B35C' : '#67CFA3';
  const duration = risk >= 70 ? 1900 : risk >= 45 ? 2600 : 3200;
  const ringSize = risk >= 70 ? 22 : risk >= 45 ? 18 : 14;

  useEffect(() => {
    scale.value = withRepeat(withTiming(1.7, { duration }), -1, true);
    opacity.value = withRepeat(withTiming(0.16, { duration }), -1, true);
  }, [duration, scale, opacity]);

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <View style={styles.pulseWrap}>
      <Animated.View style={[styles.ring, ringStyle, { borderColor: color, width: ringSize, height: ringSize, borderRadius: ringSize / 2 }]} />
      <View style={[styles.core, { backgroundColor: color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  pulseWrap: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
    borderWidth: 1.5,
  },
  core: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#E86A6A',
  },
});
