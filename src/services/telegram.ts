import { AppLanguage } from '../types/incubator';

interface TelegramUser {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
  language_code?: string;
  photo_url?: string;
}

interface TelegramSafeAreaInsets {
  top?: number;
  bottom?: number;
  left?: number;
  right?: number;
}

interface TelegramWebApp {
  initDataUnsafe?: {
    user?: TelegramUser;
    start_param?: string;
  };
  platform?: string;
  version?: string;
  viewportStableHeight?: number;
  viewportHeight?: number;
  safeAreaInset?: TelegramSafeAreaInsets;
  contentSafeAreaInset?: TelegramSafeAreaInsets;
  ready?: () => void;
  expand?: () => void;
  disableVerticalSwipes?: () => void;
  enableClosingConfirmation?: () => void;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  setBottomBarColor?: (color: string) => void;
  openTelegramLink?: (url: string) => void;
  onEvent?: (eventType: string, callback: () => void) => void;
  offEvent?: (eventType: string, callback: () => void) => void;
  HapticFeedback?: {
    impactOccurred?: (style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft') => void;
    notificationOccurred?: (type: 'error' | 'success' | 'warning') => void;
    selectionChanged?: () => void;
  };
}

function getWebApp(): TelegramWebApp | null {
  if (typeof window === 'undefined') return null;
  const tg = (window as unknown as { Telegram?: { WebApp?: TelegramWebApp } }).Telegram?.WebApp;
  return tg || null;
}

function applyTelegramCssMetrics(tg: TelegramWebApp) {
  const root = document.documentElement;
  if (!root) return;

  const stableH = tg.viewportStableHeight || tg.viewportHeight;
  if (typeof stableH === 'number' && stableH > 200) {
    root.style.setProperty('--tg-viewport-stable-height', `${stableH}px`);
  }

  const safeTop = (tg.safeAreaInset?.top || 0) + (tg.contentSafeAreaInset?.top || 0);
  const safeBottom = Math.max(
    tg.safeAreaInset?.bottom || 0,
    tg.contentSafeAreaInset?.bottom || 0
  );

  root.style.setProperty('--tg-safe-top', `${safeTop}px`);
  root.style.setProperty('--tg-safe-bottom', `${safeBottom}px`);
}

export function initTelegramMiniApp(): () => void {
  const tg = getWebApp();
  if (!tg) return () => {};

  try {
    tg.ready?.();
    tg.expand?.();
    tg.disableVerticalSwipes?.();
    tg.setHeaderColor?.('#080F1B');
    tg.setBackgroundColor?.('#080F1B');
    tg.setBottomBarColor?.('#080F1B');
    applyTelegramCssMetrics(tg);
  } catch {
    // Ignore unsupported method calls in older Telegram clients
  }

  const sync = () => {
    try {
      applyTelegramCssMetrics(tg);
    } catch {
      // Ignore
    }
  };

  try {
    tg.onEvent?.('viewportChanged', sync);
    tg.onEvent?.('safeAreaChanged', sync);
    tg.onEvent?.('contentSafeAreaChanged', sync);
  } catch {
    // Ignore
  }

  return () => {
    try {
      tg.offEvent?.('viewportChanged', sync);
      tg.offEvent?.('safeAreaChanged', sync);
      tg.offEvent?.('contentSafeAreaChanged', sync);
    } catch {
      // Ignore
    }
  };
}

export function getTelegramUserSeed(): {
  id: string;
  name: string;
  username: string;
  photoUrl?: string;
  language?: AppLanguage;
} | null {
  const tg = getWebApp();
  const u = tg?.initDataUnsafe?.user;
  if (!u || !u.id) return null;

  const fullName = [u.first_name, u.last_name].filter(Boolean).join(' ').trim();
  return {
    id: `TG-${u.id}`,
    name: fullName || u.username || `Collector ${u.id}`,
    username: u.username ? `@${u.username.replace(/^@/, '')}` : `@tg_${u.id}`,
    photoUrl: u.photo_url || undefined,
    language: u.language_code?.toLowerCase().startsWith('ru')
      ? 'ru'
      : u.language_code
      ? 'en'
      : undefined,
  };
}

export function hapticImpact(
  style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft' = 'light'
): void {
  try {
    getWebApp()?.HapticFeedback?.impactOccurred?.(style);
  } catch {
    // Ignore
  }
}

export function hapticNotification(type: 'error' | 'success' | 'warning'): void {
  try {
    getWebApp()?.HapticFeedback?.notificationOccurred?.(type);
  } catch {
    // Ignore
  }
}

export function hapticSelection(): void {
  try {
    getWebApp()?.HapticFeedback?.selectionChanged?.();
  } catch {
    // Ignore
  }
}

export function openTelegramShare(shareUrl: string, shareText: string): boolean {
  const fullUrl = `https://t.me/share/url?url=${encodeURIComponent(
    shareUrl
  )}&text=${encodeURIComponent(shareText)}`;
  const tg = getWebApp();
  if (tg?.openTelegramLink) {
    try {
      tg.openTelegramLink(fullUrl);
      return true;
    } catch {
      // Fall through to link anchor
    }
  }
  return false;
}
