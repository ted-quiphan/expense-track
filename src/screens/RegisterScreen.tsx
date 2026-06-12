import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { createUserWithEmailAndPassword, updateProfile as firebaseUpdateProfile } from 'firebase/auth';
import { Ionicons } from '@expo/vector-icons';

import { auth } from '../config/firebase';
import { useAuthStore } from '../store/authStore';
import { colors } from '../theme/colors';
import { useTranslation } from '../utils/i18n';
import Input from '../components/Input';
import Button from '../components/Button';
import { CURRENCIES } from '../utils/currency';

export default function RegisterScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [currency, setCurrency] = useState('VND'); // Default to VND
  const [loading, setLoading] = useState(false);

  const login = useAuthStore((state) => state.login);
  const loginOffline = useAuthStore((state) => state.loginOffline);
  const { t, language } = useTranslation();
  const navigation = useNavigation<any>();

  const isFirebaseConfigured = () => {
    return auth && auth.app.options.apiKey !== 'YOUR_API_KEY';
  };

  const handleRegister = async () => {
    if (!name || !email || !password || !confirmPassword) {
      Alert.alert(
        language === 'vi' ? 'Lỗi' : 'Error',
        t('error_fill_fields')
      );
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert(
        language === 'vi' ? 'Lỗi' : 'Error',
        t('error_passwords_match')
      );
      return;
    }

    setLoading(true);

    if (!isFirebaseConfigured()) {
      setLoading(false);
      Alert.alert(
        t('firebase_offline_title'),
        t('firebase_offline_desc'),
        [
          { text: t('cancel'), style: 'cancel' },
          { text: language === 'vi' ? 'Bắt đầu ngoại tuyến' : 'Start Offline', onPress: () => loginOffline() },
        ]
      );
      return;
    }

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      // Update display name in Firebase Auth
      await firebaseUpdateProfile(user, { displayName: name });

      await login({
        id: user.uid,
        name: name,
        email: user.email || email,
        currency: currency,
        language: language,
        createdAt: new Date().toISOString(),
      });
    } catch (error: any) {
      console.error(error);
      Alert.alert(
        language === 'vi' ? 'Đăng ký thất bại' : 'Registration Failed',
        error.message
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.title}>{t('create_account')}</Text>
        <Text style={styles.subtitle}>{t('start_scanning_subtitle')}</Text>
      </View>

      <View style={styles.form}>
        <Input
          label={t('name_label')}
          placeholder="John Doe"
          value={name}
          onChangeText={setName}
        />
        <Input
          label={t('email_label')}
          placeholder="yourname@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
        />
        <Input
          label={t('password_label')}
          placeholder="••••••••"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />
        <Input
          label={t('confirm_password_label')}
          placeholder="••••••••"
          secureTextEntry
          value={confirmPassword}
          onChangeText={setConfirmPassword}
        />

        <Text style={styles.label}>{t('default_currency_label')}</Text>
        <View style={styles.currencyContainer}>
          {Object.keys(CURRENCIES).map((code) => (
            <TouchableOpacity
              key={code}
              style={[
                styles.currencyOption,
                currency === code && styles.currencyOptionActive,
              ]}
              onPress={() => setCurrency(code)}
            >
              <Text
                style={[
                  styles.currencyOptionText,
                  currency === code && styles.currencyOptionTextActive,
                ]}
              >
                {code} ({CURRENCIES[code].symbol})
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Button title={t('register')} onPress={handleRegister} loading={loading} style={styles.registerBtn} />
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>{t('already_have_account')}</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Login')}>
          <Text style={styles.footerLink}>{t('login')}</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 24,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 60,
    paddingBottom: 40,
  },
  header: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 30,
    position: 'relative',
  },
  backBtn: {
    position: 'absolute',
    left: 0,
    top: 5,
    padding: 5,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: 'bold',
    textAlign: 'center',
    paddingHorizontal: 35,
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 14,
    textAlign: 'center',
    marginTop: 6,
  },
  form: {
    width: '100%',
    backgroundColor: colors.surface,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 30,
  },
  label: {
    color: colors.text,
    marginBottom: 8,
    fontSize: 14,
    fontWeight: '600',
  },
  currencyContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 20,
    justifyContent: 'space-between',
  },
  currencyOption: {
    backgroundColor: '#1E1E24',
    borderWidth: 1,
    borderColor: '#2D2D35',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 8,
    width: '31%',
    alignItems: 'center',
    marginBottom: 8,
  },
  currencyOptionActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary + '1A', // 10% opacity
  },
  currencyOptionText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: 'bold',
  },
  currencyOptionTextActive: {
    color: colors.primary,
  },
  registerBtn: {
    marginTop: 10,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  footerText: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  footerLink: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: 'bold',
  },
});
