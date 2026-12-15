import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import api from '../api/client';
import { money } from '../lib/format';

const DEFAULTS = {
  platformName: 'ClipBook',
  currency: 'PKR',
  bookingWindowDays: 30,
  cancellationCutoffHours: 2,
  minBookingNoticeMinutes: 30,
  allowBarberRegistration: true,
  allowCustomerRegistration: true,
  lastBookableDate: null,
};

const SettingsContext = createContext({ settings: DEFAULTS, formatMoney: (n) => money(n) });

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULTS);

  const refresh = () =>
    api
      .get('/settings/public')
      .then(({ data }) => setSettings({ ...DEFAULTS, ...data.settings }))
      .catch(() => {});

  useEffect(() => {
    refresh();
  }, []);

  const value = useMemo(
    () => ({ settings, refresh, formatMoney: (n) => money(n, settings.currency) }),
    [settings]
  );
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export const useSettings = () => useContext(SettingsContext);
