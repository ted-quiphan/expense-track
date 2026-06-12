import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Alert, 
  Switch, 
  ScrollView, 
  TouchableOpacity, 
  Modal
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { colors } from '../theme/colors';
import Button from '../components/Button';
import Input from '../components/Input';
import { useAuthStore } from '../store/authStore';
import { useExpenseStore } from '../store/expenseStore';
import { syncExpensesToCloud } from '../sync/syncService';
import { CURRENCIES } from '../utils/currency';
import { useTranslation } from '../utils/i18n';

export default function SettingsScreen() {
  const { 
    user, 
    theme, 
    setTheme, 
    openAiKey, 
    setOpenAiKey, 
    pin, 
    isBiometricsEnabled, 
    setSecurity, 
    logout,
    updateProfile,
    setLanguage
  } = useAuthStore();
  const { expenses } = useExpenseStore();
  const { t, language } = useTranslation();

  const [isSyncing, setIsSyncing] = useState(false);
  const [editingKey, setEditingKey] = useState(openAiKey || '');
  const [showKeyModal, setShowKeyModal] = useState(false);

  // Security configuration states
  const [pinModalVisible, setPinModalVisible] = useState(false);
  const [newPin, setNewPin] = useState('');

  // Select Modals state
  const [currencyModalVisible, setCurrencyModalVisible] = useState(false);
  const [languageModalVisible, setLanguageModalVisible] = useState(false);

  const isDark = theme === 'dark';
  const unsyncedCount = expenses.filter(e => e.synced === 0).length;

  const handleSync = async () => {
    setIsSyncing(true);
    try {
      await syncExpensesToCloud();
      Alert.alert(
        language === 'vi' ? 'Đồng bộ hoàn tất' : 'Sync Complete',
        language === 'vi' ? 'Các khoản chi tiêu cục bộ đã được đồng bộ với Firebase.' : 'Local expenses synchronized with Firebase.'
      );
    } catch (error: any) {
      Alert.alert(
        language === 'vi' ? 'Lỗi đồng bộ' : 'Sync Error',
        error.message || (language === 'vi' ? 'Hãy chắc chắn rằng cấu hình Firebase đã chính xác.' : 'Ensure Firebase config is set up correctly.')
      );
    } finally {
      setIsSyncing(false);
    }
  };

  const handleThemeChange = (val: boolean) => {
    setTheme(val ? 'dark' : 'light');
  };

  const handleSaveApiKey = async () => {
    await setOpenAiKey(editingKey.trim() !== '' ? editingKey : null);
    setShowKeyModal(false);
    Alert.alert(
      t('success'),
      language === 'vi' ? 'Đã cập nhật khóa OpenAI API thành công.' : 'OpenAI API key updated successfully.'
    );
  };

  const handleTogglePin = async (checked: boolean) => {
    if (checked) {
      setNewPin('');
      setPinModalVisible(true);
    } else {
      Alert.alert(
        language === 'vi' ? 'Tắt mã PIN' : 'Disable PIN',
        language === 'vi' ? 'Bạn có chắc chắn muốn tắt khóa mã PIN bảo mật không?' : 'Are you sure you want to disable the security lock PIN?',
        [
          { text: t('cancel'), style: 'cancel' },
          { 
            text: language === 'vi' ? 'Tắt' : 'Disable', 
            style: 'destructive', 
            onPress: async () => {
              await setSecurity(null, false);
            } 
          }
        ]
      );
    }
  };

  const handleSavePin = async () => {
    if (newPin.length !== 4 || isNaN(parseInt(newPin))) {
      Alert.alert(
        language === 'vi' ? 'Mã PIN không hợp lệ' : 'Invalid PIN',
        language === 'vi' ? 'Mã PIN phải có đúng 4 chữ số.' : 'PIN must be exactly 4 digits.'
      );
      return;
    }
    await setSecurity(newPin, isBiometricsEnabled);
    setPinModalVisible(false);
    Alert.alert(
      t('success'),
      language === 'vi' ? 'Đã cài đặt khóa bảo mật PIN.' : 'PIN security lock set.'
    );
  };

  const handleToggleBiometrics = async (checked: boolean) => {
    if (checked && !pin) {
      Alert.alert(
        language === 'vi' ? 'Yêu cầu mã PIN' : 'PIN Required',
        language === 'vi' ? 'Vui lòng thiết lập khóa mã PIN bảo mật trước khi bật sinh trắc học.' : 'Please set up a security PIN lock first before enabling biometrics.'
      );
      return;
    }
    await setSecurity(pin, checked);
  };

  const handleSelectCurrency = async (code: string) => {
    if (user) {
      await updateProfile(user.name, user.avatar || null, code, user.language);
      setCurrencyModalVisible(false);
    }
  };

  const handleSelectLanguage = async (code: 'vi' | 'en') => {
    await setLanguage(code);
    if (user) {
      await updateProfile(user.name, user.avatar || null, user.currency, code);
    }
    setLanguageModalVisible(false);
  };

  const handleLogout = () => {
    Alert.alert(
      language === 'vi' ? 'Đăng xuất' : 'Logout',
      language === 'vi' 
        ? 'Bạn có chắc chắn muốn đăng xuất không? Dữ liệu ngoại tuyến cục bộ của bạn vẫn được lưu giữ trên thiết bị này.' 
        : 'Are you sure you want to log out? Your local offline data is kept on this device.',
      [
        { text: t('cancel'), style: 'cancel' },
        { text: language === 'vi' ? 'Đăng xuất' : 'Logout', style: 'destructive', onPress: () => logout() }
      ]
    );
  };

  return (
    <ScrollView style={[styles.container, isDark ? styles.bgDark : styles.bgLight]} contentContainerStyle={styles.content}>
      
      {/* Account Info */}
      {user && (
        <View style={[styles.profileCard, isDark ? styles.cardDark : styles.cardLight]}>
          <Ionicons name="person-circle-outline" size={54} color={colors.primary} />
          <View style={styles.profileText}>
            <Text style={[styles.profileName, isDark ? styles.textDark : styles.textLight]}>{user.name}</Text>
            <Text style={styles.profileEmail}>{user.email}</Text>
          </View>
        </View>
      )}

      {/* Cloud Sync Section */}
      <Text style={styles.sectionTitle}>{language === 'vi' ? 'Đồng bộ & Cơ sở dữ liệu' : 'Sync & Database'}</Text>
      <View style={[styles.section, isDark ? styles.cardDark : styles.cardLight]}>
        <View style={styles.syncStatusRow}>
          <Text style={[styles.rowText, isDark ? styles.textDark : styles.textLight]}>
            {language === 'vi' ? 'Hàng đợi đồng bộ đám mây' : 'Cloud Sync Queue'}
          </Text>
          <Text style={[styles.badge, unsyncedCount > 0 ? styles.badgeActive : styles.badgeNormal]}>
            {unsyncedCount > 0 
              ? (language === 'vi' ? `${unsyncedCount} chưa đồng bộ` : `${unsyncedCount} unsynced`) 
              : (language === 'vi' ? 'Đã đồng bộ' : 'Fully Synced')
            }
          </Text>
        </View>
        <Text style={styles.description}>
          {language === 'vi' 
            ? 'Sao lưu biên lai, ngân sách và cơ sở dữ liệu tài khoản của bạn lên lưu trữ đám mây Firebase một cách an toàn.'
            : 'Back up your receipts, budgets, and accounts database to your Firebase cloud storage securely.'
          }
        </Text>
        <Button 
          title={language === 'vi' ? 'Đồng bộ cơ sở dữ liệu' : 'Synchronize Database'} 
          onPress={handleSync} 
          loading={isSyncing} 
          style={{ marginTop: 12 }}
        />
      </View>

      {/* Preferences Section */}
      <Text style={styles.sectionTitle}>{language === 'vi' ? 'Tùy chọn hiển thị' : 'Preferences'}</Text>
      <View style={[styles.section, isDark ? styles.cardDark : styles.cardLight]}>
        <View style={styles.row}>
          <Text style={[styles.rowText, isDark ? styles.textDark : styles.textLight]}>
            {language === 'vi' ? 'Giao diện tối' : 'Dark Mode Theme'}
          </Text>
          <Switch 
            value={isDark} 
            onValueChange={handleThemeChange} 
            trackColor={{ false: '#BDC3C7', true: colors.primary }}
          />
        </View>
        
        {/* Currency selection */}
        <TouchableOpacity style={styles.rowClickable} onPress={() => setCurrencyModalVisible(true)}>
          <View>
            <Text style={[styles.rowText, isDark ? styles.textDark : styles.textLight]}>
              {language === 'vi' ? 'Tiền tệ hoạt động' : 'Active Currency'}
            </Text>
            <Text style={styles.subText}>
              {language === 'vi' ? 'Tổng số tiền sẽ tự động quy đổi và định dạng' : 'Totals will convert and format dynamically'}
            </Text>
          </View>
          <Text style={styles.currencyIndicator}>{user?.currency || 'VND'}</Text>
        </TouchableOpacity>

        {/* Language selection */}
        <TouchableOpacity style={styles.rowClickable} onPress={() => setLanguageModalVisible(true)}>
          <View>
            <Text style={[styles.rowText, isDark ? styles.textDark : styles.textLight]}>
              {language === 'vi' ? 'Ngôn ngữ hiển thị' : 'Display Language'}
            </Text>
            <Text style={styles.subText}>
              {language === 'vi' ? 'Thay đổi ngôn ngữ hiển thị của ứng dụng' : 'Change the application display language'}
            </Text>
          </View>
          <Text style={styles.currencyIndicator}>{language === 'vi' ? 'Tiếng Việt' : 'English'}</Text>
        </TouchableOpacity>
      </View>

      {/* Security settings */}
      <Text style={styles.sectionTitle}>{language === 'vi' ? 'Bảo mật & Khóa' : 'Security & Lock'}</Text>
      <View style={[styles.section, isDark ? styles.cardDark : styles.cardLight]}>
        <View style={styles.row}>
          <Text style={[styles.rowText, isDark ? styles.textDark : styles.textLight]}>
            {language === 'vi' ? 'Bật khóa mã PIN' : 'Enable PIN Lock'}
          </Text>
          <Switch 
            value={!!pin} 
            onValueChange={handleTogglePin} 
            trackColor={{ false: '#BDC3C7', true: colors.primary }}
          />
        </View>

        <View style={styles.row}>
          <Text style={[styles.rowText, isDark ? styles.textDark : styles.textLight]}>
            {language === 'vi' ? 'Bật sinh trắc học (Face ID)' : 'Enable Biometrics (Face ID)'}
          </Text>
          <Switch 
            value={isBiometricsEnabled} 
            onValueChange={handleToggleBiometrics} 
            trackColor={{ false: '#BDC3C7', true: colors.primary }}
          />
        </View>
      </View>

      {/* AI vision parameters */}
      <Text style={styles.sectionTitle}>{language === 'vi' ? 'AI Vision & Tích hợp' : 'AI Vision & Integrations'}</Text>
      <View style={[styles.section, isDark ? styles.cardDark : styles.cardLight]}>
        <TouchableOpacity style={styles.rowClickable} onPress={() => setShowKeyModal(true)}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.rowText, isDark ? styles.textDark : styles.textLight]}>
              {language === 'vi' ? 'Khóa bí mật OpenAI API' : 'OpenAI API Secret Key'}
            </Text>
            <Text style={styles.subText} numberOfLines={1}>
              {openAiKey ? '••••••••••••••••' : (language === 'vi' ? 'Sử dụng OCR giả lập mẫu' : 'Using Mock OCR fallbacks')}
            </Text>
          </View>
          <Ionicons name="key-outline" size={20} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {/* Logout button */}
      <Button 
        title={language === 'vi' ? 'Đăng xuất tài khoản' : 'Logout Account'} 
        onPress={handleLogout} 
        type="danger" 
        style={styles.logoutBtn} 
      />

      {/* API Key Modal */}
      <Modal visible={showKeyModal} animationType="slide" transparent>
        <View style={styles.modalBg}>
          <View style={[styles.modalContent, isDark ? styles.modalDark : styles.modalLight]}>
            <Text style={[styles.modalTitle, isDark ? styles.textDark : styles.textLight]}>
              {language === 'vi' ? 'Cấu hình khóa OpenAI API' : 'Configure OpenAI API Key'}
            </Text>
            <Text style={styles.description}>
              {language === 'vi' 
                ? 'Nhập Khóa OpenAI API bí mật của bạn (ví dụ: sk-...) để kích hoạt tính năng xử lý hóa đơn OCR thực tế. Nếu bỏ trống, hệ thống sẽ đề xuất hóa đơn giả lập mẫu.'
                : 'Input your OpenAI Secret API Key (e.g. sk-...) to enable actual vision processing OCR. If left blank, mock vision will suggest sample logs.'
              }
            </Text>
            <Input 
              placeholder="sk-proj-..." 
              value={editingKey} 
              onChangeText={setEditingKey} 
              autoCapitalize="none"
              autoCorrect={false}
              secureTextEntry
            />
            <View style={styles.modalButtons}>
              <Button title={t('cancel')} onPress={() => setShowKeyModal(false)} type="secondary" style={{ width: '45%' }} />
              <Button title={language === 'vi' ? 'Lưu khóa' : 'Save Key'} onPress={handleSaveApiKey} style={{ width: '50%' }} />
            </View>
          </View>
        </View>
      </Modal>

      {/* PIN configuration Modal */}
      <Modal visible={pinModalVisible} animationType="slide" transparent>
        <View style={styles.modalBg}>
          <View style={[styles.modalContent, isDark ? styles.modalDark : styles.modalLight]}>
            <Text style={[styles.modalTitle, isDark ? styles.textDark : styles.textLight]}>
              {language === 'vi' ? 'Cài đặt mã PIN bảo mật' : 'Set Security PIN'}
            </Text>
            <Text style={styles.description}>
              {language === 'vi'
                ? 'Nhập mã PIN bảo mật gồm 4 chữ số. Mã PIN này sẽ được nhắc mỗi khi khởi động ứng dụng.'
                : 'Enter a 4-digit security PIN lock. This will be prompt on application launches.'
              }
            </Text>
            <Input 
              placeholder="1234" 
              value={newPin} 
              onChangeText={setNewPin} 
              keyboardType="number-pad"
              maxLength={4}
              secureTextEntry
            />
            <View style={styles.modalButtons}>
              <Button title={t('cancel')} onPress={() => setPinModalVisible(false)} type="secondary" style={{ width: '45%' }} />
              <Button title={language === 'vi' ? 'Xác nhận mã PIN' : 'Confirm PIN'} onPress={handleSavePin} style={{ width: '50%' }} />
            </View>
          </View>
        </View>
      </Modal>

      {/* Currency selection Modal */}
      <Modal visible={currencyModalVisible} animationType="slide" transparent>
        <View style={styles.modalBg}>
          <View style={[styles.modalContent, isDark ? styles.modalDark : styles.modalLight]}>
            <Text style={[styles.modalTitle, isDark ? styles.textDark : styles.textLight]}>
              {language === 'vi' ? 'Chọn tiền tệ' : 'Select Currency'}
            </Text>
            <ScrollView style={{ maxHeight: 350 }}>
              {Object.keys(CURRENCIES).map((code) => (
                <TouchableOpacity
                  key={code}
                  style={styles.currencyRowOption}
                  onPress={() => handleSelectCurrency(code)}
                >
                  <Text style={[styles.currencyRowText, isDark ? styles.textDark : styles.textLight]}>
                    {CURRENCIES[code].name} ({code})
                  </Text>
                  <Text style={styles.currencyRowSymbol}>{CURRENCIES[code].symbol}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <Button title={t('cancel')} onPress={() => setCurrencyModalVisible(false)} style={{ marginTop: 20 }} />
          </View>
        </View>
      </Modal>

      {/* Language selection Modal */}
      <Modal visible={languageModalVisible} animationType="slide" transparent>
        <View style={styles.modalBg}>
          <View style={[styles.modalContent, isDark ? styles.modalDark : styles.modalLight]}>
            <Text style={[styles.modalTitle, isDark ? styles.textDark : styles.textLight]}>
              {language === 'vi' ? 'Chọn ngôn ngữ' : 'Select Language'}
            </Text>
            <ScrollView style={{ maxHeight: 200 }}>
              <TouchableOpacity
                style={styles.currencyRowOption}
                onPress={() => handleSelectLanguage('vi')}
              >
                <Text style={[styles.currencyRowText, isDark ? styles.textDark : styles.textLight]}>
                  Tiếng Việt
                </Text>
                {language === 'vi' && <Ionicons name="checkmark" size={20} color={colors.primary} />}
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.currencyRowOption}
                onPress={() => handleSelectLanguage('en')}
              >
                <Text style={[styles.currencyRowText, isDark ? styles.textDark : styles.textLight]}>
                  English
                </Text>
                {language === 'en' && <Ionicons name="checkmark" size={20} color={colors.primary} />}
              </TouchableOpacity>
            </ScrollView>
            <Button title={t('cancel')} onPress={() => setLanguageModalVisible(false)} style={{ marginTop: 20 }} />
          </View>
        </View>
      </Modal>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  bgDark: {
    backgroundColor: '#121212',
  },
  bgLight: {
    backgroundColor: '#F9FAFB',
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 24,
  },
  profileText: {
    marginLeft: 14,
  },
  profileName: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  profileEmail: {
    color: colors.textSecondary,
    fontSize: 13,
    marginTop: 2,
  },
  sectionTitle: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 8,
    marginLeft: 4,
    textTransform: 'uppercase',
  },
  section: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginBottom: 24,
  },
  cardDark: {
    backgroundColor: '#1E1E24',
    borderColor: '#2D2D35',
  },
  cardLight: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E5E7EB',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
  },
  rowClickable: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
  },
  rowText: {
    fontSize: 15,
    fontWeight: '600',
  },
  subText: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  description: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 10,
  },
  syncStatusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  badge: {
    fontSize: 11,
    fontWeight: 'bold',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 8,
    overflow: 'hidden',
  },
  badgeActive: {
    backgroundColor: colors.warning + '1A',
    color: colors.warning,
  },
  badgeNormal: {
    backgroundColor: colors.success + '1A',
    color: colors.success,
  },
  currencyIndicator: {
    fontSize: 15,
    fontWeight: 'bold',
    color: colors.primary,
  },
  logoutBtn: {
    marginTop: 10,
  },
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
  },
  modalDark: {
    backgroundColor: '#1E1E24',
  },
  modalLight: {
    backgroundColor: '#FFFFFF',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  currencyRowOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 0.5,
    borderBottomColor: colors.border,
  },
  currencyRowText: {
    fontSize: 14,
  },
  currencyRowSymbol: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.primary,
  },
  textDark: {
    color: '#FFFFFF',
  },
  textLight: {
    color: '#111827',
  },
});
