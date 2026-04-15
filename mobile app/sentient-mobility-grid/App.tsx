import 'react-native-reanimated';
import 'react-native-gesture-handler';
import { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { HomeScreen } from './screens/HomeScreen';
import { RouteViewScreen } from './screens/RouteViewScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { ZoneIntelligenceModal } from './screens/ZoneIntelligenceModal';
import { AppTab, BottomNavigation } from './components/BottomNavigation';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('home');

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style="light" />
      {activeTab === 'home' ? <HomeScreen /> : null}
      {activeTab === 'route' ? <RouteViewScreen /> : null}
      {activeTab === 'settings' ? <SettingsScreen /> : null}
      <BottomNavigation activeTab={activeTab} onChange={setActiveTab} />
      <ZoneIntelligenceModal />
    </GestureHandlerRootView>
  );
}
