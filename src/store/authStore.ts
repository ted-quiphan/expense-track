import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { getLocales } from 'expo-localization';
import { User, getUser, insertUser } from '../db/database';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isOfflineMode: boolean;
  isLoading: boolean;
  theme: 'light' | 'dark';
  openAiKey: string | null;
  pin: string | null;
  isBiometricsEnabled: boolean;
  language: 'vi' | 'en';
  
  initializeAuth: () => Promise<void>;
  login: (user: User) => Promise<void>;
  logout: () => Promise<void>;
  loginOffline: () => Promise<void>;
  updateProfile: (name: string, avatar: string | null, currency: string, language: string) => Promise<void>;
  setTheme: (theme: 'light' | 'dark') => Promise<void>;
  setOpenAiKey: (key: string | null) => Promise<void>;
  setSecurity: (pin: string | null, isBiometricsEnabled: boolean) => Promise<void>;
  setLanguage: (lang: 'vi' | 'en') => Promise<void>;
  setCurrency: (currency: string) => Promise<void>;
}

const SECURE_STORE_KEYS = {
  USER_ID: 'smart_expense_user_id',
  THEME: 'smart_expense_theme',
  OPENAI_KEY: 'smart_expense_openai_key',
  PIN: 'smart_expense_pin',
  BIOMETRICS: 'smart_expense_biometrics',
  LANGUAGE: 'smart_expense_language',
};

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  isOfflineMode: false,
  isLoading: true,
  theme: 'dark',
  openAiKey: null,
  pin: null,
  isBiometricsEnabled: false,
  language: 'vi',

  initializeAuth: async () => {
    set({ isLoading: true });
    try {
      // 1. Load security configs
      const pin = await SecureStore.getItemAsync(SECURE_STORE_KEYS.PIN);
      const biometricsStr = await SecureStore.getItemAsync(SECURE_STORE_KEYS.BIOMETRICS);
      const isBiometricsEnabled = biometricsStr === 'true';

      // 2. Load API key
      const openAiKey = await SecureStore.getItemAsync(SECURE_STORE_KEYS.OPENAI_KEY);

      // 3. Load theme
      const storedTheme = await SecureStore.getItemAsync(SECURE_STORE_KEYS.THEME);
      const theme = storedTheme === 'light' ? 'light' : 'dark';

      // 4. Load or Detect Language
      const storedLang = await SecureStore.getItemAsync(SECURE_STORE_KEYS.LANGUAGE);
      let activeLanguage: 'vi' | 'en' = 'vi';
      if (storedLang === 'vi' || storedLang === 'en') {
        activeLanguage = storedLang;
      } else {
        const systemLocales = getLocales();
        const primaryCode = systemLocales[0]?.languageCode;
        activeLanguage = primaryCode === 'vi' ? 'vi' : 'en';
        await SecureStore.setItemAsync(SECURE_STORE_KEYS.LANGUAGE, activeLanguage);
      }

      // 5. Check user session
      const userId = await SecureStore.getItemAsync(SECURE_STORE_KEYS.USER_ID);
      
      let user: User | null = null;
      let isAuthenticated = false;
      let isOfflineMode = false;

      if (userId) {
        if (userId === 'offline_user') {
          isOfflineMode = true;
          isAuthenticated = true;
          // Load local offline user mock
          const localUser = await getUser('offline_user');
          user = localUser || {
            id: 'offline_user',
            name: 'Offline User',
            email: 'offline@local.app',
            currency: 'VND',
            language: activeLanguage,
            createdAt: new Date().toISOString(),
          };
          activeLanguage = (user.language as 'vi' | 'en') || activeLanguage;
        } else {
          const dbUser = await getUser(userId);
          if (dbUser) {
            user = dbUser;
            isAuthenticated = true;
            activeLanguage = (user.language as 'vi' | 'en') || activeLanguage;
          }
        }
      }

      set({
        user,
        isAuthenticated,
        isOfflineMode,
        theme,
        openAiKey,
        pin,
        isBiometricsEnabled,
        language: activeLanguage,
        isLoading: false,
      });
    } catch (e) {
      console.error('Failed to initialize auth:', e);
      set({ isLoading: false });
    }
  },

  login: async (user: User) => {
    try {
      // Set defaults for new logins if not present
      const finalUser = {
        ...user,
        currency: user.currency || 'VND',
        language: user.language || get().language || 'vi',
      };
      await insertUser(finalUser);
      await SecureStore.setItemAsync(SECURE_STORE_KEYS.USER_ID, finalUser.id);
      await SecureStore.setItemAsync(SECURE_STORE_KEYS.LANGUAGE, finalUser.language);
      set({ user: finalUser, isAuthenticated: true, isOfflineMode: false, language: finalUser.language as 'vi' | 'en' });
    } catch (e) {
      console.error('Failed to login:', e);
    }
  },

  logout: async () => {
    try {
      await SecureStore.deleteItemAsync(SECURE_STORE_KEYS.USER_ID);
      // We preserve PIN/keys/language so they don't get lost on logout
      set({ user: null, isAuthenticated: false, isOfflineMode: false });
    } catch (e) {
      console.error('Failed to logout:', e);
    }
  },

  loginOffline: async () => {
    try {
      const activeLanguage = get().language;
      const offlineUser: User = {
        id: 'offline_user',
        name: 'Offline User',
        email: 'offline@local.app',
        currency: 'VND',
        language: activeLanguage,
        createdAt: new Date().toISOString(),
      };
      await insertUser(offlineUser);
      await SecureStore.setItemAsync(SECURE_STORE_KEYS.USER_ID, 'offline_user');
      await SecureStore.setItemAsync(SECURE_STORE_KEYS.LANGUAGE, activeLanguage);
      set({ user: offlineUser, isAuthenticated: true, isOfflineMode: true, language: activeLanguage });
    } catch (e) {
      console.error('Failed to skip login:', e);
    }
  },

  updateProfile: async (name: string, avatar: string | null, currency: string, language: string) => {
    const { user } = get();
    if (!user) return;

    const updatedUser = {
      ...user,
      name,
      avatar,
      currency,
      language,
    };

    try {
      await insertUser(updatedUser);
      await SecureStore.setItemAsync(SECURE_STORE_KEYS.LANGUAGE, language);
      set({ user: updatedUser, language: language as 'vi' | 'en' });
    } catch (e) {
      console.error('Failed to update profile:', e);
    }
  },

  setTheme: async (theme: 'light' | 'dark') => {
    try {
      await SecureStore.setItemAsync(SECURE_STORE_KEYS.THEME, theme);
      set({ theme });
    } catch (e) {
      console.error('Failed to save theme:', e);
    }
  },

  setOpenAiKey: async (key: string | null) => {
    try {
      if (key) {
        await SecureStore.setItemAsync(SECURE_STORE_KEYS.OPENAI_KEY, key);
      } else {
        await SecureStore.deleteItemAsync(SECURE_STORE_KEYS.OPENAI_KEY);
      }
      set({ openAiKey: key });
    } catch (e) {
      console.error('Failed to save OpenAI key:', e);
    }
  },

  setSecurity: async (pin: string | null, isBiometricsEnabled: boolean) => {
    try {
      if (pin) {
        await SecureStore.setItemAsync(SECURE_STORE_KEYS.PIN, pin);
      } else {
        await SecureStore.deleteItemAsync(SECURE_STORE_KEYS.PIN);
      }
      await SecureStore.setItemAsync(SECURE_STORE_KEYS.BIOMETRICS, String(isBiometricsEnabled));
      set({ pin, isBiometricsEnabled });
    } catch (e) {
      console.error('Failed to save security settings:', e);
    }
  },

  setLanguage: async (lang: 'vi' | 'en') => {
    try {
      await SecureStore.setItemAsync(SECURE_STORE_KEYS.LANGUAGE, lang);
      const { user } = get();
      if (user) {
        const updated = { ...user, language: lang };
        await insertUser(updated);
        set({ user: updated, language: lang });
      } else {
        set({ language: lang });
      }
    } catch (e) {
      console.error('Failed to set language:', e);
    }
  },

  setCurrency: async (curr: string) => {
    try {
      const { user } = get();
      if (user) {
        const updated = { ...user, currency: curr };
        await insertUser(updated);
        set({ user: updated });
      }
    } catch (e) {
      console.error('Failed to set currency:', e);
    }
  },
}));
