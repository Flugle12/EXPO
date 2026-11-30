// types.ts
import * as Location from "expo-location"
import * as Notifications from "expo-notifications"

export interface Marker {
  id: number;
  latitude: number;
  longitude: number;
  created_at: string;
}

export interface MarkerImage {
  id: number;
  marker_id: number;
  uri: string;
  created_at: string;
}

export type RootStackParamList = {
  index: undefined;
  'marker/[id]': { id: string };
};

export interface LocationConfig {
  accuracy: Location.Accuracy;
  timeInterval: number;
  distanceInterval: number;
};

export interface LocationState {
  location: Location.LocationObject | null;
  errorMsg: string | null;
};

export interface ActiveNotification {
  markerId: number;
  notificationId: string;
  timestamp: number;
}
