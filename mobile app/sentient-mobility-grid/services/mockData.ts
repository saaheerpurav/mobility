import { Coordinate, RouteSkeleton, Zone } from '../types';

export const SOURCE: Coordinate = {
  latitude: 12.9716,
  longitude: 77.5946,
};

export const DESTINATION: Coordinate = {
  latitude: 12.9352,
  longitude: 77.6245,
};

export const ZONES: Zone[] = [
  {
    id: 'zone-downtown',
    name: 'Downtown Core',
    center: { latitude: 12.9669, longitude: 77.6068 },
    radius: 650,
    metrics: { crime: 0.62, traffic: 0.75, lighting: 0.42 },
  },
  {
    id: 'zone-riverside',
    name: 'Riverside Link',
    center: { latitude: 12.9528, longitude: 77.6134 },
    radius: 540,
    metrics: { crime: 0.35, traffic: 0.45, lighting: 0.74 },
  },
  {
    id: 'zone-techpark',
    name: 'Tech Park Loop',
    center: { latitude: 12.9424, longitude: 77.6298 },
    radius: 500,
    metrics: { crime: 0.44, traffic: 0.59, lighting: 0.67 },
  },
  {
    id: 'zone-market',
    name: 'Market Connector',
    center: { latitude: 12.9595, longitude: 77.5908 },
    radius: 580,
    metrics: { crime: 0.55, traffic: 0.68, lighting: 0.5 },
  },
];

export const ROUTE_SKELETONS: RouteSkeleton[] = [
  {
    id: 'route-alpha',
    label: 'Skyline Shield',
    etaMins: 27,
    distanceKm: 9.1,
    coordinates: [
      SOURCE,
      { latitude: 12.9682, longitude: 77.6013 },
      { latitude: 12.9564, longitude: 77.6164 },
      DESTINATION,
    ],
    zoneIds: ['zone-riverside', 'zone-techpark'],
  },
  {
    id: 'route-beta',
    label: 'Rapid Vector',
    etaMins: 22,
    distanceKm: 8.2,
    coordinates: [
      SOURCE,
      { latitude: 12.9719, longitude: 77.6089 },
      { latitude: 12.9592, longitude: 77.6217 },
      DESTINATION,
    ],
    zoneIds: ['zone-downtown', 'zone-techpark'],
  },
  {
    id: 'route-gamma',
    label: 'Harbor Arc',
    etaMins: 30,
    distanceKm: 10.4,
    coordinates: [
      SOURCE,
      { latitude: 12.9662, longitude: 77.5921 },
      { latitude: 12.9495, longitude: 77.6035 },
      DESTINATION,
    ],
    zoneIds: ['zone-market', 'zone-riverside'],
  },
];
