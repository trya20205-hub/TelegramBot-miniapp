interface TelegramWebApp {
  initData: string;
  initDataUnsafe: {
    user?: {
      id: number;
      first_name: string;
      last_name?: string;
      username?: string;
      language_code?: string;
    };
    start_param?: string;
  };
  version: string;
  platform: string;
  colorScheme: 'light' | 'dark';
  themeParams: {
    link_color?: string;
    button_color?: string;
    button_text_color?: string;
    secondary_bg_color?: string;
    hint_color?: string;
    bg_color?: string;
    text_color?: string;
  };
  isExpanded: boolean;
  viewportHeight: number;
  viewportStableHeight: number;
  headerColor: string;
  backgroundColor: string;
  MainButton: {
    text: string;
    color: string;
    textColor: string;
    isVisible: boolean;
    isActive: boolean;
    isProgressVisible: boolean;
    setText: (text: string) => void;
    onClick: (callback: () => void) => void;
    show: () => void;
    hide: () => void;
    enable: () => void;
    disable: () => void;
    showProgress: (leaveActive?: boolean) => void;
    hideProgress: () => void;
    setParams: (params: {
      text?: string;
      color?: string;
      text_color?: string;
      is_active?: boolean;
      is_visible?: boolean;
    }) => void;
  };
  HapticFeedback: {
    impactOccurred: (style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft') => void;
    notificationOccurred: (type: 'error' | 'success' | 'warning') => void;
    selectionChanged: () => void;
  };
  ready: () => void;
  expand: () => void;
  close: () => void;
  sendData: (data: string) => void;
  openLink: (url: string) => void;
  openInvoice: (url: string, callback?: (status: string) => void) => void;
}

declare global {
  interface Window {
    Telegram?: {
      WebApp: TelegramWebApp;
    };
  }
}

export function isTelegramWebApp(): boolean {
  try {
    return typeof window !== 'undefined' && 
           typeof window.Telegram !== 'undefined' && 
           typeof window.Telegram.WebApp !== 'undefined' &&
           !!window.Telegram.WebApp;
  } catch (error) {
    console.warn('Error checking Telegram WebApp availability:', error);
    return false;
  }
}

export function getTelegramWebApp(): TelegramWebApp | null {
  try {
    if (isTelegramWebApp()) {
      return window.Telegram!.WebApp;
    }
  } catch (error) {
    console.warn('Error accessing Telegram WebApp:', error);
  }
  return null;
}

export function initTelegramWebApp(): void {
  try {
    const webApp = getTelegramWebApp();
    if (webApp) {
      webApp.ready();
      webApp.expand();
    }
  } catch (error) {
    console.warn('Error initializing Telegram WebApp:', error);
  }
}

export function getTelegramUser() {
  try {
    const webApp = getTelegramWebApp();
    return webApp?.initDataUnsafe?.user || null;
  } catch (error) {
    console.warn('Error getting Telegram user:', error);
    return null;
  }
}

export function getTelegramStartParam(): string | null {
  const webApp = getTelegramWebApp();
  return webApp?.initDataUnsafe.start_param || null;
}

export function setMainButton(
  text: string,
  onClick: () => void,
  options?: {
    color?: string;
    textColor?: string;
    isActive?: boolean;
  }
): void {
  const webApp = getTelegramWebApp();
  if (webApp) {
    webApp.MainButton.setText(text);
    webApp.MainButton.onClick(onClick);
    
    if (options) {
      webApp.MainButton.setParams({
        text,
        color: options.color,
        text_color: options.textColor,
        is_active: options.isActive ?? true,
        is_visible: true,
      });
    }
    
    webApp.MainButton.show();
  }
}

export function hideMainButton(): void {
  const webApp = getTelegramWebApp();
  if (webApp) {
    webApp.MainButton.hide();
  }
}

export function hapticFeedback(
  type: 'impact' | 'notification' | 'selection',
  style?: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft' | 'error' | 'success' | 'warning'
): void {
  const webApp = getTelegramWebApp();
  if (webApp) {
    switch (type) {
      case 'impact':
        webApp.HapticFeedback.impactOccurred(style as any || 'medium');
        break;
      case 'notification':
        webApp.HapticFeedback.notificationOccurred(style as any || 'success');
        break;
      case 'selection':
        webApp.HapticFeedback.selectionChanged();
        break;
    }
  }
}

export function shareToTelegram(text: string, url?: string): void {
  const message = url ? `${text}\n\n${url}` : text;
  const encodedMessage = encodeURIComponent(message);
  
  if (isTelegramWebApp()) {
    const webApp = getTelegramWebApp();
    webApp?.openLink(`https://t.me/share/url?text=${encodedMessage}`);
  } else {
    // Fallback for non-Telegram environments
    window.open(`https://t.me/share/url?text=${encodedMessage}`, '_blank');
  }
}

export function openTelegramLink(url: string): void {
  const webApp = getTelegramWebApp();
  if (webApp) {
    webApp.openLink(url);
  } else {
    window.open(url, '_blank');
  }
}
