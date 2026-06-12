import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { getTranslationStatic } from './i18n';

// Set up the default handler for in-app notifications
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

/**
 * Requests push notification permissions from the user.
 */
export const requestNotificationPermissions = async (): Promise<boolean> => {
  if (Platform.OS === 'web') return false;
  
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  
  if (finalStatus !== 'granted') {
    return false;
  }
  
  // Android specific configuration
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#6C63FF',
    });
  }
  
  return true;
};

/**
 * Schedules a daily push notification reminding the user to log expenses.
 */
export const scheduleDailyReminder = async (hour = 20, minute = 0): Promise<string | null> => {
  if (Platform.OS === 'web') return null;

  try {
    // Cancel existing reminders first to prevent duplication
    await cancelAllScheduledNotifications();

    const trigger: Notifications.DailyTriggerInput = {
      hour,
      minute,
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
    };

    const title = getTranslationStatic('notif_title_daily');
    const body = getTranslationStatic('notif_body_daily');

    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: true,
      },
      trigger,
    });
    
    return id;
  } catch (error) {
    console.error('Failed to schedule daily reminder:', error);
    return null;
  }
};

/**
 * Sends a push notification immediately (e.g. for budget alerts).
 */
export const sendImmediateNotification = async (title: string, body: string): Promise<string | null> => {
  if (Platform.OS === 'web') return null;

  try {
    const hasPermission = await requestNotificationPermissions();
    if (!hasPermission) return null;

    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: true,
      },
      trigger: null, // Send immediately
    });
    return id;
  } catch (error) {
    console.error('Failed to send immediate notification:', error);
    return null;
  }
};

/**
 * Cancels all currently scheduled notifications.
 */
export const cancelAllScheduledNotifications = async (): Promise<void> => {
  if (Platform.OS === 'web') return;
  await Notifications.cancelAllScheduledNotificationsAsync();
};
