import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import MapView, { Marker, Polyline, UrlTile } from 'react-native-maps';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { Coordinate, RouteOption, Zone } from '../types';
import { HeatmapOverlay } from './HeatmapOverlay';

type Props = {
  source: Coordinate;
  destination: Coordinate;
  zones: Zone[];
  routes: RouteOption[];
  selectedRouteId: string | null;
};

export function MobilityMap({ source, destination, zones, routes, selectedRouteId }: Props) {
  const safestRoute = routes[0];
  const riskiestRoute = routes[routes.length - 1];

  return (
    <MapView
      style={styles.map}
      initialRegion={{
        latitude: source.latitude,
        longitude: source.longitude,
        latitudeDelta: 0.075,
        longitudeDelta: 0.075,
      }}>
      <UrlTile urlTemplate="https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png" maximumZ={19} />

      <Marker coordinate={source} title="Source">
        <UserPulseMarker />
      </Marker>
      <Marker coordinate={destination} title="Destination" pinColor="#60a5fa" />
      <HeatmapOverlay zones={zones} />
      {routes.map((route) => {
        const color =
          route.id === safestRoute?.id ? '#67CFA3' : route.id === riskiestRoute?.id ? '#E86A6A' : '#9ca9bd99';
        return (
          <Polyline
            key={route.id}
            coordinates={route.coordinates}
            strokeColor={color}
            strokeWidth={route.id === selectedRouteId ? 6 : 3}
            lineCap="round"
          />
        );
      })}
    </MapView>
  );
}

function UserPulseMarker() {
  const scale = useSharedValue(0.8);
  const opacity = useSharedValue(0.8);

  useEffect(() => {
    scale.value = withRepeat(withTiming(1.7, { duration: 2600 }), -1);
    opacity.value = withRepeat(withTiming(0.16, { duration: 2600 }), -1);
  }, [scale, opacity]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <View style={styles.markerWrap}>
      <Animated.View style={[styles.markerPulse, pulseStyle]} />
      <View style={styles.markerCore} />
    </View>
  );
}

const styles = StyleSheet.create({
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  markerWrap: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markerPulse: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderRadius: 20,
    borderColor: '#6FA9FF',
    borderWidth: 1.8,
  },
  markerCore: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#6FA9FF',
    borderWidth: 2,
    borderColor: '#101822',
  },
});
