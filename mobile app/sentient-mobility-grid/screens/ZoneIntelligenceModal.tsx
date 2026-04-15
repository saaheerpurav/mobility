import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import Slider from '@react-native-community/slider';
import { LinearGradient } from 'expo-linear-gradient';
import { useShallow } from 'zustand/react/shallow';
import { useMobilityStore } from '../store/useMobilityStore';
import { CircularRiskRing } from '../components/CircularRiskRing';
import { riskColor } from '../utils/riskEngine';
import { theme } from '../utils/theme';

export function ZoneIntelligenceModal() {
  const {
    zoneModalOpen,
    selectedZone,
    selectedZoneRisk,
    timelineMinute,
    setTimelineMinute,
    closeZoneModal,
    setSelectedRoute,
    routes,
  } = useMobilityStore(
    useShallow((state) => ({
      zoneModalOpen: state.zoneModalOpen,
      selectedZone: state.selectedZone,
      selectedZoneRisk: state.selectedZoneRisk,
      timelineMinute: state.timelineMinute,
      setTimelineMinute: state.setTimelineMinute,
      closeZoneModal: state.closeZoneModal,
      setSelectedRoute: state.setSelectedRoute,
      routes: state.routes,
    })),
  );

  if (!selectedZone || !selectedZoneRisk) return null;

  const timelineRisk =
    timelineMinute === 0
      ? selectedZoneRisk.current
      : timelineMinute === 15
      ? selectedZoneRisk.predicted15
      : selectedZoneRisk.predicted30;

  const dynamicBackground: [string, string, string] =
    timelineRisk > 70
      ? ['#2a1a1d', '#141013', '#0b0b0d']
      : timelineRisk > 45
      ? ['#2c2518', '#19150f', '#0b0b0d']
      : ['#15231d', '#0f1613', '#0b0b0d'];

  const reasons = [
    selectedZone.metrics.lighting < 0.5 ? 'Low lighting in adjacent lanes' : 'Street lighting is stable',
    selectedZone.metrics.traffic > 0.6 ? 'Congestion is increasing near intersections' : 'Traffic flow is relatively stable',
    selectedZone.metrics.crime > 0.55 ? 'Recent incidents increase local caution level' : 'Crime indicators are currently moderate',
  ];

  return (
    <Modal visible={zoneModalOpen} animationType="slide" transparent onRequestClose={closeZoneModal}>
      <View style={styles.backdrop}>
        <Animated.View entering={FadeInDown.duration(420)} style={styles.modal}>
          <LinearGradient colors={dynamicBackground} style={styles.gradientBackdrop}>
            <Text style={styles.zoneName}>{selectedZone.name}</Text>
            <Text style={styles.caption}>Zone Intelligence</Text>

            <Animated.View entering={FadeInUp.duration(500)} style={styles.meterWrap}>
              <CircularRiskRing value={timelineRisk} />
            </Animated.View>

            <Text style={styles.prediction}>This area is okay right now, but gets quiet at night</Text>
            <Text style={[styles.predictedValue, { color: riskColor(selectedZoneRisk.predicted30) }]}>
              In 30 minutes: {Math.round(selectedZoneRisk.predicted30)}% risk
            </Text>

            <View style={styles.reasonsCard}>
              <Text style={styles.reasonTitle}>Quick insight:</Text>
              {reasons.map((reason) => (
                <Text key={reason} style={styles.reasonBullet}>
                  • {reason}
                </Text>
              ))}
              <Text style={styles.explanation}>{selectedZoneRisk.explanation}</Text>
            </View>

            <View style={styles.timelineBlock}>
              <Text style={styles.timelineLabel}>Risk Timeline</Text>
              <Slider
                minimumValue={0}
                maximumValue={30}
                step={15}
                value={timelineMinute}
                minimumTrackTintColor={theme.neonBlue}
                maximumTrackTintColor="#2a3551"
                thumbTintColor={theme.neonBlue}
                onValueChange={(value) => setTimelineMinute(value as 0 | 15 | 30)}
              />
              <View style={styles.timelineSteps}>
                <Text style={styles.step}>Now</Text>
                <Text style={styles.step}>15m</Text>
                <Text style={styles.step}>30m</Text>
              </View>
            </View>

            <Pressable
              onPress={() => {
                const safest = routes[0];
                if (safest) setSelectedRoute(safest.id);
                closeZoneModal();
              }}
              style={({ pressed }) => [styles.cta, pressed && styles.pressed]}>
              <Text style={styles.ctaText}>Take safer route</Text>
            </Pressable>

            <Pressable onPress={closeZoneModal} style={styles.dismiss}>
              <Text style={styles.dismissText}>Close</Text>
            </Pressable>
          </LinearGradient>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: '#040406d4',
    justifyContent: 'flex-end',
  },
  modal: {
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    borderWidth: 1,
    borderColor: '#5f667244',
    minHeight: '72%',
    overflow: 'hidden',
  },
  gradientBackdrop: {
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 34,
  },
  zoneName: {
    color: theme.textPrimary,
    fontSize: 28,
    fontWeight: '900',
  },
  caption: {
    color: '#9eb0c6',
    letterSpacing: 0.9,
    marginTop: 2,
    textTransform: 'uppercase',
    fontSize: 12,
  },
  meterWrap: { alignItems: 'center', marginTop: 24 },
  prediction: {
    marginTop: 16,
    color: '#e4e8f4',
    fontWeight: '700',
    textAlign: 'center',
    fontSize: 16,
  },
  predictedValue: { marginTop: 6, textAlign: 'center', fontWeight: '800', fontSize: 15 },
  reasonsCard: {
    marginTop: 14,
    borderWidth: 1,
    borderColor: '#5b606d66',
    backgroundColor: '#14171ca8',
    borderRadius: 18,
    padding: 12,
  },
  reasonTitle: { color: theme.textPrimary, fontWeight: '700', marginBottom: 6 },
  reasonBullet: { color: '#d2d9ea', marginBottom: 4, fontSize: 12 },
  explanation: {
    marginTop: 8,
    color: '#96a3be',
    fontSize: 12,
    lineHeight: 18,
  },
  timelineBlock: { marginTop: 24 },
  timelineLabel: { color: theme.textSecondary, marginBottom: 4 },
  timelineSteps: { flexDirection: 'row', justifyContent: 'space-between' },
  step: { color: theme.textSecondary, fontSize: 12 },
  cta: {
    marginTop: 24,
    paddingVertical: 15,
    borderRadius: 999,
    backgroundColor: '#355270',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#7da2c9',
    shadowColor: '#8faec8',
    shadowOpacity: 0.22,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 8 },
  },
  ctaText: {
    color: '#f0f8ff',
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  dismiss: { marginTop: 14, alignItems: 'center' },
  dismissText: { color: theme.textSecondary },
  pressed: { transform: [{ scale: 0.98 }] },
});
