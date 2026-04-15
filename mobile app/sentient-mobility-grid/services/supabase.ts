import { createClient } from '@supabase/supabase-js';
import { Coordinate, PersonalizationMode, RouteSkeleton, Zone } from '../types';

const supabaseUrl =
  process.env.EXPO_PUBLIC_SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey =
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

export const mapboxToken =
  process.env.EXPO_PUBLIC_MAPBOX_TOKEN ?? process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? '';

export const hasSupabaseConfig = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = hasSupabaseConfig
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
      },
    })
  : null;

type DbZoneRow = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radius_m: number;
  crime: number;
  traffic: number;
  lighting: number;
};

type DbRouteRow = {
  id: string;
  label: string;
  eta_mins: number;
  distance_km: number;
  zone_ids: string[];
  coordinates: Coordinate[];
};

const toZone = (row: DbZoneRow): Zone => ({
  id: row.id,
  name: row.name,
  center: {
    latitude: row.latitude,
    longitude: row.longitude,
  },
  radius: row.radius_m,
  metrics: {
    crime: row.crime,
    traffic: row.traffic,
    lighting: row.lighting,
  },
});

const toRouteSkeleton = (row: DbRouteRow): RouteSkeleton => ({
  id: row.id,
  label: row.label,
  etaMins: row.eta_mins,
  distanceKm: row.distance_km,
  zoneIds: row.zone_ids ?? [],
  coordinates: Array.isArray(row.coordinates) ? row.coordinates : [],
});

export const fetchZonesFromSupabase = async () => {
  if (!supabase) return null;

  const { data, error } = await supabase
    .from('zones')
    .select('id,name,latitude,longitude,radius_m,crime,traffic,lighting')
    .order('name');

  if (error || !data) return null;
  return (data as DbZoneRow[]).map(toZone);
};

export const fetchRoutesFromSupabase = async () => {
  if (!supabase) return null;

  const { data, error } = await supabase
    .from('routes')
    .select('id,label,eta_mins,distance_km,zone_ids,coordinates')
    .order('eta_mins');

  if (error || !data) return null;
  return (data as DbRouteRow[]).map(toRouteSkeleton);
};

export const fetchZoneByIdFromSupabase = async (zoneId: string) => {
  if (!supabase) return null;

  const { data, error } = await supabase
    .from('zones')
    .select('id,name,latitude,longitude,radius_m,crime,traffic,lighting')
    .eq('id', zoneId)
    .maybeSingle();

  if (error || !data) return null;
  return toZone(data as DbZoneRow);
};

export const fetchZoneByNfcPayload = async (payload: string) => {
  if (!supabase) return null;

  const { data, error } = await supabase
    .from('nfc_tags')
    .select('zone_id')
    .eq('tag_payload', payload)
    .maybeSingle();

  if (error || !data?.zone_id) return null;
  return fetchZoneByIdFromSupabase(data.zone_id as string);
};

export const insertPanicEvent = async (event: {
  location: Coordinate;
  risk: number;
  mode: PersonalizationMode;
}) => {
  if (!supabase) return false;

  const { error } = await supabase.from('panic_events').insert({
    latitude: event.location.latitude,
    longitude: event.location.longitude,
    risk: event.risk,
    mode: event.mode,
    created_at: new Date().toISOString(),
  });

  return !error;
};
