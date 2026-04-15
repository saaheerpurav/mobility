import { Pressable, StyleSheet, Text, View } from 'react-native';
import { theme } from '../utils/theme';

export type AppTab = 'home' | 'route' | 'settings';

type Props = {
  activeTab: AppTab;
  onChange: (tab: AppTab) => void;
};

export function BottomNavigation({ activeTab, onChange }: Props) {
  return (
    <View style={styles.wrap}>
      <TabItem icon="◉" label="Home" active={activeTab === 'home'} onPress={() => onChange('home')} />
      <TabItem icon="◌" label="Route" active={activeTab === 'route'} onPress={() => onChange('route')} />
      <TabItem icon="◎" label="Settings" active={activeTab === 'settings'} onPress={() => onChange('settings')} />
    </View>
  );
}

function TabItem({
  icon,
  label,
  active,
  onPress,
}: {
  icon: string;
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.item, active && styles.itemActive, pressed && styles.pressed]}>
      <Text style={styles.icon}>{icon}</Text>
      <Text style={[styles.label, active && styles.labelActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 16,
    flexDirection: 'row',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#51618a',
    backgroundColor: '#0b0f18f0',
    padding: 8,
    gap: 8,
    zIndex: 40,
  },
  item: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#141a27',
  },
  itemActive: {
    backgroundColor: '#0f2a22',
    borderWidth: 1,
    borderColor: '#00FFB288',
  },
  icon: { fontSize: 16 },
  label: { marginTop: 4, fontSize: 11, color: theme.textSecondary, fontWeight: '700' },
  labelActive: { color: theme.neonGreen },
  pressed: { transform: [{ scale: 0.97 }] },
});
