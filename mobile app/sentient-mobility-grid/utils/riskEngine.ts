import { PersonalizationMode, ZoneMetrics } from '../types';

type RiskComputationOptions = {
  isNight: boolean;
  trafficSpike: boolean;
  mode: PersonalizationMode;
};

const clamp = (value: number, min = 0, max = 100) =>
  Math.min(Math.max(value, min), max);

export const baseRiskFromMetrics = ({ crime, traffic, lighting }: ZoneMetrics) =>
  clamp((0.5 * crime + 0.3 * traffic + 0.2 * (1 - lighting)) * 100);

const modeMultiplier = (mode: PersonalizationMode) => {
  switch (mode) {
    case 'safety_first':
      return 1.15;
    case 'fastest':
      return 0.9;
    default:
      return 1;
  }
};

export const computeRisk = (metrics: ZoneMetrics, options: RiskComputationOptions) => {
  const base = baseRiskFromMetrics(metrics);
  const nighttimeBoost = options.isNight ? 12 : 0;
  const trafficBoost = options.trafficSpike ? 8 : 0;
  const personalized = (base + nighttimeBoost + trafficBoost) * modeMultiplier(options.mode);

  return clamp(personalized);
};

export const predictRisk = (
  metrics: ZoneMetrics,
  options: RiskComputationOptions,
  minutesAhead: 15 | 30,
) => {
  const projectionSpike = minutesAhead === 30 ? 1.25 : 1.1;
  const predictedMetrics = {
    ...metrics,
    traffic: clamp(metrics.traffic * projectionSpike, 0, 1),
    lighting: clamp(metrics.lighting - (options.isNight ? 0.08 : 0.03), 0, 1),
  };

  return computeRisk(predictedMetrics, options);
};

export const explainRisk = (
  metrics: ZoneMetrics,
  isNight: boolean,
  trafficSpike: boolean,
) => {
  const reasons: string[] = [];

  if (metrics.lighting < 0.45) reasons.push('low lighting');
  if (metrics.traffic > 0.65 || trafficSpike) reasons.push('congestion');
  if (metrics.crime > 0.6) reasons.push('high crime indicators');
  if (isNight) reasons.push('night-time conditions');

  if (reasons.length === 0) {
    return 'Looks calm right now with steady traffic and decent lighting.';
  }

  return `Bit more sensitive now because of ${reasons.join(' and ')}.`;
};

export const riskColor = (risk: number) => {
  if (risk >= 70) return '#E86A6A';
  if (risk >= 45) return '#E6B35C';
  return '#67CFA3';
};
