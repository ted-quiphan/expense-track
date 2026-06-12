import React, { useEffect, useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Image, 
  ScrollView, 
  Alert, 
  TouchableOpacity, 
  Share, 
  ActivityIndicator,
  Modal
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { colors } from '../theme/colors';
import { useExpenseStore } from '../store/expenseStore';
import { useAuthStore } from '../store/authStore';
import { getExpenseById, Expense as DBExpense } from '../db/database';
import { convertCurrency, formatCurrency } from '../utils/currency';
import { useTranslation, translateCategory } from '../utils/i18n';
import Button from '../components/Button';
import Input from '../components/Input';

const generateUUID = () => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

const getSelectedDateLabel = (date: Date, lang: string) => {
  const d = date.getDate();
  const m = date.getMonth() + 1;
  const y = date.getFullYear();
  if (lang === 'vi') {
    return `${d < 10 ? '0' + d : d}/${m < 10 ? '0' + m : m}/${y}`;
  }
  const monthNames = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
  ];
  return `${monthNames[date.getMonth()]} ${d}, ${y}`;
};

const translatePaymentMethod = (method: string, lang: string) => {
  if (lang === 'en') return method;
  switch (method) {
    case 'Card': return 'Thẻ';
    case 'Cash': return 'Tiền mặt';
    case 'Mobile Payment': return 'Thanh toán di động';
    case 'Bank Transfer': return 'Chuyển khoản';
    case 'Other': return 'Khác';
    default: return method;
  }
};

export default function ExpenseDetailScreen() {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { expenseId } = route.params;
  
  const { removeExpense, updateExpense, addExpense } = useExpenseStore();
  const { user, theme } = useAuthStore();
  const isDark = theme === 'dark';
  const userCurrency = user?.currency || 'VND';
  const { t, language } = useTranslation();

  const [expense, setExpense] = useState<DBExpense | null>(null);
  const [loading, setLoading] = useState(true);

  // Edit Modal State
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editName, setEditName] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editQty, setEditQty] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editMerchant, setEditMerchant] = useState('');
  const [editNotes, setEditNotes] = useState('');

  useEffect(() => {
    loadExpenseDetails();
  }, [expenseId]);

  const loadExpenseDetails = async () => {
    try {
      const data = await getExpenseById(expenseId);
      if (data) {
        setExpense(data);
        // Pre-fill edit states
        setEditName(data.productName);
        // DB holds amount in USD, show in user's active currency
        const activeCurrencyAmount = convertCurrency(data.amount, 'USD', userCurrency);
        setEditAmount(activeCurrencyAmount.toFixed(2));
        setEditQty(data.quantity.toString());
        setEditCategory(data.category);
        setEditMerchant(data.merchant || '');
        setEditNotes(data.notes || '');
      } else {
        Alert.alert(
          language === 'vi' ? 'Lỗi' : 'Error',
          language === 'vi' ? 'Không tìm thấy khoản chi tiêu.' : 'Expense not found.'
        );
        navigation.goBack();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      language === 'vi' ? 'Xóa khoản chi tiêu' : 'Delete Expense',
      language === 'vi' 
        ? 'Bạn có chắc chắn muốn xóa khoản chi tiêu này không? Hành động này sẽ được đồng bộ lên đám mây.' 
        : 'Are you sure you want to delete this expense? This action will sync to cloud.',
      [
        { text: t('cancel'), style: 'cancel' },
        { 
          text: language === 'vi' ? 'Xóa' : 'Delete', 
          style: 'destructive', 
          onPress: async () => {
            await removeExpense(expenseId);
            navigation.goBack();
          } 
        }
      ]
    );
  };

  const handleDuplicate = async () => {
    if (!expense) return;
    try {
      const duplicated = {
        ...expense,
        id: generateUUID(),
        date: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        synced: 0,
      };
      await addExpense(duplicated);
      Alert.alert(
        t('success'),
        language === 'vi' ? 'Đã sao chép khoản chi tiêu sang ngày hôm nay!' : 'Expense duplicated for today!'
      );
      navigation.goBack();
    } catch (err) {
      Alert.alert(
        language === 'vi' ? 'Lỗi' : 'Error',
        language === 'vi' ? 'Sao chép thất bại.' : 'Duplication failed.'
      );
    }
  };

  const handleShare = async () => {
    if (!expense) return;
    try {
      const activeAmount = convertCurrency(expense.totalAmount, 'USD', userCurrency);
      const formatted = formatCurrency(activeAmount, userCurrency);
      
      let message = `${language === 'vi' ? 'Chi tiết chi tiêu' : 'Expense Log'}: ${expense.productName}\n` +
        `${language === 'vi' ? 'Cửa hàng' : 'Merchant'}: ${expense.merchant || (language === 'vi' ? 'Không có' : 'None')}\n` +
        `${language === 'vi' ? 'Số tiền' : 'Amount'}: ${formatted}\n`;
      
      // Add original if needed
      if (expense.originalAmount !== undefined && expense.originalAmount !== null && expense.originalCurrency && expense.originalCurrency !== userCurrency) {
        const origFormatted = formatCurrency(expense.originalAmount, expense.originalCurrency);
        message += `${language === 'vi' ? 'Tiền tệ gốc' : 'Original'}: ${origFormatted}\n`;
      }
      
      message += `${language === 'vi' ? 'Danh mục' : 'Category'}: ${translateCategory(expense.category, language)}\n` +
        `${language === 'vi' ? 'Ngày' : 'Date'}: ${getSelectedDateLabel(new Date(expense.date), language)}\n` +
        `${language === 'vi' ? 'Ghi chú' : 'Notes'}: ${expense.notes || (language === 'vi' ? 'Không có' : 'None')}\n` +
        `Shared via Smart Expense Tracker`;

      await Share.share({ message });
    } catch (error: any) {
      Alert.alert(language === 'vi' ? 'Lỗi' : 'Error', error.message);
    }
  };

  const handleSaveEdit = async () => {
    if (!expense) return;
    if (!editName || !editAmount) {
      Alert.alert(
        language === 'vi' ? 'Lỗi' : 'Error',
        language === 'vi' ? 'Vui lòng nhập tên và số tiền.' : 'Please enter a name and amount.'
      );
      return;
    }

    const priceVal = parseFloat(editAmount);
    const qtyVal = parseInt(editQty) || 1;

    if (isNaN(priceVal) || priceVal <= 0) {
      Alert.alert(
        language === 'vi' ? 'Lỗi' : 'Error',
        language === 'vi' ? 'Số tiền phải lớn hơn 0.' : 'Price must be greater than 0.'
      );
      return;
    }

    // Convert edited price from User active currency back to Base USD
    const priceUSD = convertCurrency(priceVal, userCurrency, 'USD');
    const totalUSD = priceUSD * qtyVal;

    const updated: DBExpense = {
      ...expense,
      productName: editName,
      amount: priceUSD,
      quantity: qtyVal,
      totalAmount: totalUSD,
      category: editCategory,
      merchant: editMerchant,
      notes: editNotes,
      originalAmount: priceVal,
      originalCurrency: userCurrency,
      updatedAt: new Date().toISOString(),
      synced: 0,
    };

    setLoading(true);
    await updateExpense(updated);
    setEditModalVisible(false);
    await loadExpenseDetails();
  };

  if (loading) {
    return (
      <View style={[styles.centerContainer, isDark ? styles.bgDark : styles.bgLight]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!expense) return null;

  // DB contains amounts in USD, display in user active currency
  const displayAmount = convertCurrency(expense.amount, 'USD', userCurrency);
  const displayTotal = convertCurrency(expense.totalAmount, 'USD', userCurrency);

  // Check if we should show the original currency vs converted currency comparison
  const showOriginalComparison = expense.originalAmount !== undefined && 
                                expense.originalAmount !== null && 
                                expense.originalCurrency && 
                                (expense.originalCurrency !== userCurrency);

  return (
    <ScrollView style={[styles.container, isDark ? styles.bgDark : styles.bgLight]}>
      {/* Receipt Photo Section */}
      <View style={styles.imageSection}>
        {expense.localImagePath ? (
          <Image source={{ uri: expense.localImagePath }} style={styles.receiptImage} />
        ) : (
          <View style={styles.noImagePlaceholder}>
            <Ionicons name="receipt-outline" size={60} color={colors.textSecondary} />
            <Text style={styles.noImageText}>
              {language === 'vi' ? 'Không có hình ảnh đính kèm' : 'No photo attached to this expense'}
            </Text>
          </View>
        )}
      </View>

      <View style={[styles.detailSection, isDark ? styles.secDark : styles.secLight]}>
        <View style={styles.titleRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.productName, isDark ? styles.textDark : styles.textLight]}>
              {expense.productName}
            </Text>
            <Text style={styles.categoryBadge}>{translateCategory(expense.category, language)}</Text>
          </View>
          <View style={styles.amountBox}>
            <Text style={styles.totalAmountLabel}>{language === 'vi' ? 'Tổng chi tiêu' : 'Total Spent'}</Text>
            <Text style={styles.totalAmountValue}>{formatCurrency(displayTotal, userCurrency)}</Text>
            {expense.quantity > 1 && (
              <Text style={styles.qtyBreakdown}>
                {expense.quantity} × {formatCurrency(displayAmount, userCurrency)}
              </Text>
            )}
            {showOriginalComparison && (
              <View style={styles.comparisonBadge}>
                <Text style={styles.comparisonBadgeText}>
                  {language === 'vi' ? 'Gốc: ' : 'Orig: '}{formatCurrency(expense.originalAmount!, expense.originalCurrency!)}
                </Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.separator} />

        {/* Detailed Grid */}
        <View style={styles.infoGrid}>
          <View style={styles.infoRow}>
            <Ionicons name="business-outline" size={20} color={colors.textSecondary} />
            <View style={styles.infoTextContainer}>
              <Text style={styles.infoLabel}>{language === 'vi' ? 'Cửa hàng' : 'Merchant'}</Text>
              <Text style={[styles.infoValue, isDark ? styles.textDark : styles.textLight]}>
                {expense.merchant || (language === 'vi' ? 'Không có' : 'None')}
              </Text>
            </View>
          </View>

          <View style={styles.infoRow}>
            <Ionicons name="card-outline" size={20} color={colors.textSecondary} />
            <View style={styles.infoTextContainer}>
              <Text style={styles.infoLabel}>{language === 'vi' ? 'Phương thức thanh toán' : 'Payment Method'}</Text>
              <Text style={[styles.infoValue, isDark ? styles.textDark : styles.textLight]}>
                {translatePaymentMethod(expense.paymentMethod || 'Card', language)}
              </Text>
            </View>
          </View>

          <View style={styles.infoRow}>
            <Ionicons name="calendar-outline" size={20} color={colors.textSecondary} />
            <View style={styles.infoTextContainer}>
              <Text style={styles.infoLabel}>{language === 'vi' ? 'Ngày mua hàng' : 'Purchase Date'}</Text>
              <Text style={[styles.infoValue, isDark ? styles.textDark : styles.textLight]}>
                {getSelectedDateLabel(new Date(expense.date), language)}
              </Text>
            </View>
          </View>

          <View style={styles.infoRow}>
            <Ionicons name="location-outline" size={20} color={colors.textSecondary} />
            <View style={styles.infoTextContainer}>
              <Text style={styles.infoLabel}>{language === 'vi' ? 'Địa điểm' : 'Location'}</Text>
              <Text style={[styles.infoValue, isDark ? styles.textDark : styles.textLight]}>
                {expense.location || (language === 'vi' ? 'Không có' : 'None')}
              </Text>
            </View>
          </View>

          <View style={styles.infoRow}>
            <Ionicons name="cloud-done-outline" size={20} color={colors.textSecondary} />
            <View style={styles.infoTextContainer}>
              <Text style={styles.infoLabel}>{language === 'vi' ? 'Trạng thái đồng bộ' : 'Sync Status'}</Text>
              <Text style={[styles.infoValue, expense.synced ? { color: colors.success } : { color: colors.warning }]}>
                {expense.synced 
                  ? (language === 'vi' ? 'Đã đồng bộ lên đám mây' : 'Synchronized with Cloud') 
                  : (language === 'vi' ? 'Chỉ lưu cục bộ (Chờ đồng bộ)' : 'Local Only (Pending Sync)')
                }
              </Text>
            </View>
          </View>
        </View>

        {expense.notes ? (
          <View style={styles.notesContainer}>
            <Text style={styles.notesLabel}>{language === 'vi' ? 'Ghi chú' : 'Notes'}</Text>
            <Text style={[styles.notesText, isDark ? styles.textDark : styles.textLight]}>
              {expense.notes}
            </Text>
          </View>
        ) : null}

        {/* Action Button Strip */}
        <View style={styles.actionStrip}>
          <TouchableOpacity style={styles.actionBtn} onPress={() => setEditModalVisible(true)}>
            <Ionicons name="create-outline" size={20} color={colors.primary} />
            <Text style={[styles.actionBtnText, { color: colors.primary }]}>
              {language === 'vi' ? 'Sửa' : 'Edit'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionBtn} onPress={handleDuplicate}>
            <Ionicons name="copy-outline" size={20} color={colors.secondary} />
            <Text style={[styles.actionBtnText, { color: colors.secondary }]}>
              {language === 'vi' ? 'Nhân bản' : 'Duplicate'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionBtn} onPress={handleShare}>
            <Ionicons name="share-social-outline" size={20} color={colors.success} />
            <Text style={[styles.actionBtnText, { color: colors.success }]}>
              {language === 'vi' ? 'Chia sẻ' : 'Share'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionBtn} onPress={handleDelete}>
            <Ionicons name="trash-outline" size={20} color={colors.danger} />
            <Text style={[styles.actionBtnText, { color: colors.danger }]}>
              {language === 'vi' ? 'Xóa' : 'Delete'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Edit Modal */}
      <Modal visible={editModalVisible} animationType="slide" transparent>
        <View style={styles.modalBg}>
          <ScrollView style={[styles.modalContent, isDark ? styles.modalDark : styles.modalLight]}>
            <Text style={[styles.modalTitle, isDark ? styles.textDark : styles.textLight]}>
              {language === 'vi' ? 'Sửa khoản chi tiêu' : 'Edit Expense'}
            </Text>
            
            <Input label={language === 'vi' ? 'Tên sản phẩm' : 'Product Summary'} value={editName} onChangeText={setEditName} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <View style={{ width: '60%' }}>
                <Input label={language === 'vi' ? 'Đơn giá' : 'Price'} value={editAmount} onChangeText={setEditAmount} keyboardType="numeric" />
              </View>
              <View style={{ width: '35%' }}>
                <Input label={language === 'vi' ? 'Số lượng' : 'Quantity'} value={editQty} onChangeText={setEditQty} keyboardType="numeric" />
              </View>
            </View>
            <Input label={language === 'vi' ? 'Danh mục' : 'Category'} value={editCategory} onChangeText={setEditCategory} />
            <Input label={language === 'vi' ? 'Cửa hàng' : 'Merchant'} value={editMerchant} onChangeText={setEditMerchant} />
            <Input label={language === 'vi' ? 'Ghi chú' : 'Notes'} value={editNotes} onChangeText={setEditNotes} multiline style={{ height: 60 }} />

            <View style={styles.modalButtons}>
              <Button title={t('cancel')} onPress={() => setEditModalVisible(false)} type="secondary" style={{ width: '45%' }} />
              <Button title={language === 'vi' ? 'Lưu thay đổi' : 'Save Edits'} onPress={handleSaveEdit} style={{ width: '50%' }} />
            </View>
          </ScrollView>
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
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  imageSection: {
    width: '100%',
    height: 300,
    backgroundColor: '#000000',
  },
  receiptImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  noImagePlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  noImageText: {
    color: colors.textSecondary,
    fontSize: 14,
    marginTop: 10,
  },
  detailSection: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    marginTop: -20,
    padding: 24,
    minHeight: 500,
  },
  secDark: {
    backgroundColor: '#1E1E24',
  },
  secLight: {
    backgroundColor: '#FFFFFF',
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  productName: {
    fontSize: 22,
    fontWeight: 'bold',
    maxWidth: 180,
  },
  categoryBadge: {
    backgroundColor: colors.primary + '1A',
    color: colors.primary,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginTop: 8,
    fontSize: 12,
    fontWeight: 'bold',
  },
  amountBox: {
    alignItems: 'flex-end',
  },
  totalAmountLabel: {
    color: colors.textSecondary,
    fontSize: 11,
  },
  totalAmountValue: {
    fontSize: 22,
    fontWeight: 'bold',
    color: colors.danger,
    marginTop: 4,
  },
  qtyBreakdown: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  comparisonBadge: {
    backgroundColor: colors.secondary + '1A',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 3,
    marginTop: 6,
  },
  comparisonBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.secondary,
  },
  separator: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 20,
  },
  infoGrid: {
    marginBottom: 20,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  infoTextContainer: {
    marginLeft: 14,
  },
  infoLabel: {
    color: colors.textSecondary,
    fontSize: 11,
  },
  infoValue: {
    fontSize: 15,
    fontWeight: '600',
    marginTop: 2,
  },
  notesContainer: {
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#121212' + '20',
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 30,
  },
  notesLabel: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  notesText: {
    fontSize: 14,
    lineHeight: 20,
  },
  actionStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  actionBtn: {
    alignItems: 'center',
    width: '23%',
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  actionBtnText: {
    fontSize: 11,
    fontWeight: 'bold',
    marginTop: 6,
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
    maxHeight: 600,
  },
  modalDark: {
    backgroundColor: '#1E1E24',
  },
  modalLight: {
    backgroundColor: '#FFFFFF',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 20,
    paddingBottom: 20,
  },
  textDark: {
    color: '#FFFFFF',
  },
  textLight: {
    color: '#111827',
  },
});
