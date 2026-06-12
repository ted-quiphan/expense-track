export const colors = {
  primary: '#6C63FF', // Vibrant Purple
  secondary: '#FF6584', // Vibrant Pink
  background: '#121212', // Dark background
  surface: '#1E1E1E', // Slightly lighter dark
  text: '#FFFFFF',
  textSecondary: '#A0A0A0',
  border: '#2C2C2C',
  success: '#00C853',
  danger: '#FF3D00',
  warning: '#FFC107',
};

export const darkTheme = {
  dark: true,
  colors: {
    primary: colors.primary,
    background: colors.background,
    card: colors.surface,
    text: colors.text,
    border: colors.border,
    notification: colors.secondary,
  },
};
