import { useEffect, useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Slider from '@react-native-community/slider';
import Animated, {
  Easing,
  FadeInDown,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useShallow } from 'zustand/react/shallow';
import { useMobilityStore } from '../store/useMobilityStore';
import { theme } from '../utils/theme';
import { useMobilityBootstrap } from '../hooks/useMobilityBootstrap';
import { MobilityMap } from '../components/MobilityMap';
import { riskColor } from '../utils/riskEngine';
import { SoftRiskBar } from '../components/SoftRiskBar';

export function HomeScreen() {
  const {
    destinationInput,
    setDestinationInput,
    mode,
    setMode,
    routes,
    selectedRouteId,
    setSelectedRoute,
    isAnalyzing,
    source,
    destination,
    zones,
    startSafeRide,
    stopSafeRide,
    rideMonitoring,
    triggerPanic,
    scanNfcZone,
    alert,
    askVoiceSafety,
    voiceAnswer,
    lastUpdatedAt,
    timelineMinute,
    setTimelineMinute,
  } = useMobilityStore(
    useShallow((state) => ({
      destinationInput: state.destinationInput,
      setDestinationInput: state.setDestinationInput,
      mode: state.mode,
      setMode: state.setMode,
      routes: state.routes,
      selectedRouteId: state.selectedRouteId,
      setSelectedRoute: state.setSelectedRoute,
      isAnalyzing: state.isAnalyzing,
      source: state.source,
      destination: state.destination,
      zones: state.zones,
      startSafeRide: state.startSafeRide,
      stopSafeRide: state.stopSafeRide,
      rideMonitoring: state.rideMonitoring,
      triggerPanic: state.triggerPanic,
      scanNfcZone: state.scanNfcZone,
      alert: state.alert,
      askVoiceSafety: state.askVoiceSafety,
      voiceAnswer: state.voiceAnswer,
      lastUpdatedAt: state.lastUpdatedAt,
      timelineMinute: state.timelineMinute,
      setTimelineMinute: state.setTimelineMinute,
    })),
  );

  useMobilityBootstrap();
  const safestRoute = routes[0];
  const panelFloat = useSharedValue(0);
  const emergencyScale = useSharedValue(1);

  useEffect(() => {
    panelFloat.value = withRepeat(
      withTiming(1, {
        duration: 3000,
        easing: Easing.inOut(Easing.cubic),
      }),
      -1,
      true,
    );
  }, [panelFloat]);

  const floatingStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: panelFloat.value * 3.5 }],
  }));

  const emergencyAnimated = useAnimatedStyle(() => ({
    transform: [{ scale: emergencyScale.value }],
  }));

  const comfortMessage = useMemo(() => {
    if (!safestRoute) return "Finding a safer way for you...";
    if (safestRoute.riskScore < 42) return "You're good to go 👍";
    if (safestRoute.riskScore < 65) return 'This route looks safer right now 💚';
    return "Let's avoid this area for now";
  }, [safestRoute]);

  const nowText = useMemo(() => {
    if (!lastUpdatedAt) return '';
    return `Keeping an eye on things 👀 · ${new Date(lastUpdatedAt).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    })}`;
  }, [lastUpdatedAt]);

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#0b0c0f', '#0b0d10', '#08090b']} style={StyleSheet.absoluteFill} />
      <MobilityMap
        source={source}
        destination={destination}
        zones={zones}
        routes={routes}
        selectedRouteId={selectedRouteId}
      />

      <View style={styles.overlay}>
        <Animated.View entering={FadeInUp.duration(360)} style={styles.topBlock}>
          <View style={styles.searchWrap}>
            <Text style={styles.searchIcon}>⌕</Text>
            <TextInput
              value={destinationInput}
              onChangeText={setDestinationInput}
              placeholder="Where do you want to go safely?"
              placeholderTextColor="#8f98aa"
              style={styles.searchInput}
            />
            <Pressable onPress={askVoiceSafety} style={({ pressed }) => [styles.inlineIcon, pressed && styles.pressed]}>
              <Text style={styles.inlineIconText}>🎙</Text>
            </Pressable>
            <Pressable onPress={scanNfcZone} style={({ pressed }) => [styles.inlineIcon, pressed && styles.pressed]}>
              <Text style={styles.inlineIconText}>📡</Text>
            </Pressable>
          </View>
          {nowText ? <Text style={styles.updated}>{nowText}</Text> : null}
        </Animated.View>

        <Animated.View entering={FadeInDown.duration(420)} style={styles.messageLayer}>
          <Text style={styles.messageTitle}>{comfortMessage}</Text>
          <Text style={styles.messageSub}>Prioritizing your safety 💚</Text>
        </Animated.View>

        <View style={styles.modeRow}>
          <ModeChip active={mode === 'safety_first'} label="Safety First" onPress={() => setMode('safety_first')} />
          <ModeChip active={mode === 'balanced'} label="Balanced" onPress={() => setMode('balanced')} />
          <ModeChip active={mode === 'fastest'} label="Fastest" onPress={() => setMode('fastest')} />
        </View>

        <View style={styles.bottomPanel}>
          {isAnalyzing ? (
            <ShimmerAnalyze />
          ) : (
            <Animated.View entering={FadeInDown.duration(480)} style={floatingStyle}>
              <View style={styles.aiCard}>
                <Text style={styles.aiTitle}>Best route for you right now 👍</Text>
                <View style={styles.routeMetaRow}>
                  <Text style={styles.routeMeta}>ETA {safestRoute?.etaMins ?? '--'} min</Text>
                  <Text style={styles.routeMeta}>{safestRoute?.distanceKm.toFixed(1) ?? '--'} km</Text>
                </View>
                <SoftRiskBar value={safestRoute?.riskScore ?? 0} />
                <Text style={styles.aiReason}>{humanRouteWhy(safestRoute?.riskScore ?? 0)}</Text>
              </View>
            </Animated.View>
          )}

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.routeChips}>
            {routes.map((route, index) => {
              const selected = route.id === selectedRouteId;
              const isRecommended = index === 0;
              return (
                <Pressable
                  key={route.id}
                  onPress={() => setSelectedRoute(route.id)}
                  style={({ pressed }) => [
                    styles.routeChip,
                    selected && styles.routeChipActive,
                    isRecommended && styles.routeChipRecommended,
                    pressed && styles.pressed,
                  ]}>
                  <View style={styles.routeChipTop}>
                    <Text style={styles.routeChipTitle}>{route.label}</Text>
                    {isRecommended ? <Text style={styles.recommended}>Recommended</Text> : null}
                  </View>
                  <Text style={styles.routeChipMeta}>
                    {route.etaMins} min · {route.distanceKm.toFixed(1)} km
                  </Text>
                  <Text style={[styles.routeChipWhy, { color: riskColor(route.riskScore) }]}>{routeHumanReason(route.riskScore, index)}</Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={styles.timelineCard}>
            <Text style={styles.timelineHint}>This area gets a bit unsafe later</Text>
            <Slider
              minimumValue={0}
              maximumValue={30}
              step={15}
              value={timelineMinute}
              minimumTrackTintColor={theme.neonGreen}
              maximumTrackTintColor="#334050"
              thumbTintColor={theme.neonBlue}
              onValueChange={(value) => setTimelineMinute(value as 0 | 15 | 30)}
            />
            <View style={styles.timelineTicks}>
              <Text style={styles.tick}>Now</Text>
              <Text style={styles.tick}>+15 min</Text>
              <Text style={styles.tick}>+30 min</Text>
            </View>
          </View>

          <View style={styles.bottomActions}>
            <Pressable
              style={({ pressed }) => [styles.actionButton, pressed && styles.pressed]}
              onPress={rideMonitoring ? stopSafeRide : startSafeRide}>
              <Text style={styles.actionText}>{rideMonitoring ? 'Stop watching route' : 'Start safe ride'}</Text>
            </Pressable>
          </View>

          {alert ? (
            <View style={styles.alert}>
              <Text style={styles.alertText}>⚠️ This area might not be safe right now</Text>
            </View>
          ) : null}

          {voiceAnswer ? <Text style={styles.voiceAnswer}>{voiceAnswer}</Text> : null}
        </View>

        <Animated.View style={[styles.emergencyWrap, emergencyAnimated]}>
          <Pressable
            style={({ pressed }) => [styles.emergencyButton, pressed && styles.pressed]}
            onPress={() => {
              emergencyScale.value = withSpring(0.94, { damping: 10, stiffness: 220 }, () => {
                emergencyScale.value = withSpring(1);
              });
              triggerPanic();
            }}>
            <Text style={styles.emergencyText}>Emergency</Text>
          </Pressable>
        </Animated.View>
      </View>
    </View>
  );
}

function humanRouteWhy(risk: number) {
  if (risk < 40) return 'Looks safe and well-lit 💚';
  if (risk < 65) return 'Bit crowded here, but still okay';
  return 'This path feels less safe right now. I suggest an alternate route.';
}

function routeHumanReason(risk: number, idx: number) {
  if (idx === 0) return 'Better lighting and less crowded';
  if (risk < 60) return 'More active area with steady traffic';
  return 'Quieter streets, so extra caution needed';
}

function ShimmerAnalyze() {
  const translate = useSharedValue(-230);
  useEffect(() => {
    translate.value = withRepeat(
      withTiming(220, { duration: 1400, easing: Easing.inOut(Easing.linear) }),
      -1,
      false,
    );
  }, [translate]);

  const shimmer = useAnimatedStyle(() => ({
    transform: [{ translateX: translate.value }],
  }));

  return (
    <View style={styles.loadingCard}>
      <Text style={styles.loadingTitle}>Checking safest route...</Text>
      <View style={styles.shimmerTrack}>
        <Animated.View style={[styles.shimmerBar, shimmer]} />
      </View>
    </View>
  );
}

function ModeChip({ label, onPress, active }: { label: string; onPress: () => void; active: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.modeChip, active && styles.modeChipActive, pressed && styles.pressed]}>
      <Text style={[styles.modeChipText, active && styles.modeChipTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background },
  overlay: {
    flex: 1,
    paddingHorizontal: 14,
    paddingTop: 52,
    paddingBottom: 18,
    backgroundColor: theme.mapOverlay,
  },
  topBlock: { gap: 8 },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 24,
    backgroundColor: '#11151bb5',
    borderWidth: 1,
    borderColor: '#4f596880',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  searchIcon: { color: '#8f98aa', fontSize: 14 },
  searchInput: {
    flex: 1,
    color: '#f2f7ff',
    fontSize: 14,
    marginLeft: 8,
    marginRight: 8,
  },
  inlineIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1a1f2a',
    marginLeft: 6,
  },
  inlineIconText: { fontSize: 14 },
  updated: { color: '#a7b1c2', fontSize: 11 },
  messageLayer: {
    marginTop: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#5e68794d',
    backgroundColor: '#11171fa8',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  messageTitle: { color: '#eef4ff', fontWeight: '800', fontSize: 16 },
  messageSub: { color: '#8ea29c', marginTop: 4, fontSize: 12 },
  modeRow: { flexDirection: 'row', gap: 8, marginTop: 10, flexWrap: 'wrap' },
  modeChip: {
    borderWidth: 1,
    borderColor: '#5c6575',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#121821b8',
  },
  modeChipActive: { borderColor: '#67CFA388', backgroundColor: '#16251f' },
  modeChipText: { color: '#b9c2cf', fontWeight: '700', fontSize: 11 },
  modeChipTextActive: { color: theme.neonGreen },
  bottomPanel: {
    marginTop: 'auto',
    borderRadius: 24,
    padding: 12,
    backgroundColor: '#0e1219dd',
    borderWidth: 1,
    borderColor: '#5a637380',
  },
  aiCard: {
    borderRadius: 20,
    backgroundColor: '#111822',
    borderWidth: 1,
    borderColor: '#5861727a',
    padding: 12,
  },
  aiTitle: { color: '#f5f7ff', fontWeight: '800', fontSize: 16 },
  routeMetaRow: { flexDirection: 'row', gap: 12, marginTop: 8, marginBottom: 4 },
  routeMeta: { color: '#adb7c9', fontWeight: '700', fontSize: 12 },
  aiReason: { color: '#c8d0de', marginTop: 8, fontSize: 12, lineHeight: 18 },
  routeChips: { gap: 8, paddingVertical: 10 },
  routeChip: {
    minWidth: 190,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#586074',
    paddingVertical: 10,
    paddingHorizontal: 10,
    backgroundColor: '#131923',
  },
  routeChipActive: { transform: [{ scale: 1.02 }] },
  routeChipRecommended: {
    borderColor: '#67CFA3aa',
    shadowColor: '#67CFA3',
    shadowOpacity: 0.28,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  routeChipTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  routeChipTitle: { color: '#ebf1ff', fontWeight: '800', fontSize: 13 },
  recommended: { color: '#80cfae', fontSize: 10, fontWeight: '700' },
  routeChipMeta: { color: '#a7b0c2', marginTop: 4, fontSize: 11 },
  routeChipWhy: { marginTop: 6, fontWeight: '700', fontSize: 11 },
  timelineCard: {
    marginTop: 6,
    borderRadius: 14,
    backgroundColor: '#111822',
    borderWidth: 1,
    borderColor: '#505a6c',
    padding: 10,
  },
  timelineHint: { color: '#cfd6e4', fontWeight: '700', marginBottom: 5, fontSize: 12 },
  timelineTicks: { flexDirection: 'row', justifyContent: 'space-between' },
  tick: { color: '#a1abbe', fontSize: 11 },
  bottomActions: { marginTop: 12, flexDirection: 'row', alignItems: 'center' },
  actionButton: {
    flex: 1,
    borderRadius: 12,
    backgroundColor: '#294861',
    borderWidth: 1,
    borderColor: '#7ca1b3',
    paddingVertical: 12,
    alignItems: 'center',
  },
  actionText: { color: '#eff8ff', fontWeight: '800', letterSpacing: 0.2 },
  emergencyWrap: {
    position: 'absolute',
    right: 16,
    bottom: 100,
  },
  emergencyButton: {
    borderRadius: 999,
    backgroundColor: '#582c30',
    borderColor: '#d78b93',
    borderWidth: 1,
    paddingVertical: 11,
    paddingHorizontal: 16,
    shadowColor: '#d1737d',
    shadowOpacity: 0.28,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
  },
  emergencyText: { color: '#ffe8ea', fontWeight: '800', fontSize: 12 },
  alert: {
    marginTop: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#d18a8f',
    backgroundColor: '#3a2427',
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  alertText: { color: '#ffe4e6', fontWeight: '700', fontSize: 12 },
  voiceAnswer: { marginTop: 8, color: '#b9c3d4', fontSize: 12, lineHeight: 18 },
  loadingCard: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#5b6270',
    backgroundColor: '#111722',
    padding: 12,
  },
  loadingTitle: { color: '#e5ecff', fontWeight: '700', marginBottom: 10 },
  shimmerTrack: {
    height: 8,
    borderRadius: 6,
    backgroundColor: '#252e3c',
    overflow: 'hidden',
  },
  shimmerBar: {
    width: 120,
    height: '100%',
    backgroundColor: '#9ab1c8',
    opacity: 0.45,
  },
  pressed: { transform: [{ scale: 0.97 }] },
});
