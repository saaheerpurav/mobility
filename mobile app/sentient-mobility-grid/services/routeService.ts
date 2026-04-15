import { PersonalizationMode, RouteOption, RouteSkeleton, Zone } from '../types';
import { ROUTE_SKELETONS } from './mockData';
import { computeRisk, explainRisk, predictRisk } from '../utils/riskEngine';

type BuildRoutesParams = {
  zones: Zone[];
  mode: PersonalizationMode;
  isNight: boolean;
  trafficSpike: boolean;
  routeSkeletons?: RouteSkeleton[];
};

const averageZoneMetrics = (zoneIds: string[], zones: Zone[]) => {
  const included = zones.filter((zone) => zoneIds.includes(zone.id));
  const count = included.length || 1;

  return included.reduce(
    (acc, zone) => ({
      crime: acc.crime + zone.metrics.crime / count,
      traffic: acc.traffic + zone.metrics.traffic / count,
      lighting: acc.lighting + zone.metrics.lighting / count,
    }),
    { crime: 0, traffic: 0, lighting: 0 },
  );
};

export const buildRouteOptions = ({
  zones,
  mode,
  isNight,
  trafficSpike,
  routeSkeletons = ROUTE_SKELETONS,
}: BuildRoutesParams): RouteOption[] => {
  const routes = routeSkeletons.map((route) => {
    const avgMetrics = averageZoneMetrics(route.zoneIds, zones);

    const riskScore = computeRisk(avgMetrics, { isNight, trafficSpike, mode });
    const predictedRiskScore = predictRisk(avgMetrics, { isNight, trafficSpike, mode }, 30);
    const explanation = explainRisk(avgMetrics, isNight, trafficSpike);

    return {
      ...route,
      riskScore,
      predictedRiskScore,
      explanation,
    };
  });

  return routes.sort((a, b) => a.riskScore - b.riskScore);
};
