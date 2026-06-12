import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { signInWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth';
import { Ionicons } from '@expo/vector-icons';

import { auth } from '../config/firebase';
import { useAuthStore } from '../store/authStore';
import { colors } from '../theme/colors';
import { useTranslation } from '../utils/i18n';
import Input from '../components/Input';
import Button from '../components/Button';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  
  const login = useAuthStore((state) => state.login);
  const loginOffline = useAuthStore((state) => state.loginOffline);
  const setLanguage = useAuthStore((state) => state.setLanguage);
  
  const { t, language } = useTranslation();
  const navigation = useNavigation<any>();

  const isFirebaseConfigured = () => {
    return auth && auth.app.options.apiKey !== 'YOUR_API_KEY';
  };

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert(
        language === 'vi' ? 'Lỗi' : 'Error',
        t('error_fill_fields')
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
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      await login({
        id: user.uid,
        name: user.displayName || email.split('@')[0],
        email: user.email || email,
        currency: 'VND', // VND as default currency
        language: language,
        createdAt: new Date().toISOString(),
      });
    } catch (error: any) {
      console.error(error);
      Alert.alert(
        language === 'vi' ? 'Đăng nhập thất bại' : 'Login Failed',
        error.message
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!email) {
      Alert.alert(
        language === 'vi' ? 'Lỗi' : 'Error',
        language === 'vi' ? 'Vui lòng nhập địa chỉ email trước.' : 'Please enter your email address first.'
      );
      return;
    }

    if (!isFirebaseConfigured()) {
      Alert.alert(
        language === 'vi' ? 'Yêu cầu cấu hình' : 'Configuration Required',
        language === 'vi' ? 'Firebase phải được cấu hình để đặt lại mật khẩu.' : 'Firebase must be configured to reset passwords.'
      );
      return;
    }

    try {
      await sendPasswordResetEmail(auth, email);
      Alert.alert(
        t('success'),
        language === 'vi' ? 'Email đặt lại mật khẩu đã được gửi. Vui lòng kiểm tra hộp thư của bạn.' : 'Password reset email sent. Please check your inbox.'
      );
    } catch (error: any) {
      Alert.alert(
        language === 'vi' ? 'Đặt lại thất bại' : 'Reset Failed',
        error.message
      );
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    // Simulate Google Sign-In and log in locally
    setTimeout(async () => {
      setLoading(false);
      const googleUser = {
        id: 'google_user_123',
        name: 'Alex Johnson',
        email: 'alex.johnson@gmail.com',
        avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80',
        currency: 'VND', // VND as default currency
        language: language,
        createdAt: new Date().toISOString(),
      };
      await login(googleUser);
    }, 1000);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Language Toggle Row */}
      <View style={styles.langSelectorRow}>
        <TouchableOpacity 
          style={[styles.langBtn, language === 'vi' && styles.langBtnActive]} 
          onPress={() => setLanguage('vi')}
        >
          <Text style={[styles.langText, language === 'vi' && styles.langTextActive]}>Tiếng Việt</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.langBtn, language === 'en' && styles.langBtnActive]} 
          onPress={() => setLanguage('en')}
        >
          <Text style={[styles.langText, language === 'en' && styles.langTextActive]}>English</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.header}>
        <Ionicons name="wallet-outline" size={60} color={colors.primary} />
        <Text style={styles.title}>{t('app_title')}</Text>
        <Text style={styles.subtitle}>{t('app_subtitle')}</Text>
      </View>

      <View style={styles.form}>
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

        <TouchableOpacity onPress={handleResetPassword} style={styles.forgotBtn}>
          <Text style={styles.forgotText}>{t('forgot_password')}</Text>
        </TouchableOpacity>

        <Button title={t('login')} onPress={handleLogin} loading={loading} style={styles.loginBtn} />
      </View>

      <Text style={styles.divider}>{language === 'vi' ? 'HOẶC' : 'OR'}</Text>

      <TouchableOpacity style={styles.googleBtn} onPress={handleGoogleSignIn} disabled={loading}>
        <Ionicons name="logo-google" size={20} color="#FF6584" style={{ marginRight: 10 }} />
        <Text style={styles.googleBtnText}>{t('sign_in_google')}</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.offlineBtn} onPress={() => loginOffline()} disabled={loading}>
        <Ionicons name="cloud-offline-outline" size={20} color="#FFFFFF" style={{ marginRight: 10 }} />
        <Text style={styles.offlineBtnText}>{t('continue_offline')}</Text>
      </TouchableOpacity>

      <View style={styles.footer}>
        <Text style={styles.footerText}>{t('no_account')}</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Register')}>
          <Text style={styles.footerLink}>{t('register')}</Text>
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
  langSelectorRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    width: '100%',
    marginBottom: 20,
  },
  langBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#2D2D35',
    marginLeft: 8,
    backgroundColor: '#1E1E24',
  },
  langBtnActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary + '1A',
  },
  langText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  langTextActive: {
    color: colors.primary,
    fontWeight: 'bold',
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: 'bold',
    marginTop: 12,
    textAlign: 'center',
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
  },
  forgotBtn: {
    alignSelf: 'flex-end',
    marginBottom: 20,
  },
  forgotText: {
    color: colors.primary,
    fontSize: 14,
  },
  loginBtn: {
    marginTop: 10,
  },
  divider: {
    color: colors.textSecondary,
    marginVertical: 20,
    fontWeight: 'bold',
  },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1E1E24',
    borderWidth: 1,
    borderColor: '#2D2D35',
    paddingVertical: 14,
    borderRadius: 12,
    width: '100%',
    marginBottom: 12,
  },
  googleBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  offlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary + '33', // 20% opacity primary
    borderWidth: 1,
    borderColor: colors.primary,
    paddingVertical: 14,
    borderRadius: 12,
    width: '100%',
    marginBottom: 30,
  },
  offlineBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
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
