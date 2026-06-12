import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Alert, TextInput, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import * as LocalAuthentication from 'expo-local-authentication';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../store/authStore';
import { colors } from '../theme/colors';

export default function SplashScreen() {
  const { pin, isBiometricsEnabled, user, theme } = useAuthStore();
  const navigation = useNavigation<any>();
  const [pinInput, setPinInput] = useState('');
  const [showPinPad, setShowPinPad] = useState(false);
  const isDark = theme === 'dark';

  useEffect(() => {
    checkSecurityLock();
  }, []);

  const checkSecurityLock = async () => {
    // If no PIN and biometrics is disabled, skip to Main App
    if (!pin && !isBiometricsEnabled) {
      navigation.replace('MainTabs');
      return;
    }

    if (isBiometricsEnabled) {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      
      if (hasHardware && isEnrolled) {
        const result = await LocalAuthentication.authenticateAsync({
          promptMessage: 'Unlock Smart Expense Tracker',
          disableDeviceFallback: false,
        });

        if (result.success) {
          navigation.replace('MainTabs');
          return;
        }
      }
    }

    // If biometrics fail, or isn't enabled but PIN is
    if (pin) {
      setShowPinPad(true);
    } else {
      // Emergency bypass if biometrics fail and no PIN was set (edge case)
      navigation.replace('MainTabs');
    }
  };

  const handlePinSubmit = () => {
    if (pinInput === pin) {
      navigation.replace('MainTabs');
    } else {
      Alert.alert('Incorrect PIN', 'Please try again.');
      setPinInput('');
    }
  };

  return (
    <View style={[styles.container, isDark ? styles.containerDark : styles.containerLight]}>
      <View style={styles.logoContainer}>
        <Ionicons name="wallet-outline" size={72} color={colors.primary} />
        <Text style={[styles.appName, isDark ? styles.textDark : styles.textLight]}>Smart Expense</Text>
        <Text style={styles.appSubtitle}>Offline-First Expense Scanner</Text>
      </View>

      {showPinPad ? (
        <View style={styles.pinSection}>
          <Text style={[styles.pinPrompt, isDark ? styles.textDark : styles.textLight]}>
            Enter Security PIN
          </Text>
          <TextInput
            style={[styles.pinInput, isDark ? styles.pinInputDark : styles.pinInputLight]}
            value={pinInput}
            onChangeText={setPinInput}
            keyboardType="number-pad"
            secureTextEntry
            maxLength={4}
            autoFocus
            onSubmitEditing={handlePinSubmit}
          />
          <TouchableOpacity style={styles.unlockBtn} onPress={handlePinSubmit}>
            <Text style={styles.unlockBtnText}>Unlock</Text>
          </TouchableOpacity>
          {isBiometricsEnabled && (
            <TouchableOpacity style={styles.bioBtn} onPress={checkSecurityLock}>
              <Ionicons name="finger-print-outline" size={36} color={colors.primary} />
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <ActivityIndicator size="large" color={colors.primary} style={styles.spinner} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'space-around',
    alignItems: 'center',
    padding: 20,
  },
  containerDark: {
    backgroundColor: '#121212',
  },
  containerLight: {
    backgroundColor: '#F9FAFB',
  },
  logoContainer: {
    alignItems: 'center',
    marginTop: 80,
  },
  appName: {
    fontSize: 28,
    fontWeight: 'bold',
    marginTop: 16,
  },
  appSubtitle: {
    fontSize: 14,
    color: '#A0A0A0',
    marginTop: 8,
  },
  pinSection: {
    width: '80%',
    alignItems: 'center',
  },
  pinPrompt: {
    fontSize: 16,
    marginBottom: 12,
    fontWeight: '600',
  },
  pinInput: {
    width: 150,
    fontSize: 28,
    textAlign: 'center',
    paddingVertical: 8,
    borderBottomWidth: 2,
    letterSpacing: 10,
    marginBottom: 20,
  },
  pinInputDark: {
    borderBottomColor: colors.primary,
    color: '#FFFFFF',
  },
  pinInputLight: {
    borderBottomColor: colors.primary,
    color: '#111827',
  },
  unlockBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: 8,
    width: '100%',
    alignItems: 'center',
  },
  unlockBtnText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
  bioBtn: {
    marginTop: 20,
    padding: 10,
  },
  spinner: {
    marginVertical: 40,
  },
  textDark: {
    color: '#FFFFFF',
  },
  textLight: {
    color: '#111827',
  },
});
