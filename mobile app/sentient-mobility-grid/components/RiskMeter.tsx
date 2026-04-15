import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useEffect } from 'react';
import { riskColor } from '../utils/riskEngine';
import { theme } from '../utils/theme';

type Props = {
  value: number;
  size?: number;
};

export function RiskMeter({ value, size = 200 }: Props) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(value / 100, { duration: 650 });
  }, [value, progress]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${Math.max(progress.value * 100, 2)}%`,
  }));

  return (
    <View style={[styles.container, { width: size }]}>
      <View style={styles.track}>
        <Animated.View style={[styles.fill, fillStyle, { backgroundColor: riskColor(value) }]} />
      </View>
      <Text style={[styles.value, { color: riskColor(value) }]}>{Math.round(value)}%</Text>
      <Text style={styles.label}>Current Risk</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center' },
  track: {
    width: '100%',
    height: 28,
    borderRadius: 14,
    backgroundColor: '#121a2c',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#2d4265',
  },
  fill: {
    height: '100%',
    width: '2%',
  },
  value: {
    marginTop: 10,
    fontSize: 36,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  label: {
    marginTop: 4,
    color: theme.textSecondary,
    fontSize: 12,
    letterSpacing: 0.6,
  },
});
