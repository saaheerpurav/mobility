import { Platform } from 'react-native';
import { Coordinate, RouteOption, Zone } from '../types';

type Props = {
  source: Coordinate;
  destination: Coordinate;
  zones: Zone[];
  routes: RouteOption[];
  selectedRouteId: string | null;
};

const MobilityMapImpl =
  Platform.OS === 'web'
    ? require('./MobilityMap.web').MobilityMap
    : require('./MobilityMap.native').MobilityMap;

export function MobilityMap(props: Props) {
  return <MobilityMapImpl {...props} />;
}
