import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, FlatList } from 'react-native';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { colors } from '../theme/colors';
import { useExpenseStore } from '../store/expenseStore';
import { useAuthStore } from '../store/authStore';
import { convertCurrency, formatCurrency } from '../utils/currency';
import { useTranslation, translateCategory } from '../utils/i18n';
import Card from '../components/Card';

const getMonthTitle = (date: Date, lang: string) => {
  const year = date.getFullYear();
  const month = date.getMonth(); // 0-11
  if (lang === 'vi') {
    return `Tháng ${month + 1}, ${year}`;
  }
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  return `${monthNames[month]} ${year}`;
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

const getBubbleText = (total: number, currency: string) => {
  if (currency === 'VND') {
    if (total >= 1000000) {
      return `${(total / 1000000).toFixed(1).replace('.0', '')}M`;
    }
    if (total >= 1000) {
      return `${(total / 1000).toFixed(0)}k`;
    }
    return total.toFixed(0);
  }
  if (total >= 1000) {
    return `${(total / 1000).toFixed(1).replace('.0', '')}k`;
  }
  return total.toFixed(0);
};

export default function CalendarScreen() {
  const { expenses, loadExpenses } = useExpenseStore();
  const { user, theme } = useAuthStore();
  const isFocused = useIsFocused();
  const navigation = useNavigation<any>();
  const isDark = theme === 'dark';
  const userCurrency = user?.currency || 'VND';
  const { t, language } = useTranslation();

  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());

  useEffect(() => {
    if (isFocused) {
      loadExpenses();
    }
  }, [isFocused]);

  // Calendar Helpers
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayIndex = new Date(year, month, 1).getDay(); // 0 is Sunday, 6 is Saturday

  const prevMonthDays = new Date(year, month, 0).getDate();

  // Shift weekdays starting to Monday for Vietnamese, Sunday for English
  const isMondayStart = language === 'vi';
  const startDayIndex = isMondayStart 
    ? (firstDayIndex === 0 ? 6 : firstDayIndex - 1) 
    : firstDayIndex;

  // Create grid cells
  const calendarCells = [];

  // Prepend previous month's trailing days for complete grid alignment
  for (let i = startDayIndex - 1; i >= 0; i--) {
    calendarCells.push({
      day: prevMonthDays - i,
      monthOffset: -1,
      date: new Date(year, month - 1, prevMonthDays - i),
    });
  }

  // Active month days
  for (let i = 1; i <= daysInMonth; i++) {
    calendarCells.push({
      day: i,
      monthOffset: 0,
      date: new Date(year, month, i),
    });
  }

  // Append next month's leading days to complete grid
  const remainingCells = 42 - calendarCells.length; // 6 rows of 7 days
  for (let i = 1; i <= remainingCells; i++) {
    calendarCells.push({
      day: i,
      monthOffset: 1,
      date: new Date(year, month + 1, i),
    });
  }

  // Calculate daily totals for calendar cell indicators
  const getDailyTotals = (date: Date) => {
    const active = expenses.filter(
      (e) => new Date(e.date).toDateString() === date.toDateString() && e.isDeleted === 0
    );
    const total = active.reduce(
      (sum, e) => sum + convertCurrency(e.totalAmount, 'USD', userCurrency),
      0
    );
    return {
      count: active.length,
      total,
    };
  };

  const changeMonth = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentDate);
    if (direction === 'prev') {
      newDate.setMonth(newDate.getMonth() - 1);
    } else {
      newDate.setMonth(newDate.getMonth() + 1);
    }
    setCurrentDate(newDate);
  };

  const selectedDateExpenses = expenses.filter(
    (e) => new Date(e.date).toDateString() === selectedDate.toDateString() && e.isDeleted === 0
  );

  const renderExpenseItem = ({ item }: { item: any }) => {
    const converted = convertCurrency(item.totalAmount, 'USD', userCurrency);
    return (
      <TouchableOpacity 
        style={[styles.expenseItem, isDark ? styles.itemDark : styles.itemLight]}
        onPress={() => navigation.navigate('ExpenseDetail', { expenseId: item.id })}
      >
        <View style={styles.expenseLeft}>
          <View style={styles.categoryIcon}>
            <Ionicons name="cart" size={18} color={colors.primary} />
          </View>
          <View>
            <Text style={[styles.expenseName, isDark ? styles.textDark : styles.textLight]}>
              {item.productName}
            </Text>
            <Text style={styles.expenseMeta}>
              {translateCategory(item.category, language)} • {item.merchant || 'Merchant'}
            </Text>
          </View>
        </View>
        <Text style={styles.expenseAmount}>{formatCurrency(converted, userCurrency)}</Text>
      </TouchableOpacity>
    );
  };

  const WEEK_DAYS = isMondayStart 
    ? ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] 
    : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <View style={[styles.container, isDark ? styles.bgDark : styles.bgLight]}>
      {/* Month Navigator Bar */}
      <View style={styles.monthHeader}>
        <TouchableOpacity style={styles.navBtn} onPress={() => changeMonth('prev')}>
          <Ionicons name="chevron-back" size={24} color={isDark ? '#FFFFFF' : '#111827'} />
        </TouchableOpacity>
        <Text style={[styles.monthTitle, isDark ? styles.textDark : styles.textLight]}>
          {getMonthTitle(currentDate, language)}
        </Text>
        <TouchableOpacity style={styles.navBtn} onPress={() => changeMonth('next')}>
          <Ionicons name="chevron-forward" size={24} color={isDark ? '#FFFFFF' : '#111827'} />
        </TouchableOpacity>
      </View>

      {/* Grid Header */}
      <View style={styles.weekdaysRow}>
        {WEEK_DAYS.map((day) => (
          <Text key={day} style={styles.weekdayText}>{day}</Text>
        ))}
      </View>

      {/* Grid Body */}
      <View style={styles.grid}>
        {calendarCells.map((cell, index) => {
          const isSelected = cell.date.toDateString() === selectedDate.toDateString();
          const isCurrentMonth = cell.monthOffset === 0;
          const { count, total } = getDailyTotals(cell.date);

          return (
            <TouchableOpacity
              key={index}
              style={[
                styles.cell,
                isSelected && styles.cellSelected,
                !isCurrentMonth && styles.cellOutside,
                isDark ? styles.borderDark : styles.borderLight
              ]}
              onPress={() => setSelectedDate(cell.date)}
            >
              <Text style={[
                styles.cellDayText,
                isCurrentMonth 
                  ? (isDark ? styles.textDark : styles.textLight)
                  : styles.textOutside,
                isSelected && styles.textSelected
              ]}>
                {cell.day}
              </Text>
              
              {/* Daily spending bubble */}
              {count > 0 && (
                <View style={[
                  styles.totalBubble,
                  total > 100000 ? styles.bubbleHigh : styles.bubbleNormal
                ]}>
                  <Text style={[styles.bubbleText, isSelected && { color: '#FFFFFF' }]}>
                    {getBubbleText(total, userCurrency)}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={[styles.dayHeaderTitle, isDark ? styles.textDark : styles.textLight]}>
        {language === 'vi' 
          ? `Chi tiêu cho ngày ${getSelectedDateLabel(selectedDate, language)}` 
          : `Expenses for ${getSelectedDateLabel(selectedDate, language)}`
        }
      </Text>

      <FlatList
        data={selectedDateExpenses}
        keyExtractor={(item) => item.id}
        renderItem={renderExpenseItem}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <Card style={styles.emptyCard}>
            <Ionicons name="calendar-clear-outline" size={32} color={colors.textSecondary} />
            <Text style={styles.emptyText}>
              {language === 'vi' ? 'Không có khoản chi tiêu nào cho ngày này.' : 'No expenses logged for this date.'}
            </Text>
          </Card>
        }
      />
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
  monthHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 14,
  },
  navBtn: {
    padding: 8,
  },
  monthTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  weekdaysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  weekdayText: {
    color: colors.textSecondary,
    fontSize: 12,
    width: `${100 / 7}%`,
    textAlign: 'center',
    fontWeight: 'bold',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderWidth: 1,
    borderColor: '#2D2D35' + '60',
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 20,
  },
  cell: {
    width: `${100 / 7}%`,
    height: 58,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderWidth: 0.5,
  },
  borderDark: {
    borderColor: '#2D2D35',
  },
  borderLight: {
    borderColor: '#E5E7EB',
  },
  cellOutside: {
    opacity: 0.35,
  },
  cellSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  cellDayText: {
    fontSize: 13,
    fontWeight: 'bold',
  },
  textOutside: {
    color: colors.textSecondary,
  },
  textSelected: {
    color: '#FFFFFF',
  },
  totalBubble: {
    borderRadius: 8,
    paddingHorizontal: 4,
    paddingVertical: 1,
    minWidth: 26,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bubbleNormal: {
    backgroundColor: colors.primary + '33',
  },
  bubbleHigh: {
    backgroundColor: colors.danger + '33',
  },
  bubbleText: {
    fontSize: 9,
    color: colors.primary,
    fontWeight: 'bold',
  },
  dayHeaderTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  listContent: {
    paddingBottom: 20,
  },
  expenseItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    marginBottom: 10,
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
  expenseLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.primary + '1A',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  expenseName: {
    fontSize: 14,
    fontWeight: '600',
  },
  expenseMeta: {
    color: colors.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  expenseAmount: {
    color: colors.danger,
    fontSize: 14,
    fontWeight: 'bold',
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: 14,
    marginTop: 6,
  },
  textDark: {
    color: '#FFFFFF',
  },
  textLight: {
    color: '#111827',
  },
});
