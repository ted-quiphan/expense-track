import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TouchableOpacity, 
  Modal, 
  ScrollView,
  Image
} from 'react-native';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { colors } from '../theme/colors';
import { useExpenseStore } from '../store/expenseStore';
import { useAuthStore } from '../store/authStore';
import { convertCurrency, formatCurrency } from '../utils/currency';
import { useTranslation, translateCategory } from '../utils/i18n';
import Input from '../components/Input';
import Card from '../components/Card';
import Button from '../components/Button';

const CATEGORIES = [
  'All', 'Food & Drinks', 'Groceries', 'Transportation', 'Fuel', 'Shopping',
  'Entertainment', 'Health', 'Education', 'Travel', 'Utilities',
  'Rent', 'Insurance', 'Subscription', 'Pets', 'Gifts', 'Electronics', 'Other'
];

const METHODS = ['All', 'Card', 'Cash', 'Mobile Payment', 'Bank Transfer', 'Other'];

const translatePaymentMethod = (method: string, lang: string) => {
  if (lang === 'en') return method;
  switch (method) {
    case 'All': return 'Tất cả';
    case 'Card': return 'Thẻ';
    case 'Cash': return 'Tiền mặt';
    case 'Mobile Payment': return 'Thanh toán di động';
    case 'Bank Transfer': return 'Chuyển khoản';
    case 'Other': return 'Khác';
    default: return method;
  }
};

export default function HistoryScreen() {
  const { loadExpenses, filters, setFilters, resetFilters, getFilteredExpenses } = useExpenseStore();
  const { user, theme } = useAuthStore();
  const isFocused = useIsFocused();
  const navigation = useNavigation<any>();
  const isDark = theme === 'dark';
  const userCurrency = user?.currency || 'VND';
  const { t, language } = useTranslation();

  const [filterModalVisible, setFilterModalVisible] = useState(false);

  useEffect(() => {
    if (isFocused) {
      loadExpenses();
    }
  }, [isFocused]);

  const filtered = getFilteredExpenses();

  // Group expenses into chronological sections: Today, Yesterday, This Week, Last Week, Older
  const getGroupedExpenses = () => {
    const today: any[] = [];
    const yesterday: any[] = [];
    const thisWeek: any[] = [];
    const lastWeek: any[] = [];
    const older: any[] = [];

    const now = new Date();
    const todayStr = now.toDateString();
    
    const yest = new Date();
    yest.setDate(now.getDate() - 1);
    const yestStr = yest.toDateString();

    const startOfWeek = new Date();
    startOfWeek.setDate(now.getDate() - now.getDay()); // Sunday of this week

    const startOfLastWeek = new Date(startOfWeek);
    startOfLastWeek.setDate(startOfWeek.getDate() - 7);

    filtered.forEach((e) => {
      const itemDate = new Date(e.date);
      const itemDateStr = itemDate.toDateString();

      if (itemDateStr === todayStr) {
        today.push(e);
      } else if (itemDateStr === yestStr) {
        yesterday.push(e);
      } else if (itemDate >= startOfWeek) {
        thisWeek.push(e);
      } else if (itemDate >= startOfLastWeek) {
        lastWeek.push(e);
      } else {
        older.push(e);
      }
    });

    const sections = [];
    if (today.length > 0) sections.push({ title: language === 'vi' ? 'Hôm nay' : 'Today', data: today });
    if (yesterday.length > 0) sections.push({ title: language === 'vi' ? 'Hôm qua' : 'Yesterday', data: yesterday });
    if (thisWeek.length > 0) sections.push({ title: language === 'vi' ? 'Tuần này' : 'This Week', data: thisWeek });
    if (lastWeek.length > 0) sections.push({ title: language === 'vi' ? 'Tuần trước' : 'Last Week', data: lastWeek });
    if (older.length > 0) sections.push({ title: language === 'vi' ? 'Cũ hơn' : 'Older', data: older });

    return sections;
  };

  const groupedSections = getGroupedExpenses();

  const handleSearchChange = (text: string) => {
    setFilters({ searchQuery: text });
  };

  const renderExpenseItem = ({ item }: { item: any }) => {
    const converted = convertCurrency(item.totalAmount, 'USD', userCurrency);
    return (
      <TouchableOpacity 
        style={[styles.expenseItem, isDark ? styles.itemDark : styles.itemLight]}
        onPress={() => navigation.navigate('ExpenseDetail', { expenseId: item.id })}
      >
        <View style={styles.itemLeft}>
          {item.thumbnailUrl ? (
            <Image source={{ uri: item.thumbnailUrl }} style={styles.itemImage} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Ionicons name="receipt-outline" size={20} color={colors.primary} />
            </View>
          )}
          <View style={styles.textDetails}>
            <Text style={[styles.productName, isDark ? styles.textDark : styles.textLight]}>
              {item.productName}
            </Text>
            <Text style={styles.metaText}>
              {translateCategory(item.category, language)} • {item.merchant || 'Merchant'}
            </Text>
          </View>
        </View>
        <Text style={styles.amountText}>{formatCurrency(converted, userCurrency)}</Text>
      </TouchableOpacity>
    );
  };

  // Flattened data array containing headers as special objects to render in single FlatList
  const getFlatListData = () => {
    const listData: any[] = [];
    groupedSections.forEach((section) => {
      listData.push({ isHeader: true, title: section.title });
      section.data.forEach((item) => {
        listData.push({ isHeader: false, ...item });
      });
    });
    return listData;
  };

  const listData = getFlatListData();

  return (
    <View style={[styles.container, isDark ? styles.bgDark : styles.bgLight]}>
      {/* Search and filter action row */}
      <View style={styles.actionRow}>
        <View style={{ flex: 1, marginRight: 10 }}>
          <Input 
            placeholder={language === 'vi' ? 'Tìm kiếm sản phẩm, cửa hàng, ghi chú...' : 'Search items, shops, notes...'} 
            value={filters.searchQuery} 
            onChangeText={handleSearchChange} 
          />
        </View>
        <TouchableOpacity 
          style={[styles.filterBtn, isDark ? styles.btnDark : styles.btnLight]}
          onPress={() => setFilterModalVisible(true)}
        >
          <Ionicons name="filter" size={20} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={listData}
        keyExtractor={(item, index) => (item.isHeader ? `header-${item.title}` : item.id)}
        renderItem={({ item }) => {
          if (item.isHeader) {
            return (
              <Text style={[styles.sectionHeaderTitle, isDark ? styles.sectionTextDark : styles.sectionTextLight]}>
                {item.title}
              </Text>
            );
          }
          return renderExpenseItem({ item });
        }}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <Card style={styles.emptyCard}>
            <Ionicons name="funnel-outline" size={36} color={colors.textSecondary} />
            <Text style={[styles.emptyText, isDark ? styles.textDark : styles.textLight]}>
              {language === 'vi' ? 'Không có khoản chi tiêu nào khớp với bộ lọc.' : 'No expenses match filters.'}
            </Text>
            <TouchableOpacity onPress={() => resetFilters()} style={{ marginTop: 10 }}>
              <Text style={{ color: colors.primary, fontWeight: 'bold' }}>
                {language === 'vi' ? 'Đặt lại tất cả bộ lọc' : 'Reset All Filters'}
              </Text>
            </TouchableOpacity>
          </Card>
        }
      />

      {/* Advanced Filters Modal */}
      <Modal visible={filterModalVisible} animationType="slide" transparent>
        <View style={styles.modalBg}>
          <View style={[styles.modalContent, isDark ? styles.modalDark : styles.modalLight]}>
            <Text style={[styles.modalTitle, isDark ? styles.textDark : styles.textLight]}>
              {language === 'vi' ? 'Sắp xếp & Bộ lọc' : 'Sort & Filter'}
            </Text>
            
            <ScrollView style={{ maxHeight: 400 }}>
              {/* Category */}
              <Text style={[styles.filterLabel, isDark ? styles.textDark : styles.textLight]}>
                {language === 'vi' ? 'Danh mục' : 'Category'}
              </Text>
              <View style={styles.chipRow}>
                {CATEGORIES.slice(0, 8).map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[
                      styles.chip,
                      filters.category === cat && styles.chipActive
                    ]}
                    onPress={() => setFilters({ category: cat })}
                  >
                    <Text style={[
                      styles.chipText,
                      filters.category === cat && styles.chipTextActive
                    ]}>
                      {cat === 'All' ? (language === 'vi' ? 'Tất cả' : 'All') : translateCategory(cat, language)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Payment Method */}
              <Text style={[styles.filterLabel, isDark ? styles.textDark : styles.textLight]}>
                {language === 'vi' ? 'Phương thức thanh toán' : 'Payment Method'}
              </Text>
              <View style={styles.chipRow}>
                {METHODS.map((method) => (
                  <TouchableOpacity
                    key={method}
                    style={[
                      styles.chip,
                      filters.paymentMethod === method && styles.chipActive
                    ]}
                    onPress={() => setFilters({ paymentMethod: method })}
                  >
                    <Text style={[
                      styles.chipText,
                      filters.paymentMethod === method && styles.chipTextActive
                    ]}>
                      {translatePaymentMethod(method, language)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Sorting */}
              <Text style={[styles.filterLabel, isDark ? styles.textDark : styles.textLight]}>
                {language === 'vi' ? 'Sắp xếp theo' : 'Sort By'}
              </Text>
              <View style={styles.chipRow}>
                {([
                  { key: 'newest', val: language === 'vi' ? 'Mới nhất' : 'Newest First' },
                  { key: 'oldest', val: language === 'vi' ? 'Cũ nhất' : 'Oldest First' },
                  { key: 'highest', val: language === 'vi' ? 'Giá cao nhất' : 'Highest Price' },
                  { key: 'lowest', val: language === 'vi' ? 'Giá thấp nhất' : 'Lowest Price' }
                ] as const).map((opt) => (
                  <TouchableOpacity
                    key={opt.key}
                    style={[
                      styles.chip,
                      filters.sortBy === opt.key && styles.chipActive
                    ]}
                    onPress={() => setFilters({ sortBy: opt.key })}
                  >
                    <Text style={[
                      styles.chipText,
                      filters.sortBy === opt.key && styles.chipTextActive
                    ]}>{opt.val}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            <View style={styles.modalButtons}>
              <Button 
                title={language === 'vi' ? 'Xóa bộ lọc' : 'Clear Filters'} 
                onPress={() => {
                  resetFilters();
                  setFilterModalVisible(false);
                }} 
                type="secondary" 
                style={{ width: '45%' }} 
              />
              <Button 
                title={language === 'vi' ? 'Áp dụng bộ lọc' : 'Apply Filters'} 
                onPress={() => setFilterModalVisible(false)} 
                style={{ width: '50%' }} 
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  bgDark: {
    backgroundColor: '#121212',
  },
  bgLight: {
    backgroundColor: '#F9FAFB',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  filterBtn: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: -16, // Align with search input label container offset
  },
  btnDark: {
    backgroundColor: '#1E1E24',
    borderColor: colors.border,
  },
  btnLight: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E5E7EB',
  },
  listContent: {
    paddingBottom: 40,
  },
  sectionHeaderTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    marginTop: 20,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  sectionTextDark: {
    color: '#A0A0A0',
  },
  sectionTextLight: {
    color: '#6B7280',
  },
  expenseItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
  },
  itemDark: {
    backgroundColor: '#1E1E24',
    borderColor: '#2D2D35',
  },
  itemLight: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E5E7EB',
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  itemImage: {
    width: 38,
    height: 38,
    borderRadius: 8,
    backgroundColor: '#000000',
  },
  avatarPlaceholder: {
    width: 38,
    height: 38,
    borderRadius: 8,
    backgroundColor: colors.primary + '1A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  textDetails: {
    marginLeft: 12,
    flex: 1,
  },
  productName: {
    fontSize: 14,
    fontWeight: '600',
  },
  metaText: {
    color: colors.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  amountText: {
    color: colors.danger,
    fontSize: 14,
    fontWeight: 'bold',
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 30,
    marginTop: 30,
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: 14,
    marginTop: 8,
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
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  filterLabel: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 14,
    marginBottom: 8,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 10,
  },
  chip: {
    backgroundColor: '#1E1E24' + '40',
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 14,
    marginRight: 6,
    marginBottom: 6,
  },
  chipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary + '1A',
  },
  chipText: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  chipTextActive: {
    color: colors.primary,
    fontWeight: 'bold',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 24,
  },
  textDark: {
    color: '#FFFFFF',
  },
  textLight: {
    color: '#111827',
  },
});
