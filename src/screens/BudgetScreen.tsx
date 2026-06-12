import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Modal } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { colors } from '../theme/colors';
import { useExpenseStore } from '../store/expenseStore';
import { useAuthStore } from '../store/authStore';
import { convertCurrency, formatCurrency } from '../utils/currency';
import Card from '../components/Card';
import Input from '../components/Input';
import Button from '../components/Button';

const CATEGORIES = [
  'Food & Drinks', 'Groceries', 'Transportation', 'Fuel', 'Shopping',
  'Entertainment', 'Health', 'Education', 'Travel', 'Utilities',
  'Rent', 'Insurance', 'Subscription', 'Pets', 'Gifts', 'Electronics', 'Other'
];

export default function BudgetScreen() {
  const { budgets, expenses, loadExpenses, loadBudgets, saveBudget, removeBudget } = useExpenseStore();
  const { user, theme } = useAuthStore();
  const isFocused = useIsFocused();
  const isDark = theme === 'dark';
  const userCurrency = user?.currency || 'USD';

  // Form States
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(CATEGORIES[0]);
  const [budgetLimit, setBudgetLimit] = useState('');
  const [categoryModalVisible, setCategoryModalVisible] = useState(false);

  useEffect(() => {
    if (isFocused && user) {
      refreshData();
    }
  }, [isFocused]);

  const refreshData = async () => {
    if (!user) return;
    const now = new Date();
    await loadExpenses();
    await loadBudgets(user.id, now.getMonth() + 1, now.getFullYear());
  };

  // Calculate total spent in active month per category
  const getCategorySpent = (categoryName: string) => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    return expenses
      .filter((e) => {
        const date = new Date(e.date);
        return (
          e.category === categoryName &&
          date.getMonth() === currentMonth &&
          date.getFullYear() === currentYear &&
          e.isDeleted === 0
        );
      })
      .reduce((sum, e) => sum + convertCurrency(e.totalAmount, 'USD', userCurrency), 0);
  };

  const handleSaveBudget = async () => {
    if (!user || !budgetLimit) {
      Alert.alert('Error', 'Please enter a budget limit.');
      return;
    }

    const limitVal = parseFloat(budgetLimit);
    if (isNaN(limitVal) || limitVal <= 0) {
      Alert.alert('Error', 'Limit must be greater than zero.');
      return;
    }

    // Convert input active currency limit to Base USD for storage
    const limitUSD = convertCurrency(limitVal, userCurrency, 'USD');
    const now = new Date();

    const newBudget = {
      id: `${user.id}_${selectedCategory}_${now.getMonth() + 1}_${now.getFullYear()}`,
      userId: user.id,
      category: selectedCategory,
      budgetAmount: limitUSD,
      month: now.getMonth() + 1,
      year: now.getFullYear(),
    };

    await saveBudget(newBudget);
    setBudgetLimit('');
    setModalVisible(false);
    Alert.alert('Success', 'Budget set successfully.');
    refreshData();
  };

  const handleDeleteBudget = (id: string) => {
    Alert.alert(
      'Remove Budget Limit',
      'Are you sure you want to remove the budget for this category?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive', 
          onPress: async () => {
            await removeBudget(id);
            refreshData();
          } 
        }
      ]
    );
  };

  return (
    <View style={[styles.container, isDark ? styles.bgDark : styles.bgLight]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        
        {budgets.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Ionicons name="pie-chart-outline" size={48} color={colors.textSecondary} />
            <Text style={[styles.emptyText, isDark ? styles.textDark : styles.textLight]}>
              No Budgets Created
            </Text>
            <Text style={styles.emptySubtext}>
              Set monthly spend limits per category to manage your financial goals.
            </Text>
            <Button 
              title="Create First Budget" 
              onPress={() => setModalVisible(true)} 
              style={{ marginTop: 20, width: '70%' }}
            />
          </Card>
        ) : (
          budgets.map((budget) => {
            const spent = getCategorySpent(budget.category);
            const limit = convertCurrency(budget.budgetAmount, 'USD', userCurrency);
            const remaining = limit - spent;
            const percentage = limit > 0 ? (spent / limit) * 100 : 0;
            const isExceeded = spent > limit;

            return (
              <Card key={budget.id} style={styles.budgetCard}>
                <View style={styles.cardHeader}>
                  <View>
                    <Text style={[styles.categoryTitle, isDark ? styles.textDark : styles.textLight]}>
                      {budget.category}
                    </Text>
                    <Text style={styles.dateLabel}>Active this Month</Text>
                  </View>
                  <TouchableOpacity 
                    style={styles.deleteBtn} 
                    onPress={() => handleDeleteBudget(budget.id)}
                  >
                    <Ionicons name="trash-outline" size={18} color={colors.danger} />
                  </TouchableOpacity>
                </View>

                {/* Progress metrics */}
                <View style={styles.metricsRow}>
                  <View>
                    <Text style={styles.metricLabel}>Spent</Text>
                    <Text style={[styles.metricValue, { color: isExceeded ? colors.danger : colors.text }]}>
                      {formatCurrency(spent, userCurrency)}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'center' }}>
                    <Text style={styles.metricLabel}>Limit</Text>
                    <Text style={styles.metricValue}>{formatCurrency(limit, userCurrency)}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.metricLabel}>Remaining</Text>
                    <Text style={[styles.metricValue, { color: remaining >= 0 ? colors.success : colors.danger }]}>
                      {formatCurrency(remaining, userCurrency)}
                    </Text>
                  </View>
                </View>

                {/* Progress bar */}
                <View style={styles.progressBarBg}>
                  <View 
                    style={[
                      styles.progressBarFill, 
                      { 
                        width: `${Math.min(percentage, 100)}%`,
                        backgroundColor: isExceeded ? colors.danger : colors.primary
                      }
                    ]} 
                  />
                </View>

                <View style={styles.statusFooter}>
                  <Text style={[styles.statusText, isExceeded ? { color: colors.danger } : { color: colors.textSecondary }]}>
                    {isExceeded 
                      ? 'Spend limit exceeded!' 
                      : `${percentage.toFixed(0)}% of limit spent`
                    }
                  </Text>
                </View>
              </Card>
            );
          })
        )}

      </ScrollView>

      {/* Floating Add Button */}
      {budgets.length > 0 && (
        <TouchableOpacity style={styles.fab} onPress={() => setModalVisible(true)}>
          <Ionicons name="add" size={28} color="#FFFFFF" />
        </TouchableOpacity>
      )}

      {/* Budget Creation Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalBg}>
          <View style={[styles.modalContent, isDark ? styles.modalDark : styles.modalLight]}>
            <Text style={[styles.modalTitle, isDark ? styles.textDark : styles.textLight]}>Set Limit</Text>
            
            <Text style={[styles.formLabel, isDark ? styles.textDark : styles.textLight]}>Category</Text>
            <TouchableOpacity 
              style={[styles.dropdown, isDark ? styles.dropDark : styles.dropLight]}
              onPress={() => setCategoryModalVisible(true)}
            >
              <Text style={isDark ? styles.textDark : styles.textLight}>{selectedCategory}</Text>
              <Ionicons name="chevron-down" size={16} color={isDark ? '#FFFFFF' : '#111827'} />
            </TouchableOpacity>

            <Input 
              label={`Monthly Spend Limit (${userCurrency})`}
              placeholder="0.00"
              keyboardType="numeric"
              value={budgetLimit}
              onChangeText={setBudgetLimit}
            />

            <View style={styles.modalButtons}>
              <Button 
                title="Cancel" 
                onPress={() => setModalVisible(false)} 
                type="secondary" 
                style={{ width: '45%' }} 
              />
              <Button 
                title="Save Budget" 
                onPress={handleSaveBudget} 
                style={{ width: '50%' }} 
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Internal Category Picker Modal */}
      <Modal visible={categoryModalVisible} animationType="fade" transparent>
        <View style={styles.pickerModalBg}>
          <View style={[styles.pickerModalContent, isDark ? styles.pickerDark : styles.pickerLight]}>
            <Text style={[styles.pickerTitle, isDark ? styles.textDark : styles.textLight]}>Choose Category</Text>
            <ScrollView style={{ maxHeight: 300 }}>
              {CATEGORIES.map((c) => (
                <TouchableOpacity
                  key={c}
                  style={styles.pickerOption}
                  onPress={() => {
                    setSelectedCategory(c);
                    setCategoryModalVisible(false);
                  }}
                >
                  <Text style={[styles.pickerOptionText, isDark ? styles.textDark : styles.textLight]}>{c}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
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
  scrollContent: {
    padding: 20,
    paddingBottom: 100,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 40,
    marginTop: 40,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 15,
  },
  emptySubtext: {
    color: colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 18,
    paddingHorizontal: 12,
  },
  budgetCard: {
    marginBottom: 16,
    padding: 18,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  categoryTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  dateLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  deleteBtn: {
    padding: 6,
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  metricLabel: {
    color: colors.textSecondary,
    fontSize: 11,
    marginBottom: 4,
  },
  metricValue: {
    fontSize: 15,
    fontWeight: 'bold',
  },
  progressBarBg: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#1E1E24',
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  statusFooter: {
    alignItems: 'flex-end',
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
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
  formLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  dropdown: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    height: 48,
    marginBottom: 16,
  },
  dropDark: {
    backgroundColor: '#121212',
    borderColor: colors.border,
  },
  dropLight: {
    backgroundColor: '#F3F4F6',
    borderColor: '#E5E7EB',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  pickerModalBg: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pickerModalContent: {
    width: '80%',
    borderRadius: 16,
    padding: 20,
    maxHeight: 400,
  },
  pickerDark: {
    backgroundColor: '#1E1E24',
    borderWidth: 1,
    borderColor: colors.border,
  },
  pickerLight: {
    backgroundColor: '#FFFFFF',
  },
  pickerTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
  },
  pickerOption: {
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: colors.border,
  },
  pickerOptionText: {
    fontSize: 14,
  },
  textDark: {
    color: '#FFFFFF',
  },
  textLight: {
    color: '#111827',
  },
});
