import * as Haptics from 'expo-haptics';
import { Audio } from 'expo-av';
import { create } from 'zustand';
import * as Location from 'expo-location';
import { AlertPayload, Coordinate, PersonalizationMode, RouteOption, Zone, ZoneRisk } from '../types';
import { buildRouteOptions } from '../services/routeService';
import { DESTINATION, ROUTE_SKELETONS, SOURCE } from '../services/mockData';
import { fetchZones, getCachedZones, getZoneFromNfcPayload, getZoneRisk } from '../services/zoneService';
import { initNfc, scanZoneIdFromNfc } from '../services/nfcService';
import { fetchRoutesFromSupabase, insertPanicEvent } from '../services/supabase';

type MobilityState = {
  sourceInput: string;
  destinationInput: string;
  source: Coordinate;
  destination: Coordinate;
  mode: PersonalizationMode;
  isAnalyzing: boolean;
  isNight: boolean;
  trafficSpike: boolean;
  zones: Zone[];
  routes: RouteOption[];
  selectedRouteId: string | null;
  rideMonitoring: boolean;
  alert: AlertPayload | null;
  userLocation: Coordinate | null;
  selectedZone: Zone | null;
  selectedZoneRisk: ZoneRisk | null;
  zoneModalOpen: boolean;
  timelineMinute: 0 | 15 | 30;
  voiceAnswer: string;
  lastUpdatedAt: number | null;
  setSourceInput: (value: string) => void;
  setDestinationInput: (value: string) => void;
  setMode: (mode: PersonalizationMode) => void;
  setTimelineMinute: (minute: 0 | 15 | 30) => void;
  setSelectedRoute: (routeId: string) => void;
  refreshData: () => Promise<void>;
  startSafeRide: () => Promise<void>;
  stopSafeRide: () => void;
  triggerPanic: () => Promise<void>;
  scanNfcZone: () => Promise<void>;
  closeZoneModal: () => void;
  askVoiceSafety: () => Promise<void>;
};

let monitorInterval: ReturnType<typeof setInterval> | null = null;
let watchSubscription: Location.LocationSubscription | null = null;

const maybePlayDangerSound = async () => {
  try {
    const { sound } = await Audio.Sound.createAsync({
      uri: 'https://actions.google.com/sounds/v1/alarms/digital_watch_alarm_long.ogg',
    });
    await sound.playAsync();
    setTimeout(() => sound.unloadAsync().catch(() => undefined), 4000);
  } catch {
    // Audio may fail in simulator or restricted network, alert still continues with haptics.
  }
};

const nowIsNight = () => {
  const hour = new Date().getHours();
  return hour >= 19 || hour <= 5;
};

export const useMobilityStore = create<MobilityState>((set, get) => ({
  sourceInput: 'Current Location',
  destinationInput: 'Destination',
  source: SOURCE,
  destination: DESTINATION,
  mode: 'safety_first',
  isAnalyzing: true,
  isNight: nowIsNight(),
  trafficSpike: false,
  zones: [],
  routes: [],
  selectedRouteId: null,
  rideMonitoring: false,
  alert: null,
  userLocation: null,
  selectedZone: null,
  selectedZoneRisk: null,
  zoneModalOpen: false,
  timelineMinute: 0,
  voiceAnswer: '',
  lastUpdatedAt: null,

  setSourceInput: (sourceInput) => set({ sourceInput }),
  setDestinationInput: (destinationInput) => set({ destinationInput }),
  setMode: (mode) => set({ mode }),
  setTimelineMinute: (timelineMinute) => set({ timelineMinute }),
  setSelectedRoute: (selectedRouteId) => set({ selectedRouteId }),

  refreshData: async () => {
    set({ isAnalyzing: true });
    const mode = get().mode;
    const isNight = nowIsNight();
    const trafficSpike = Math.random() > 0.68;

    let zones: Zone[] = [];
    const backendRoutes = (await fetchRoutesFromSupabase()) ?? ROUTE_SKELETONS;
    try {
      zones = await fetchZones();
    } catch {
      zones = (await getCachedZones()) ?? [];
    }

    const routes = buildRouteOptions({
      zones,
      mode,
      isNight,
      trafficSpike,
      routeSkeletons: backendRoutes,
    });
    const currentSelected = get().selectedRouteId;
    const selectedRouteId = currentSelected ?? routes[0]?.id ?? null;

    set({
      zones,
      routes,
      selectedRouteId,
      isNight,
      trafficSpike,
      isAnalyzing: false,
      lastUpdatedAt: Date.now(),
    });
  },

  startSafeRide: async () => {
    if (get().rideMonitoring) return;

    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      set({ alert: { timestamp: Date.now(), risk: 90, location: null } });
      return;
    }

    watchSubscription = await Location.watchPositionAsync(
      { accuracy: Location.Accuracy.Balanced, distanceInterval: 30, timeInterval: 5000 },
      (location) => {
        set({
          userLocation: {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
          },
        });
      },
    );

    monitorInterval = setInterval(async () => {
      await get().refreshData();
      const selectedRoute = get().routes.find((route) => route.id === get().selectedRouteId);
      if (!selectedRoute) return;

      if (selectedRoute.predictedRiskScore > 72) {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        await maybePlayDangerSound();
        set({
          alert: {
            timestamp: Date.now(),
            risk: selectedRoute.predictedRiskScore,
            location: get().userLocation,
          },
        });
      }
    }, 7000);

    set({ rideMonitoring: true });
  },

  stopSafeRide: () => {
    if (monitorInterval) clearInterval(monitorInterval);
    monitorInterval = null;

    watchSubscription?.remove();
    watchSubscription = null;

    set({ rideMonitoring: false, alert: null });
  },

  triggerPanic: async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    const selectedRoute = get().routes.find((route) => route.id === get().selectedRouteId);
    const payload = {
      location: get().userLocation ?? get().source,
      risk: selectedRoute?.predictedRiskScore ?? 85,
      timestamp: Date.now(),
      mode: get().mode,
    };

    await insertPanicEvent({
      location: payload.location,
      risk: payload.risk,
      mode: payload.mode,
    });

    await new Promise((resolve) => setTimeout(resolve, 400));
    set({ alert: { timestamp: payload.timestamp, risk: payload.risk, location: payload.location } });
  },

  scanNfcZone: async () => {
    await initNfc();
    const zoneId = await scanZoneIdFromNfc();
    let zone = zoneId ? await getZoneFromNfcPayload(zoneId) : null;

    if (!zone) {
      const fallback = (await getCachedZones())?.[0] ?? (await fetchZones())[0];
      zone = fallback ?? null;
    }

    if (!zone) return;

    const zoneRisk = getZoneRisk(zone, get().isNight, get().trafficSpike);
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    set({ selectedZone: zone, selectedZoneRisk: zoneRisk, zoneModalOpen: true });
  },

  closeZoneModal: () => set({ zoneModalOpen: false }),

  askVoiceSafety: async () => {
    const route = get().routes.find((item) => item.id === get().selectedRouteId);
    if (!route) return;

    const message =
      route.riskScore > 70
        ? "Let's avoid this route for now. I found a calmer option with better lighting."
        : "You're good to go. This route looks safer right now and stays active.";

    set({ voiceAnswer: message });
  },
}));
