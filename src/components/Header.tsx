import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAuthStore } from '../store/authStore';
import { useExpenseStore } from '../store/expenseStore';
import { colors } from '../theme/colors';
import { useTranslation } from '../utils/i18n';

interface HeaderProps {
  title?: string;
  showProfile?: boolean;
}

export default function Header({ title, showProfile = true }: HeaderProps) {
  const { user, theme } = useAuthStore();
  const { expenses } = useExpenseStore();
  const navigation = useNavigation<any>();
  const isDark = theme === 'dark';
  const { language } = useTranslation();

  const unsyncedCount = expenses.filter(e => e.synced === 0).length;

  const getGreeting = () => {
    const hrs = new Date().getHours();
    if (language === 'vi') {
      if (hrs < 12) return 'Chào buổi sáng';
      if (hrs < 18) return 'Chào buổi chiều';
      return 'Chào buổi tối';
    }
    if (hrs < 12) return 'Good morning';
    if (hrs < 18) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <View style={[styles.container, isDark ? styles.containerDark : styles.containerLight]}>
      {showProfile && user ? (
        <View style={styles.profileSection}>
          <TouchableOpacity onPress={() => navigation.navigate('Settings')}>
            {user.avatar ? (
              <Image source={{ uri: user.avatar }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Text style={styles.avatarLetter}>
                  {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                </Text>
              </View>
            )}
          </TouchableOpacity>
          <View style={styles.textSection}>
            <Text style={[styles.greeting, isDark ? styles.textSecondaryDark : styles.textSecondaryLight]}>
              {getGreeting()}
            </Text>
            <Text style={[styles.name, isDark ? styles.textDark : styles.textLight]}>
              {user.name || 'User'}
            </Text>
          </View>
        </View>
      ) : (
        <Text style={[styles.headerTitle, isDark ? styles.textDark : styles.textLight]}>
          {title || 'Smart Expense'}
        </Text>
      )}

      <View style={styles.actions}>
        {unsyncedCount > 0 && (
          <TouchableOpacity 
            style={styles.actionBtn}
            onPress={() => navigation.navigate('Settings')}
          >
            <Ionicons name="cloud-upload-outline" size={22} color={colors.primary} />
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{unsyncedCount}</Text>
            </View>
          </TouchableOpacity>
        )}
        
        <TouchableOpacity 
          style={styles.actionBtn}
          onPress={() => navigation.navigate('Settings')}
        >
          <Ionicons 
            name="settings-outline" 
            size={22} 
            color={isDark ? colors.text : '#111827'} 
          />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  containerDark: {
    backgroundColor: '#121212',
    borderBottomColor: '#1E1E24',
  },
  containerLight: {
    backgroundColor: '#F9FAFB',
    borderBottomColor: '#E5E7EB',
  },
  profileSection: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
  },
  avatarPlaceholder: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarLetter: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 18,
  },
  textSection: {
    marginLeft: 12,
  },
  greeting: {
    fontSize: 12,
  },
  name: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  textDark: {
    color: '#FFFFFF',
  },
  textLight: {
    color: '#111827',
  },
  textSecondaryDark: {
    color: '#A0A0A0',
  },
  textSecondaryLight: {
    color: '#6B7280',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionBtn: {
    padding: 8,
    marginLeft: 8,
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    right: 2,
    top: 2,
    backgroundColor: colors.danger,
    borderRadius: 8,
    width: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
});
