// services/notifications.ts
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export interface ActiveNotification {
  markerId: number;
  notificationId: string;
  timestamp: number;
}

class NotificationManager {
  private activeNotifications: Map<number, ActiveNotification>;
  private readonly PROXIMITY_THRESHOLD = 100;

  constructor() {
    this.activeNotifications = new Map();
    this.setupAndroidChannel();
  }

  private async setupAndroidChannel() {
    try {
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('proximity-channel', {
          name: 'Proximity Alerts',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#007AFF',
        });
        console.log('Android notification channel created successfully');
      }
    } catch (error) {
      console.warn('Failed to create Android notification channel (common in Expo Go). Falling back to default.', error);
    }
  }

  async requestPermissions(): Promise<boolean> {
    try {
      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== 'granted') {
        console.warn('Notification permission denied');
        return false;
      }
      return true;
    } catch (error) {
      console.error('Error requesting notification permissions:', error);
      return false;
    }
  }

  async showNotification(markerId: number, markerTitle: string): Promise<void> {
    if (this.activeNotifications.has(markerId)) {
      return;
    }

    try {
      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: 'You are near a marker!',
          body: `You are close to: ${markerTitle}`,
          sound: true,
          ...(Platform.OS === 'android' && { channelId: 'proximity-channel' }),
        },
        trigger: null,
      });

      this.activeNotifications.set(markerId, {
        markerId,
        notificationId,
        timestamp: Date.now(),
      });
      console.log(`Notification shown for marker ${markerId}`);
    } catch (error) {
      console.error('Failed to show notification:', error);
    }
  }

  async removeNotification(markerId: number): Promise<void> {
    const notification = this.activeNotifications.get(markerId);
    if (notification) {
      try {
        // dismiss для уже показанных уведомлений
        await Notifications.dismissNotificationAsync(notification.notificationId);
      } catch (error) {
        console.error('Failed to dismiss notification:', error);
      }
      this.activeNotifications.delete(markerId);
    }
  }

  clearAll(): void {
    this.activeNotifications.clear();
  }
}

export const notificationManager = new NotificationManager();