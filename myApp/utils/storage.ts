import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const memoryStore: Record<string, string> = {};

const hasWebStorage = () =>
  typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';

export const storage = {
  getItem: async (key: string) => {
    if (Platform.OS === 'web') {
      if (hasWebStorage()) {
        return window.localStorage.getItem(key);
      }

      return memoryStore[key] ?? null;
    }

    return SecureStore.getItemAsync(key);
  },
  setItem: async (key: string, value: string) => {
    if (Platform.OS === 'web') {
      if (hasWebStorage()) {
        window.localStorage.setItem(key, value);
      } else {
        memoryStore[key] = value;
      }
      return;
    }

    await SecureStore.setItemAsync(key, value);
  },
  deleteItem: async (key: string) => {
    if (Platform.OS === 'web') {
      if (hasWebStorage()) {
        window.localStorage.removeItem(key);
      } else {
        delete memoryStore[key];
      }
      return;
    }

    await SecureStore.deleteItemAsync(key);
  },
};
