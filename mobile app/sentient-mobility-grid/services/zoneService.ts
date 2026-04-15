import AsyncStorage from '@react-native-async-storage/async-storage';
import { Zone, ZoneRisk } from '../types';
import { ZONES } from './mockData';
import {
  fetchZoneByIdFromSupabase,
  fetchZoneByNfcPayload,
  fetchZonesFromSupabase,
  hasSupabaseConfig,
} from './supabase';
import { computeRisk, explainRisk, predictRisk } from '../utils/riskEngine';

const CACHE_KEY = 'sentient:last-zones';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const saveZoneCache = async (zones: Zone[]) => {
  await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(zones));
};

export const getCachedZones = async () => {
  const value = await AsyncStorage.getItem(CACHE_KEY);
  if (!value) return null;
  return JSON.parse(value) as Zone[];
};

export const fetchZones = async (): Promise<Zone[]> => {
  if (hasSupabaseConfig) {
    const backendZones = await fetchZonesFromSupabase();
    if (backendZones && backendZones.length > 0) {
      await saveZoneCache(backendZones);
      return backendZones;
    }
  }

  // Fallback mock delay when backend has no data yet.
  await sleep(350);

  const next = ZONES.map((zone) => ({
    ...zone,
    metrics: {
      crime: Math.min(1, Math.max(0, zone.metrics.crime + (Math.random() - 0.5) * 0.04)),
      traffic: Math.min(1, Math.max(0, zone.metrics.traffic + (Math.random() - 0.5) * 0.08)),
      lighting: Math.min(1, Math.max(0, zone.metrics.lighting + (Math.random() - 0.5) * 0.05)),
    },
  }));

  await saveZoneCache(next);
  return next;
};

export const getZoneById = async (zoneId: string) => {
  if (hasSupabaseConfig) {
    const fromBackend = await fetchZoneByIdFromSupabase(zoneId);
    if (fromBackend) return fromBackend;
  }

  const online = await fetchZones();
  const found = online.find((zone) => zone.id === zoneId);

  if (found) return found;

  const cached = await getCachedZones();
  return cached?.find((zone) => zone.id === zoneId) ?? null;
};

export const getZoneFromNfcPayload = async (payload: string) => {
  if (hasSupabaseConfig) {
    const fromNfcTable = await fetchZoneByNfcPayload(payload);
    if (fromNfcTable) return fromNfcTable;
  }

  return getZoneById(payload);
};

export const getZoneRisk = (
  zone: Zone,
  isNight: boolean,
  trafficSpike: boolean,
): ZoneRisk => {
  const current = computeRisk(zone.metrics, { isNight, trafficSpike, mode: 'balanced' });
  const predicted15 = predictRisk(zone.metrics, { isNight, trafficSpike, mode: 'balanced' }, 15);
  const predicted30 = predictRisk(zone.metrics, { isNight, trafficSpike, mode: 'balanced' }, 30);
  const explanation = explainRisk(zone.metrics, isNight, trafficSpike);

  return { current, predicted15, predicted30, explanation };
};
