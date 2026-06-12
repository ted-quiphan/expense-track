import * as SecureStore from 'expo-secure-store';

export interface CurrencyConfig {
  code: string;
  symbol: string;
  name: string;
  rateToUSD: number; // 1 USD = rate units of this currency
  locale: string;
}

export const CURRENCIES: Record<string, CurrencyConfig> = {
  USD: { code: 'USD', symbol: '$', name: 'US Dollar', rateToUSD: 1.0, locale: 'en-US' },
  EUR: { code: 'EUR', symbol: '€', name: 'Euro', rateToUSD: 0.92, locale: 'de-DE' },
  GBP: { code: 'GBP', symbol: '£', name: 'British Pound', rateToUSD: 0.78, locale: 'en-GB' },
  JPY: { code: 'JPY', symbol: '¥', name: 'Japanese Yen', rateToUSD: 156.0, locale: 'ja-JP' },
  AUD: { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', rateToUSD: 1.51, locale: 'en-AU' },
  CAD: { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar', rateToUSD: 1.37, locale: 'en-CA' },
  VND: { code: 'VND', symbol: '₫', name: 'Vietnamese Dong', rateToUSD: 25400.0, locale: 'vi-VN' },
};

const RATES_STORE_KEY = 'smart_expense_exchange_rates';

/**
 * Fetches real-time exchange rates from API, falling back to cache or static rates on failure.
 */
export const fetchExchangeRates = async (): Promise<void> => {
  try {
    const response = await fetch('https://open.er-api.com/v6/latest/USD');
    if (!response.ok) throw new Error('Failed to fetch exchange rates');
    const data = await response.json();
    if (data && data.rates) {
      const rates = data.rates;
      // Update our configuration
      Object.keys(CURRENCIES).forEach((code) => {
        if (rates[code] && code !== 'USD') {
          CURRENCIES[code].rateToUSD = rates[code];
        }
      });
      // Cache the fetched rates
      await SecureStore.setItemAsync(RATES_STORE_KEY, JSON.stringify(rates));
      console.log('Real-time exchange rates successfully updated.');
    }
  } catch (e) {
    console.warn('Could not fetch live exchange rates, attempting to load cache:', e);
    try {
      const cachedStr = await SecureStore.getItemAsync(RATES_STORE_KEY);
      if (cachedStr) {
        const rates = JSON.parse(cachedStr);
        Object.keys(CURRENCIES).forEach((code) => {
          if (rates[code] && code !== 'USD') {
            CURRENCIES[code].rateToUSD = rates[code];
          }
        });
      }
    } catch (err) {
      console.error('Failed to load cached exchange rates:', err);
    }
  }
};

/**
 * Converts an amount from one currency to another using active exchange rates.
 */
export const convertCurrency = (amount: number, fromCode: string, toCode: string): number => {
  const from = CURRENCIES[fromCode] || CURRENCIES.USD;
  const to = CURRENCIES[toCode] || CURRENCIES.USD;
  
  // Convert from input currency to base currency (USD)
  const amountInUSD = amount / from.rateToUSD;
  
  // Convert from base currency (USD) to target currency
  return amountInUSD * to.rateToUSD;
};

/**
 * Formats a currency amount nicely using locale-based rules and Vietnamese standards.
 */
export const formatCurrency = (amount: number, currencyCode: string): string => {
  const currency = CURRENCIES[currencyCode] || CURRENCIES.USD;
  
  // Enforce standard Vietnamese formatting: dot grouping, space, ₫
  if (currency.code === 'VND') {
    const rounded = Math.round(amount);
    const formatted = rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return `${formatted} ₫`;
  }
  
  try {
    let formatted = new Intl.NumberFormat(currency.locale, {
      style: 'currency',
      currency: currency.code,
      minimumFractionDigits: currency.code === 'JPY' ? 0 : 2,
      maximumFractionDigits: currency.code === 'JPY' ? 0 : 2,
    }).format(amount);
    // Replace non-breaking spaces with standard space
    return formatted.replace(/\u00A0/g, ' ');
  } catch (e) {
    // Fallback if Intl is not supported
    const decimals = currency.code === 'JPY' ? 0 : 2;
    return `${currency.symbol}${amount.toFixed(decimals)}`;
  }
};
