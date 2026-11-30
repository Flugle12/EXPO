import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, Alert, ActivityIndicator, Text } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import * as Location from 'expo-location';
import { MapComponent } from '../components/Map';
import { useDatabase } from '../contexts/DatabaseContext';
import { Marker } from '../types';
import { 
  requestLocationPermissions, 
  startLocationUpdate, 
  calculateDistance 
} from '../services/location';
import { notificationManager } from '../services/notifications';

const PROXIMITY_THRESHOLD = 100; // Метры

export default function MapScreen() {
  const router = useRouter();
  const { getMarkers, addMarker, isLoading, error } = useDatabase();
  const [markers, setMarkers] = useState<Marker[]>([]);
  const [userLocation, setUserLocation] = useState<Location.LocationObject | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);

  const loadMarkers = useCallback(async () => {
    try {
      const data = await getMarkers();
      setMarkers(data);
    } catch (err) {
      console.error('Failed to load markers:', err);
      Alert.alert('Error', 'Failed to load markers from the database.');
    }
  }, [getMarkers]);

  useFocusEffect(
    useCallback(() => {
      if (!isLoading && !error) {
        loadMarkers();
      }
    }, [isLoading, error, loadMarkers])
  );

  useEffect(() => {
    let locationSubscription: Location.LocationSubscription | undefined;

    const setupLocation = async () => {
      try {
        const hasPermission = await requestLocationPermissions();
        const hasNotifPermission = await notificationManager.requestPermissions();

        if (!hasPermission) {
          setLocationError('Location permission is required for this feature.');
          return;
        }
        
        if (!hasNotifPermission) {
          console.warn('Notification permissions denied. Proximity alerts will not work.');
        }

        locationSubscription = await startLocationUpdate((location) => {
          setUserLocation(location);
          checkProximity(location, markers);
        });
      } catch (err) {
        console.error('Location setup error:', err);
        setLocationError('Failed to initialize location services.');
      }
    };

    setupLocation();

    return () => {
      if (locationSubscription) {
        locationSubscription.remove();
      }
      notificationManager.clearAll();
    };
  }, [markers]);

  const checkProximity = (currentLocation: Location.LocationObject, currentMarkers: Marker[]) => {
    currentMarkers.forEach((marker) => {
      const distance = calculateDistance(
        currentLocation.coords.latitude,
        currentLocation.coords.longitude,
        marker.latitude,
        marker.longitude
      );

      if (distance <= PROXIMITY_THRESHOLD) {
        notificationManager.showNotification(marker.id, `Marker #${marker.id}`);
      } else {
        notificationManager.removeNotification(marker.id);
      }
    });
  };

  const handleLongPress = async (coordinate: { latitude: number; longitude: number }) => {
    try {
      await addMarker(coordinate.latitude, coordinate.longitude);
      await loadMarkers();
      Alert.alert('Success', 'Marker saved to database.');
    } catch (err) {
      console.error('Failed to save marker:', err);
      Alert.alert('Error', 'Failed to save marker to database.');
    }
  };

  const handleMarkerPress = (markerId: number) => {
    try {
      router.push(`/marker/${markerId}`);
    } catch (err) {
      console.error('Navigation error:', err);
      Alert.alert('Error', 'Failed to open details.');
    }
  };

  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={{ marginTop: 10 }}>Initializing database...</Text>
      </View>
    );
  }

  if (error || locationError) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>{error ? error.message : locationError}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <MapComponent 
        markers={markers} 
        userLocation={userLocation}
        onLongPress={handleLongPress} 
        onMarkerPress={handleMarkerPress} 
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  errorText: { color: 'red', fontSize: 16, textAlign: 'center' },
});