import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Dimensions, TouchableOpacity } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { LineChart, PieChart } from 'react-native-chart-kit';

import { colors } from '../theme/colors';
import { useExpenseStore } from '../store/expenseStore';
import { useAuthStore } from '../store/authStore';
import { convertCurrency, formatCurrency } from '../utils/currency';
import { useTranslation, translateCategory } from '../utils/i18n';
import Card from '../components/Card';

const screenWidth = Dimensions.get('window').width;

type Timeframe = 'week' | 'month' | 'year';

const CATEGORY_COLORS: Record<string, string> = {
  'Food & Drinks': '#6C63FF',
  'Groceries': '#FF6584',
  'Transportation': '#FFC107',
  'Fuel': '#00C853',
  'Shopping': '#00B0FF',
  'Entertainment': '#AA00FF',
  'Health': '#FF3D00',
  'Education': '#3F51B5',
  'Travel': '#009688',
  'Utilities': '#607D8B',
  'Rent': '#FF5722',
  'Insurance': '#9C27B0',
  'Subscription': '#E91E63',
  'Pets': '#8BC34A',
  'Gifts': '#FFEB3B',
  'Electronics': '#00E676',
  'Other': '#9E9E9E',
};

export default function AnalyticsScreen() {
  const { expenses, loadExpenses } = useExpenseStore();
  const { user, theme } = useAuthStore();
  const isFocused = useIsFocused();
  const isDark = theme === 'dark';
  const userCurrency = user?.currency || 'VND';
  const { t, language } = useTranslation();

  const [timeframe, setTimeframe] = useState<Timeframe>('month');

  useEffect(() => {
    if (isFocused) {
      loadExpenses();
    }
  }, [isFocused]);

  // Filter expenses by timeframe
  const getFilteredExpenses = () => {
    const now = new Date();
    const past = new Date();

    if (timeframe === 'week') {
      past.setDate(now.getDate() - 7);
    } else if (timeframe === 'month') {
      past.setDate(now.getDate() - 30);
    } else {
      past.setDate(now.getDate() - 365);
    }

    return expenses.filter(
      (e) => new Date(e.date) >= past && e.isDeleted === 0
    );
  };

  const activeExpenses = getFilteredExpenses();

  // 1. Calculate overall totals
  const totalSpent = activeExpenses.reduce(
    (sum, e) => sum + convertCurrency(e.totalAmount, 'USD', userCurrency),
    0
  );

  const averageTransaction = activeExpenses.length > 0 ? totalSpent / activeExpenses.length : 0;

  // 2. Category Breakdown data
  const getCategoryBreakdown = () => {
    const breakdown: Record<string, number> = {};
    
    activeExpenses.forEach((e) => {
      const converted = convertCurrency(e.totalAmount, 'USD', userCurrency);
      breakdown[e.category] = (breakdown[e.category] || 0) + converted;
    });

    const list = Object.keys(breakdown).map((name) => ({
      name,
      amount: breakdown[name],
      percentage: totalSpent > 0 ? (breakdown[name] / totalSpent) * 100 : 0,
      color: CATEGORY_COLORS[name] || '#9E9E9E',
      legendFontColor: isDark ? '#A0A0A0' : '#6B7280',
      legendFontSize: 10,
    }));

    // Sort categories by amount spent descending
    list.sort((a, b) => b.amount - a.amount);
    return list;
  };

  const categoryData = getCategoryBreakdown();

  // 3. Trends over time (Line Chart)
  const getTrendData = () => {
    const labels: string[] = [];
    const dataset: number[] = [];

    if (timeframe === 'week') {
      // Last 7 Days
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        labels.push(d.toLocaleDateString(language === 'vi' ? 'vi-VN' : 'en-US', { weekday: 'short' }));
        
        const sum = activeExpenses
          .filter((e) => new Date(e.date).toDateString() === d.toDateString())
          .reduce((acc, e) => acc + convertCurrency(e.totalAmount, 'USD', userCurrency), 0);
        dataset.push(sum);
      }
    } else if (timeframe === 'month') {
      // Last 4 weeks (weekly intervals)
      for (let i = 3; i >= 0; i--) {
        labels.push(language === 'vi' ? `Tuần ${4 - i}` : `W${4 - i}`);
        const dStart = new Date();
        dStart.setDate(dStart.getDate() - (i + 1) * 7);
        const dEnd = new Date();
        dEnd.setDate(dEnd.getDate() - i * 7);

        const sum = activeExpenses
          .filter((e) => {
            const date = new Date(e.date);
            return date >= dStart && date < dEnd;
          })
          .reduce((acc, e) => acc + convertCurrency(e.totalAmount, 'USD', userCurrency), 0);
        dataset.push(sum);
      }
    } else {
      // Last 12 months (monthly intervals)
      for (let i = 11; i >= 0; i--) {
        const d = new Date();
        d.setMonth(d.getMonth() - i);
        labels.push(d.toLocaleDateString(language === 'vi' ? 'vi-VN' : 'en-US', { month: 'short' }));

        const sum = activeExpenses
          .filter((e) => {
            const date = new Date(e.date);
            return date.getMonth() === d.getMonth() && date.getFullYear() === d.getFullYear();
          })
          .reduce((acc, e) => acc + convertCurrency(e.totalAmount, 'USD', userCurrency), 0);
        dataset.push(sum);
      }
    }

    return { labels, dataset };
  };

  const trendData = getTrendData();

  return (
    <ScrollView style={[styles.container, isDark ? styles.bgDark : styles.bgLight]}>
      {/* Timeframe Selector Tab */}
      <View style={styles.timeframeBar}>
        {(['week', 'month', 'year'] as Timeframe[]).map((tf) => (
          <TouchableOpacity
            key={tf}
            style={[
              styles.timeframeBtn,
              timeframe === tf && styles.timeframeBtnActive,
            ]}
            onPress={() => setTimeframe(tf)}
          >
            <Text
              style={[
                styles.timeframeText,
                timeframe === tf && styles.timeframeTextActive,
              ]}
            >
              {tf === 'week' 
                ? (language === 'vi' ? 'TUẦN' : 'WEEK') 
                : tf === 'month' 
                  ? (language === 'vi' ? 'THÁNG' : 'MONTH') 
                  : (language === 'vi' ? 'NĂM' : 'YEAR')
              }
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Summary KPI Panel */}
      <Card style={styles.kpiCard}>
        <View style={styles.kpiRow}>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={styles.kpiLabel}>{language === 'vi' ? 'Tổng chi tiêu' : 'Total Spending'}</Text>
            <Text style={[styles.kpiValue, { color: colors.danger }]} numberOfLines={1}>
              {formatCurrency(totalSpent, userCurrency)}
            </Text>
          </View>
          <View style={styles.kpiDivider} />
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={styles.kpiLabel}>{language === 'vi' ? 'Trung bình' : 'Avg. Transaction'}</Text>
            <Text style={[styles.kpiValue, { color: colors.primary }]} numberOfLines={1}>
              {formatCurrency(averageTransaction, userCurrency)}
            </Text>
          </View>
          <View style={styles.kpiDivider} />
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={styles.kpiLabel}>{language === 'vi' ? 'Giao dịch' : 'Transactions'}</Text>
            <Text style={[styles.kpiValue, { color: colors.success }]} numberOfLines={1}>
              {activeExpenses.length}
            </Text>
          </View>
        </View>
      </Card>

      {/* Spending Trend Line Chart */}
      <Text style={[styles.sectionTitle, isDark ? styles.textDark : styles.textLight]}>
        {language === 'vi' ? 'Xu hướng chi tiêu' : 'Spending Trends'}
      </Text>
      <Card style={styles.chartCard}>
        {trendData.dataset.every((v) => v === 0) ? (
          <Text style={styles.noDataText}>
            {language === 'vi' ? 'Không có dữ liệu cho biểu đồ xu hướng.' : 'No data available for trend chart.'}
          </Text>
        ) : (
          <LineChart
            data={{
              labels: trendData.labels,
              datasets: [{ data: trendData.dataset }],
            }}
            width={screenWidth - 56}
            height={180}
            yAxisLabel=""
            yAxisSuffix=""
            chartConfig={{
              backgroundColor: isDark ? '#1E1E24' : '#FFFFFF',
              backgroundGradientFrom: isDark ? '#1E1E24' : '#FFFFFF',
              backgroundGradientTo: isDark ? '#1E1E24' : '#FFFFFF',
              decimalPlaces: 0,
              color: (opacity = 1) => `rgba(108, 99, 255, ${opacity})`,
              labelColor: () => isDark ? '#A0A0A0' : '#6B7280',
              propsForDots: {
                r: '4',
                strokeWidth: '2',
                stroke: colors.primary,
              },
            }}
            bezier
            style={styles.chart}
          />
        )}
      </Card>

      {/* Category Breakdown Donut Chart */}
      <Text style={[styles.sectionTitle, isDark ? styles.textDark : styles.textLight]}>
        {language === 'vi' ? 'Phân tích danh mục' : 'Category Breakdown'}
      </Text>
      <Card style={styles.chartCard}>
        {categoryData.length === 0 ? (
          <Text style={styles.noDataText}>
            {language === 'vi' ? 'Không có danh mục nào trong khoảng thời gian này.' : 'No category logs in this range.'}
          </Text>
        ) : (
          <PieChart
            data={categoryData.map((c) => ({
              name: translateCategory(c.name, language),
              population: parseFloat(c.amount.toFixed(2)),
              color: c.color,
              legendFontColor: c.legendFontColor,
              legendFontSize: c.legendFontSize,
            }))}
            width={screenWidth - 40}
            height={160}
            chartConfig={{
              color: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
            }}
            accessor="population"
            backgroundColor="transparent"
            paddingLeft="10"
            absolute
          />
        )}
      </Card>

      {/* Category Progress List */}
      <Text style={[styles.sectionTitle, isDark ? styles.textDark : styles.textLight]}>
        {language === 'vi' ? 'Danh mục hàng đầu' : 'Top Categories'}
      </Text>
      <Card style={styles.categoryListCard}>
        {categoryData.length === 0 ? (
          <Text style={[styles.noDataText, { marginVertical: 10 }]}>
            {language === 'vi' ? 'Không có giao dịch nào được ghi lại.' : 'No transactions logged.'}
          </Text>
        ) : (
          categoryData.map((item) => (
            <View key={item.name} style={styles.categoryRow}>
              <View style={styles.categoryHeader}>
                <View style={styles.categoryNameContainer}>
                  <View style={[styles.colorIndicator, { backgroundColor: item.color }]} />
                  <Text style={[styles.categoryName, isDark ? styles.textDark : styles.textLight]}>
                    {translateCategory(item.name, language)}
                  </Text>
                </View>
                <Text style={[styles.categoryAmount, isDark ? styles.textDark : styles.textLight]}>
                  {formatCurrency(item.amount, userCurrency)} ({item.percentage.toFixed(0)}%)
                </Text>
              </View>
              {/* Progress bar */}
              <View style={styles.progressBarBg}>
                <View 
                  style={[
                    styles.progressBarFill, 
                    { backgroundColor: item.color, width: `${item.percentage}%` }
                  ]} 
                />
              </View>
            </View>
          ))
        )}
      </Card>
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 20,
  },
  bgDark: {
    backgroundColor: '#121212',
  },
  bgLight: {
    backgroundColor: '#F9FAFB',
  },
  timeframeBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#1E1E24' + '80',
    padding: 4,
    borderRadius: 12,
    marginTop: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#2D2D35',
  },
  timeframeBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 8,
  },
  timeframeBtnActive: {
    backgroundColor: colors.primary,
  },
  timeframeText: {
    color: '#A0A0A0',
    fontSize: 12,
    fontWeight: 'bold',
  },
  timeframeTextActive: {
    color: '#FFFFFF',
  },
  kpiCard: {
    paddingVertical: 16,
    paddingHorizontal: 12,
    marginBottom: 20,
  },
  kpiRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  kpiDivider: {
    width: 1,
    height: 30,
    backgroundColor: colors.border,
  },
  kpiLabel: {
    color: colors.textSecondary,
    fontSize: 10,
    textAlign: 'center',
    marginBottom: 4,
  },
  kpiValue: {
    fontSize: 13,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 10,
    marginTop: 10,
  },
  chartCard: {
    padding: 10,
    alignItems: 'center',
    marginBottom: 20,
  },
  chart: {
    borderRadius: 16,
  },
  noDataText: {
    color: colors.textSecondary,
    fontSize: 14,
    textAlign: 'center',
    marginVertical: 40,
  },
  categoryListCard: {
    padding: 16,
    marginBottom: 20,
  },
  categoryRow: {
    marginBottom: 14,
  },
  categoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  categoryNameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  colorIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  categoryName: {
    fontSize: 14,
    fontWeight: '600',
  },
  categoryAmount: {
    fontSize: 13,
    fontWeight: 'bold',
  },
  progressBarBg: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#1E1E24',
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  textDark: {
    color: '#FFFFFF',
  },
  textLight: {
    color: '#111827',
  },
});
