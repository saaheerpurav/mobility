import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';
import { useMobilityStore } from '../store/useMobilityStore';
import { PersonalizationMode } from '../types';

export function SettingsScreen() {
  const { mode, setMode, rideMonitoring, startSafeRide, stopSafeRide } = useMobilityStore(
    useShallow((state) => ({
      mode: state.mode,
      setMode: state.setMode,
      rideMonitoring: state.rideMonitoring,
      startSafeRide: state.startSafeRide,
      stopSafeRide: state.stopSafeRide,
    })),
  );

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Settings</Text>
      <Text style={styles.subtitle}>Minimal controls for a calm, safety-first experience.</Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Safety Priority</Text>
        <Text style={styles.desc}>Choose how much we should prioritize safety during route suggestions.</Text>
        <View style={styles.row}>
          <ModeButton label="Safety First" modeValue="safety_first" mode={mode} setMode={setMode} />
          <ModeButton label="Balanced" modeValue="balanced" mode={mode} setMode={setMode} />
          <ModeButton label="Fastest" modeValue="fastest" mode={mode} setMode={setMode} />
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Ride Monitoring</Text>
        <Text style={styles.desc}>
          We keep monitoring your route and gently alert you if an area becomes risky.
        </Text>
        <Pressable
          onPress={rideMonitoring ? stopSafeRide : startSafeRide}
          style={({ pressed }) => [styles.cta, pressed && styles.pressed]}>
          <Text style={styles.ctaText}>{rideMonitoring ? 'Stop Monitoring' : 'Start Monitoring'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

function ModeButton({
  label,
  modeValue,
  mode,
  setMode,
}: {
  label: string;
  modeValue: PersonalizationMode;
  mode: PersonalizationMode;
  setMode: (value: PersonalizationMode) => void;
}) {
  const active = mode === modeValue;
  return (
    <Pressable onPress={() => setMode(modeValue)} style={({ pressed }) => [styles.modeBtn, active && styles.modeBtnActive, pressed && styles.pressed]}>
      <Text style={[styles.modeText, active && styles.modeTextActive]}>{label}</Text>
    </Pressable>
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
  card: {
    marginTop: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#495476',
    backgroundColor: '#121726',
    padding: 14,
  },
  cardTitle: { color: '#f2f7ff', fontWeight: '800', fontSize: 16 },
  row: { marginTop: 10, gap: 8 },
  modeBtn: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#4a5a80',
    backgroundColor: '#151d30',
    paddingVertical: 9,
    paddingHorizontal: 10,
  },
  modeBtnActive: { borderColor: '#00FFB2', backgroundColor: '#0f2a22' },
  modeText: { color: '#c2cce0', fontWeight: '700', fontSize: 12 },
  modeTextActive: { color: '#00FFB2' },
  desc: { marginTop: 8, color: '#b6c1d8', lineHeight: 18, fontSize: 12 },
  cta: {
    marginTop: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#6fa1ff',
    backgroundColor: '#1a4aac',
    alignItems: 'center',
    paddingVertical: 11,
  },
  ctaText: { color: '#f8fbff', fontWeight: '800' },
  pressed: { transform: [{ scale: 0.98 }] },
});
