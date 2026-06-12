import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { colors } from '../theme/colors';
import { useAuthStore } from '../store/authStore';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle | ViewStyle[];
  flat?: boolean;
}

export default function Card({ children, style, flat = false }: CardProps) {
  const { theme } = useAuthStore();
  const isDark = theme === 'dark';

  const cardStyle = [
    styles.card,
    isDark ? styles.cardDark : styles.cardLight,
    flat ? styles.flatCard : styles.shadowCard,
    style,
  ];

  return <View style={cardStyle}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
  },
  cardDark: {
    backgroundColor: '#1E1E24',
    borderColor: '#2D2D35',
  },
  cardLight: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E5E7EB',
  },
  flatCard: {
    shadowOpacity: 0,
    elevation: 0,
  },
  shadowCard: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
});
