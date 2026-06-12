import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Dimensions, TouchableOpacity, RefreshControl } from 'react-native';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { BarChart } from 'react-native-chart-kit';
import { Ionicons } from '@expo/vector-icons';

import { colors } from '../theme/colors';
import { useExpenseStore } from '../store/expenseStore';
import { useAuthStore } from '../store/authStore';
import { convertCurrency, formatCurrency } from '../utils/currency';
import { useTranslation, translateCategory } from '../utils/i18n';
import Header from '../components/Header';
import Card from '../components/Card';

const screenWidth = Dimensions.get('window').width;

export default function DashboardScreen() {
  const { expenses, loadExpenses, budgets, loadBudgets } = useExpenseStore();
  const { user, theme } = useAuthStore();
  const isFocused = useIsFocused();
  const navigation = useNavigation<any>();
  const isDark = theme === 'dark';
  const { t, language } = useTranslation();

  const userCurrency = user?.currency || 'VND';

  useEffect(() => {
    if (isFocused) {
      refreshData();
    }
  }, [isFocused]);

  const refreshData = async () => {
    await loadExpenses();
    if (user) {
      const now = new Date();
      await loadBudgets(user.id, now.getMonth() + 1, now.getFullYear());
    }
  };

  const calculateTotal = (daysBack: number) => {
    const now = new Date();
    const past = new Date();
    past.setDate(now.getDate() - daysBack);
    
    // Normalize date matching to prevent timezone issues
    return expenses
      .filter((e) => {
        const expenseDate = new Date(e.date);
        return expenseDate >= past && e.isDeleted === 0;
      })
      .reduce((sum, e) => {
        // Convert expense amount (assumed USD base in DB) to user preferred currency
        const converted = convertCurrency(e.totalAmount, 'USD', userCurrency);
        return sum + converted;
      }, 0);
  };

  const todayTotal = calculateTotal(1);
  const weeklyTotal = calculateTotal(7);
  const monthlyTotal = calculateTotal(30);
  const yearlyTotal = calculateTotal(365);

  // Group by last 7 days for chart
  const getLast7DaysData = () => {
    const labels = [];
    const data = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      
      // Localize week abbreviation (e.g. T2, T3 vs Mon, Tue)
      const dayLabel = d.toLocaleDateString(language === 'vi' ? 'vi-VN' : 'en-US', { weekday: 'short' });
      labels.push(dayLabel);
      
      const dayTotal = expenses
        .filter((e) => new Date(e.date).toDateString() === d.toDateString() && e.isDeleted === 0)
        .reduce((sum, e) => sum + convertCurrency(e.totalAmount, 'USD', userCurrency), 0);
      data.push(dayTotal);
    }
    return { labels, data };
  };

  const chartData = getLast7DaysData();

  // Check if budgets are exceeded
  const activeMonthBudget = budgets.reduce((sum, b) => sum + convertCurrency(b.budgetAmount, 'USD', userCurrency), 0);
  const budgetAlert = activeMonthBudget > 0 && monthlyTotal > activeMonthBudget;
  const budgetPercentage = activeMonthBudget > 0 ? (monthlyTotal / activeMonthBudget) * 100 : 0;

  return (
    <View style={[styles.mainContainer, isDark ? styles.bgDark : styles.bgLight]}>
      <Header />
      
      <ScrollView 
        style={styles.container} 
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={false} onRefresh={refreshData} tintColor={colors.primary} />
        }
      >
        {/* Budget Warning Banner */}
        {activeMonthBudget > 0 && (
          <TouchableOpacity 
            onPress={() => navigation.navigate('Budget')}
            style={[
              styles.budgetBanner,
              budgetAlert ? styles.budgetExceeded : styles.budgetNormal
            ]}
          >
            <Ionicons 
              name={budgetAlert ? "warning-outline" : "wallet-outline"} 
              size={20} 
              color={budgetAlert ? "#FFFFFF" : colors.primary} 
              style={{ marginRight: 10 }}
            />
            <Text style={[styles.budgetText, budgetAlert && styles.textWhite]}>
              {budgetAlert 
                ? t('budget_exceeded', { amount: formatCurrency(monthlyTotal - activeMonthBudget, userCurrency) })
                : t('budget_status', { percent: budgetPercentage.toFixed(0), amount: formatCurrency(activeMonthBudget, userCurrency) })
              }
            </Text>
            <Ionicons 
              name="chevron-forward" 
              size={16} 
              color={budgetAlert ? "#FFFFFF" : colors.textSecondary} 
              style={{ marginLeft: 'auto' }}
            />
          </TouchableOpacity>
        )}

        <View style={styles.statsContainer}>
          <Card style={styles.statCard}>
            <Text style={styles.statLabel}>{t('stat_today')}</Text>
            <Text style={styles.statValue}>{formatCurrency(todayTotal, userCurrency)}</Text>
          </Card>
          
          <Card style={styles.statCard}>
            <Text style={styles.statLabel}>{t('stat_this_week')}</Text>
            <Text style={[styles.statValue, { color: colors.secondary }]}>
              {formatCurrency(weeklyTotal, userCurrency)}
            </Text>
          </Card>
          
          <Card style={[styles.statCard, { width: '48%', marginTop: 12 }]}>
            <Text style={styles.statLabel}>{t('stat_this_month')}</Text>
            <Text style={[styles.statValue, { color: colors.primary }]}>
              {formatCurrency(monthlyTotal, userCurrency)}
            </Text>
          </Card>

          <Card style={[styles.statCard, { width: '48%', marginTop: 12 }]}>
            <Text style={styles.statLabel}>{t('stat_this_year')}</Text>
            <Text style={[styles.statValue, { color: colors.success }]}>
              {formatCurrency(yearlyTotal, userCurrency)}
            </Text>
          </Card>
        </View>

        <Text style={[styles.sectionTitle, isDark ? styles.textDark : styles.textLight]}>
          {t('weekly_overview')}
        </Text>
        <Card style={styles.chartCard}>
          <BarChart
            data={{
              labels: chartData.labels,
              datasets: [{ data: chartData.data }]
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
              barPercentage: 0.5,
              style: {
                borderRadius: 16,
              },
            }}
            style={styles.chart}
          />
        </Card>
        
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, isDark ? styles.textDark : styles.textLight, { marginBottom: 0 }]}>
            {t('recent_expenses')}
          </Text>
          <TouchableOpacity onPress={() => navigation.navigate('History')}>
            <Text style={styles.seeAllLink}>{t('see_all')}</Text>
          </TouchableOpacity>
        </View>

        {expenses.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Ionicons name="receipt-outline" size={36} color={colors.textSecondary} />
            <Text style={styles.emptyText}>{t('no_expenses')}</Text>
            <Text style={styles.emptySubtext}>{t('scan_receipt_hint')}</Text>
          </Card>
        ) : (
          expenses.slice(0, 5).map((expense) => (
            <TouchableOpacity 
              key={expense.id} 
              style={[styles.expenseItem, isDark ? styles.itemDark : styles.itemLight]}
              onPress={() => navigation.navigate('ExpenseDetail', { expenseId: expense.id })}
            >
              <View style={styles.expenseLeft}>
                <View style={styles.categoryIconContainer}>
                  <Ionicons name="cart-outline" size={20} color={colors.primary} />
                </View>
                <View>
                  <Text style={[styles.expenseName, isDark ? styles.textDark : styles.textLight]}>
                    {expense.productName}
                  </Text>
                  <Text style={styles.expenseMeta}>
                    {translateCategory(expense.category, language)} • {expense.merchant || 'Merchant'}
                  </Text>
                </View>
              </View>
              <Text style={styles.expenseAmount}>
                {formatCurrency(convertCurrency(expense.totalAmount, 'USD', userCurrency), userCurrency)}
              </Text>
            </TouchableOpacity>
          ))
        )}
        <View style={{ height: 30 }} />
      </ScrollView>

      {/* Floating Action Button */}
      <TouchableOpacity 
        style={styles.fab} 
        onPress={() => navigation.navigate('Add')}
      >
        <Ionicons name="camera" size={24} color="#FFFFFF" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
  },
  bgDark: {
    backgroundColor: '#121212',
  },
  bgLight: {
    backgroundColor: '#F9FAFB',
  },
  container: {
    flex: 1,
    paddingHorizontal: 20,
  },
  scrollContent: {
    paddingTop: 16,
    paddingBottom: 80,
  },
  budgetBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
  },
  budgetNormal: {
    backgroundColor: colors.primary + '15',
    borderColor: colors.primary,
  },
  budgetExceeded: {
    backgroundColor: colors.danger,
    borderColor: colors.danger,
  },
  budgetText: {
    fontSize: 13,
    fontWeight: 'bold',
    color: colors.primary,
    flex: 1,
    flexWrap: 'wrap',
  },
  textWhite: {
    color: '#FFFFFF',
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  statCard: {
    width: '48%',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  statLabel: {
    color: colors.textSecondary,
    fontSize: 12,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 10,
    marginTop: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    marginTop: 15,
  },
  seeAllLink: {
    color: colors.primary,
    fontWeight: 'bold',
    fontSize: 14,
  },
  chartCard: {
    padding: 8,
    alignItems: 'center',
    marginBottom: 10,
  },
  chart: {
    borderRadius: 16,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 30,
    marginTop: 10,
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 10,
  },
  emptySubtext: {
    color: colors.textSecondary,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 4,
  },
  expenseItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
    borderRadius: 14,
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
    flex: 1,
    marginRight: 8,
  },
  categoryIconContainer: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: colors.primary + '1A',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  expenseName: {
    fontSize: 15,
    fontWeight: '600',
  },
  expenseMeta: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  expenseAmount: {
    color: colors.danger,
    fontSize: 15,
    fontWeight: 'bold',
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    backgroundColor: colors.primary,
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 6,
  },
  textDark: {
    color: '#FFFFFF',
  },
  textLight: {
    color: '#111827',
  },
});
