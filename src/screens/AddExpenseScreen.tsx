import React, { useState, useRef, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Image, 
  ScrollView, 
  Alert, 
  TouchableOpacity, 
  ActivityIndicator, 
  Modal
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { colors } from '../theme/colors';
import Button from '../components/Button';
import Input from '../components/Input';
import { useExpenseStore } from '../store/expenseStore';
import { useAuthStore } from '../store/authStore';
import { convertCurrency } from '../utils/currency';
import { useTranslation, translateCategory } from '../utils/i18n';
import { processReceiptOCR } from '../utils/ocr';

const generateUUID = () => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

const CATEGORIES = [
  'Food & Drinks', 'Groceries', 'Transportation', 'Fuel', 'Shopping',
  'Entertainment', 'Health', 'Education', 'Travel', 'Utilities',
  'Rent', 'Insurance', 'Subscription', 'Pets', 'Gifts', 'Electronics', 'Other'
];

const PAYMENT_METHODS = ['Card', 'Cash', 'Mobile Payment', 'Bank Transfer', 'Other'];

export default function AddExpenseScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const isFocused = useIsFocused();
  const navigation = useNavigation<any>();
  const addExpense = useExpenseStore((state) => state.addExpense);
  const { user, openAiKey, theme } = useAuthStore();
  const isDark = theme === 'dark';
  const userCurrency = user?.currency || 'VND';
  const { t, language } = useTranslation();

  // Photo States
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [thumbnailUri, setThumbnailUri] = useState<string | null>(null);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [isScanningOCR, setIsScanningOCR] = useState(false);

  // Form States
  const [productName, setProductName] = useState('');
  const [amount, setAmount] = useState(''); // unit price in active currency
  const [quantity, setQuantity] = useState('1');
  const [category, setCategory] = useState('Other');
  const [paymentMethod, setPaymentMethod] = useState('Card');
  const [merchant, setMerchant] = useState('');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  // Picker Modals
  const [categoryModalVisible, setCategoryModalVisible] = useState(false);

  const cameraRef = useRef<CameraView>(null);

  // Reset form when leaving or returning
  useEffect(() => {
    if (!isFocused) {
      resetForm();
    }
  }, [isFocused]);

  const resetForm = () => {
    setPhotoUri(null);
    setThumbnailUri(null);
    setProductName('');
    setAmount('');
    setQuantity('1');
    setCategory('Other');
    setPaymentMethod('Card');
    setMerchant('');
    setLocation('');
    setNotes('');
    setDate(new Date().toISOString().split('T')[0]);
  };

  if (!permission) {
    return (
      <View style={[styles.centerContainer, isDark ? styles.bgDark : styles.bgLight]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={[styles.centerContainer, isDark ? styles.bgDark : styles.bgLight]}>
        <Ionicons name="camera-outline" size={60} color={colors.textSecondary} />
        <Text style={[styles.text, isDark ? styles.textDark : styles.textLight, { marginTop: 15 }]}>
          {t('camera_permission_needed')}
        </Text>
        <Button title={t('grant_permission')} onPress={requestPermission} style={{ marginTop: 20, width: '60%' }} />
      </View>
    );
  }

  // Camera Actions
  const takePicture = async () => {
    if (cameraRef.current) {
      try {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.8,
        });
        if (photo) {
          await processImage(photo.uri);
        }
      } catch (err) {
        Alert.alert(
          language === 'vi' ? 'Lỗi máy ảnh' : 'Camera Error',
          t('camera_error_desc')
        );
      }
    }
  };

  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        await processImage(result.assets[0].uri);
      }
    } catch (err) {
      Alert.alert(
        language === 'vi' ? 'Lỗi thư viện ảnh' : 'Library Error',
        t('library_error_desc')
      );
    }
  };

  // Image Manipulation (Rotate & Compress & Thumbnail)
  const processImage = async (uri: string) => {
    setIsProcessingImage(true);
    try {
      // 1. Generate optimized image for upload
      const optimized = await ImageManipulator.manipulateAsync(
        uri,
        [{ resize: { width: 1024 } }],
        { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG }
      );

      // 2. Generate small cache thumbnail
      const thumbnail = await ImageManipulator.manipulateAsync(
        uri,
        [{ resize: { width: 150, height: 150 } }],
        { compress: 0.5, format: ImageManipulator.SaveFormat.JPEG }
      );

      setPhotoUri(optimized.uri);
      setThumbnailUri(thumbnail.uri);
    } catch (err) {
      console.error(err);
      Alert.alert(
        language === 'vi' ? 'Lỗi' : 'Error',
        language === 'vi' ? 'Xử lý ảnh thất bại.' : 'Image processing failed.'
      );
    } finally {
      setIsProcessingImage(false);
    }
  };

  const handleRotate = async () => {
    if (!photoUri) return;
    setIsProcessingImage(true);
    try {
      const rotated = await ImageManipulator.manipulateAsync(
        photoUri,
        [{ rotate: 90 }],
        { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG }
      );
      setPhotoUri(rotated.uri);
    } catch (err) {
      Alert.alert(
        language === 'vi' ? 'Lỗi' : 'Error',
        language === 'vi' ? 'Xoay ảnh thất bại.' : 'Rotate failed.'
      );
    } finally {
      setIsProcessingImage(false);
    }
  };

  // OCR scanning
  const triggerOCR = async () => {
    if (!photoUri) return;
    setIsScanningOCR(true);
    try {
      const parsed = await processReceiptOCR(photoUri, openAiKey);
      setProductName(parsed.productName);
      setAmount(parsed.amount.toString());
      setQuantity(parsed.quantity.toString());
      setMerchant(parsed.merchant);
      setNotes(parsed.notes);
      
      // Map category safely
      const matchedCategory = CATEGORIES.find(
        (c) => c.toLowerCase() === parsed.category.toLowerCase()
      );
      setCategory(matchedCategory || 'Other');

      // Map payment method safely
      const matchedMethod = PAYMENT_METHODS.find(
        (p) => p.toLowerCase() === parsed.paymentMethod.toLowerCase()
      );
      setPaymentMethod(matchedMethod || 'Card');

      Alert.alert(t('scan_complete'), t('scan_complete_desc'));
    } catch (error: any) {
      Alert.alert(
        language === 'vi' ? 'Lỗi AI OCR' : 'OCR Failed',
        error.message || (language === 'vi' ? 'Không thể đọc nội dung hóa đơn.' : 'Could not parse receipt contents.')
      );
    } finally {
      setIsScanningOCR(false);
    }
  };

  const handleSave = async () => {
    if (!productName || !amount) {
      Alert.alert(
        language === 'vi' ? 'Lỗi' : 'Error',
        t('error_fill_product_amount')
      );
      return;
    }

    const priceVal = parseFloat(amount);
    const qtyVal = parseInt(quantity) || 1;
    if (isNaN(priceVal) || priceVal <= 0) {
      Alert.alert(
        language === 'vi' ? 'Lỗi' : 'Error',
        t('error_price_zero')
      );
      return;
    }

    // MULTI-CURRENCY CONVERSION TO BASE USD FOR LOCAL DB
    // All values stored inside SQL/Firebase are normalized in USD
    const priceUSD = convertCurrency(priceVal, userCurrency, 'USD');
    const totalUSD = priceUSD * qtyVal;

    const newExpense = {
      id: generateUUID(),
      userId: user?.id || 'offline_user',
      productName,
      category,
      amount: priceUSD,
      quantity: qtyVal,
      totalAmount: totalUSD,
      notes,
      date: new Date(date).toISOString(),
      localImagePath: photoUri,
      thumbnailUrl: thumbnailUri,
      merchant,
      location,
      paymentMethod,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isDeleted: 0,
      synced: 0,
      originalAmount: priceVal, // Store original input unit price
      originalCurrency: userCurrency, // Store original input currency
    };

    await addExpense(newExpense);
    Alert.alert(t('success'), t('expense_saved'));
    navigation.navigate('Dashboard');
  };

  // 1. CAMERA LAYOUT
  if (!photoUri) {
    return (
      <View style={styles.cameraContainer}>
        <CameraView style={styles.camera} ref={cameraRef}>
          <View style={styles.cameraOverlay}>
            <View style={styles.cameraHeader}>
              <TouchableOpacity onPress={() => navigation.navigate('Dashboard')}>
                <Ionicons name="close" size={30} color="#FFFFFF" />
              </TouchableOpacity>
              <Text style={styles.cameraTitle}>{t('camera_title')}</Text>
              <TouchableOpacity onPress={pickImage}>
                <Ionicons name="images-outline" size={26} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <View style={styles.scannerFrame} />

            <View style={styles.cameraControls}>
              <TouchableOpacity style={styles.galleryButton} onPress={pickImage}>
                <Ionicons name="image-outline" size={24} color="#FFFFFF" />
                <Text style={styles.galleryText}>{t('library')}</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={styles.shutterButton} onPress={takePicture}>
                <View style={styles.shutterInner} />
              </TouchableOpacity>
              
              <TouchableOpacity style={styles.manualButton} onPress={() => processImage('mock-manual-uri')}>
                <Ionicons name="create-outline" size={24} color="#FFFFFF" />
                <Text style={styles.galleryText}>{t('manual')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </CameraView>
      </View>
    );
  }

  // 2. IMAGE PREVIEW & FORM LAYOUT
  return (
    <ScrollView style={[styles.container, isDark ? styles.bgDark : styles.bgLight]}>
      {/* Visual Loader Overlay */}
      {isScanningOCR && (
        <Modal transparent visible={isScanningOCR}>
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingOverlayText}>{t('ocr_analyzing')}</Text>
            <Text style={styles.loadingOverlaySubtext}>{t('ocr_analyzing_desc')}</Text>
          </View>
        </Modal>
      )}

      {isProcessingImage && (
        <Modal transparent visible={isProcessingImage}>
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingOverlayText}>{t('processing_photo')}</Text>
          </View>
        </Modal>
      )}

      <View style={styles.previewContainer}>
        {photoUri === 'mock-manual-uri' ? (
          <View style={styles.manualNoImage}>
            <Ionicons name="receipt-outline" size={48} color={colors.textSecondary} />
            <Text style={styles.manualNoImageText}>{t('manual_no_image')}</Text>
            <Button 
              title={t('attach_photo')} 
              onPress={() => setPhotoUri(null)} 
              type="secondary" 
              style={{ marginTop: 10, width: '50%' }}
            />
          </View>
        ) : (
          <>
            <Image source={{ uri: photoUri }} style={styles.previewImage} />
            <View style={styles.imageEditBar}>
              <TouchableOpacity style={styles.imageActionBtn} onPress={handleRotate}>
                <Ionicons name="refresh-outline" size={20} color="#FFFFFF" />
                <Text style={styles.imageActionText}>{t('rotate')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.imageActionBtn} onPress={triggerOCR}>
                <Ionicons name="sparkles" size={20} color={colors.primary} />
                <Text style={[styles.imageActionText, { color: colors.primary }]}>{t('ai_ocr_scan')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.imageActionBtn} onPress={() => setPhotoUri(null)}>
                <Ionicons name="trash-outline" size={20} color={colors.danger} />
                <Text style={[styles.imageActionText, { color: colors.danger }]}>{t('delete')}</Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </View>

      <View style={[styles.form, isDark ? styles.formDark : styles.formLight]}>
        <Input 
          label={t('product_summary')} 
          placeholder={t('product_summary_placeholder')} 
          value={productName} 
          onChangeText={setProductName} 
        />

        <View style={styles.row}>
          <View style={{ width: '65%' }}>
            <Input 
              label={t('price_unit', { curr: userCurrency })} 
              placeholder="0" 
              keyboardType="numeric" 
              value={amount} 
              onChangeText={setAmount} 
            />
          </View>
          <View style={{ width: '30%' }}>
            <Input 
              label={t('qty')} 
              placeholder="1" 
              keyboardType="numeric" 
              value={quantity} 
              onChangeText={setQuantity} 
            />
          </View>
        </View>

        <View style={styles.row}>
          <View style={{ width: '48%' }}>
            <Text style={[styles.label, isDark ? styles.textDark : styles.textLight]}>{t('category')}</Text>
            <TouchableOpacity 
              style={[styles.dropdownTrigger, isDark ? styles.dropDark : styles.dropLight]} 
              onPress={() => setCategoryModalVisible(true)}
            >
              <Text style={isDark ? styles.textDark : styles.textLight}>
                {translateCategory(category, language)}
              </Text>
              <Ionicons name="chevron-down" size={16} color={isDark ? '#FFFFFF' : '#111827'} />
            </TouchableOpacity>
          </View>

          <View style={{ width: '48%' }}>
            <Text style={[styles.label, isDark ? styles.textDark : styles.textLight]}>{t('payment_method')}</Text>
            <View style={styles.methodScrollContainer}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {PAYMENT_METHODS.map((method) => (
                  <TouchableOpacity
                    key={method}
                    style={[
                      styles.methodChip,
                      paymentMethod === method && styles.methodChipActive
                    ]}
                    onPress={() => setPaymentMethod(method)}
                  >
                    <Text style={[
                      styles.methodChipText,
                      paymentMethod === method && styles.methodChipTextActive
                    ]}>{method}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </View>
        </View>

        <Input 
          label={t('merchant_shop')} 
          placeholder={t('merchant_placeholder')} 
          value={merchant} 
          onChangeText={setMerchant} 
        />

        <Input 
          label={t('location')} 
          placeholder={t('location_placeholder')} 
          value={location} 
          onChangeText={setLocation} 
        />

        <Input 
          label={t('date')} 
          placeholder="YYYY-MM-DD" 
          value={date} 
          onChangeText={setDate} 
        />

        <Input 
          label={t('notes')} 
          placeholder={t('notes_placeholder')} 
          value={notes} 
          onChangeText={setNotes} 
          multiline 
          numberOfLines={3} 
          style={{ height: 60 }} 
        />

        <View style={styles.formActions}>
          <Button 
            title={t('cancel')} 
            onPress={() => setPhotoUri(null)} 
            type="secondary" 
            style={{ width: '45%' }} 
          />
          <Button 
            title={t('save_expense')} 
            onPress={handleSave} 
            style={{ width: '50%' }} 
          />
        </View>
      </View>

      {/* Category Selection Modal */}
      <Modal visible={categoryModalVisible} animationType="slide" transparent>
        <View style={styles.modalBg}>
          <View style={[styles.modalContent, isDark ? styles.modalDark : styles.modalLight]}>
            <Text style={[styles.modalTitle, isDark ? styles.textDark : styles.textLight]}>
              {language === 'vi' ? 'Chọn danh mục' : 'Select Category'}
            </Text>
            <ScrollView style={{ maxHeight: 400 }}>
              <View style={styles.categoryGrid}>
                {CATEGORIES.map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[
                      styles.categoryOption,
                      category === cat && styles.categoryOptionActive
                    ]}
                    onPress={() => {
                      setCategory(cat);
                      setCategoryModalVisible(false);
                    }}
                  >
                    <Ionicons name="bookmark-outline" size={16} color={category === cat ? colors.primary : colors.textSecondary} />
                    <Text style={[
                      styles.categoryOptionText,
                      category === cat && styles.categoryOptionTextActive
                    ]}>
                      {translateCategory(cat, language)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
            <Button title={language === 'vi' ? 'Đóng' : 'Close'} onPress={() => setCategoryModalVisible(false)} style={{ marginTop: 20 }} />
          </View>
        </View>
      </Modal>
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  cameraContainer: {
    flex: 1,
    backgroundColor: '#000000',
  },
  camera: {
    flex: 1,
  },
  cameraOverlay: {
    flex: 1,
    justifyContent: 'space-between',
    padding: 20,
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  cameraHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 40,
  },
  cameraTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  scannerFrame: {
    alignSelf: 'center',
    width: '85%',
    height: '45%',
    borderWidth: 2,
    borderColor: colors.primary,
    borderRadius: 16,
    borderStyle: 'dashed',
  },
  cameraControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 30,
  },
  shutterButton: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    borderColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  shutterInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFFFFF',
  },
  galleryButton: {
    alignItems: 'center',
    width: 80,
  },
  manualButton: {
    alignItems: 'center',
    width: 80,
  },
  galleryText: {
    color: '#FFFFFF',
    fontSize: 12,
    marginTop: 4,
  },
  container: {
    flex: 1,
  },
  bgDark: {
    backgroundColor: '#121212',
  },
  bgLight: {
    backgroundColor: '#F9FAFB',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  text: {
    fontSize: 16,
    textAlign: 'center',
  },
  textDark: {
    color: '#FFFFFF',
  },
  textLight: {
    color: '#111827',
  },
  previewContainer: {
    padding: 20,
    alignItems: 'center',
    marginTop: 30,
  },
  previewImage: {
    width: '100%',
    height: 350,
    borderRadius: 16,
    backgroundColor: '#1E1E24',
  },
  manualNoImage: {
    width: '100%',
    height: 180,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1E1E24' + '40',
  },
  manualNoImageText: {
    color: colors.textSecondary,
    fontSize: 14,
    marginTop: 8,
  },
  imageEditBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    backgroundColor: '#1E1E24',
    paddingVertical: 12,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    marginTop: -10,
  },
  imageActionBtn: {
    alignItems: 'center',
  },
  imageActionText: {
    color: '#FFFFFF',
    fontSize: 11,
    marginTop: 4,
    fontWeight: 'bold',
  },
  form: {
    padding: 20,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    elevation: 8,
  },
  formDark: {
    backgroundColor: '#1E1E24',
  },
  formLight: {
    backgroundColor: '#FFFFFF',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  dropdownTrigger: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    height: 48,
  },
  dropDark: {
    backgroundColor: '#121212',
    borderColor: colors.border,
  },
  dropLight: {
    backgroundColor: '#F3F4F6',
    borderColor: '#E5E7EB',
  },
  methodScrollContainer: {
    height: 48,
    justifyContent: 'center',
  },
  methodChip: {
    backgroundColor: '#1E1E24',
    borderWidth: 1,
    borderColor: '#2D2D35',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 16,
    marginRight: 6,
    justifyContent: 'center',
  },
  methodChipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary + '1A',
  },
  methodChipText: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  methodChipTextActive: {
    color: colors.primary,
    fontWeight: 'bold',
  },
  formActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 24,
  },
  loadingOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
  },
  loadingOverlayText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 15,
  },
  loadingOverlaySubtext: {
    color: '#A0A0A0',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 6,
  },
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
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
    marginBottom: 20,
    textAlign: 'center',
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  categoryOption: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '48%',
    backgroundColor: '#1E1E24' + '40',
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    borderRadius: 10,
    marginBottom: 10,
  },
  categoryOptionActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary + '1A',
  },
  categoryOptionText: {
    color: colors.textSecondary,
    fontSize: 13,
    marginLeft: 6,
  },
  categoryOptionTextActive: {
    color: colors.primary,
    fontWeight: 'bold',
  },
});
