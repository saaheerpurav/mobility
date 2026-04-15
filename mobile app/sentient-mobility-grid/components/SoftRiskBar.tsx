import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

type Props = {
  value: number;
};

export function SoftRiskBar({ value }: Props) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(Math.min(Math.max(value, 0), 100), { duration: 700 });
  }, [value, progress]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${Math.max(progress.value, 3)}%`,
  }));

  return (
    <View>
      <View style={styles.track}>
        <Animated.View style={[styles.fill, fillStyle]}>
          <LinearGradient colors={['#67CFA3', '#E6B35C', '#E86A6A']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={styles.gradient} />
        </Animated.View>
      </View>
      <Text style={styles.caption}>Risk level: {Math.round(value)}%</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 10,
    borderRadius: 999,
    overflow: 'hidden',
    backgroundColor: '#263145',
  },
  fill: {
    height: '100%',
    minWidth: 4,
  },
  gradient: {
    flex: 1,
  },
  caption: {
    marginTop: 6,
    color: '#9fa9bb',
    fontSize: 11,
    fontWeight: '600',
  },
});
