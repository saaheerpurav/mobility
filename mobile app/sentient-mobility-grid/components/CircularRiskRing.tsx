import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { riskColor } from '../utils/riskEngine';
import { theme } from '../utils/theme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

type Props = {
  value: number;
  size?: number;
  label?: string;
};

export function CircularRiskRing({ value, size = 220, label = 'Current Risk' }: Props) {
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = useSharedValue(0);
  const pulse = useSharedValue(0.95);

  useEffect(() => {
    progress.value = withTiming(value / 100, {
      duration: 900,
      easing: Easing.out(Easing.cubic),
    });
  }, [value, progress]);

  useEffect(() => {
    pulse.value = withRepeat(withTiming(1.03, { duration: 1800 }), -1, true);
  }, [pulse]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - progress.value),
  }));

  const pulseStyle = useAnimatedProps(() => ({
    opacity: 0.55 + (pulse.value - 0.95) * 2,
  }));

  return (
    <View style={styles.container}>
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="#223049"
          strokeWidth={strokeWidth}
          fill="transparent"
        />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={riskColor(value)}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          fill="transparent"
          strokeDasharray={`${circumference} ${circumference}`}
          animatedProps={animatedProps}
          rotation="-90"
          origin={`${size / 2}, ${size / 2}`}
        />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={radius - 8}
          stroke={riskColor(value)}
          strokeWidth={2}
          fill="transparent"
          animatedProps={pulseStyle}
        />
      </Svg>
      <View style={styles.center}>
        <Text style={[styles.value, { color: riskColor(value) }]}>{Math.round(value)}%</Text>
        <Text style={styles.label}>{label}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    position: 'absolute',
    alignItems: 'center',
  },
  value: {
    fontSize: 42,
    fontWeight: '900',
    letterSpacing: 1,
  },
  label: {
    marginTop: 6,
    color: theme.textSecondary,
    fontSize: 12,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
});
