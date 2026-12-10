export type AppCategory =
  | 'Comunicación'
  | 'Productividad'
  | 'Finanzas'
  | 'Multimedia'
  | 'Utilidades'
  | 'Social'
  | 'Salud'
  | 'Viajes'
  | 'Compras'
  | 'Juegos'
  | 'Sistema';

export type AndroidCategoryFlag =
  | 'CATEGORY_SOCIAL'
  | 'CATEGORY_PRODUCTIVITY'
  | 'CATEGORY_AUDIO'
  | 'CATEGORY_VIDEO'
  | 'CATEGORY_IMAGE'
  | 'CATEGORY_MAPS'
  | 'CATEGORY_NEWS'
  | 'CATEGORY_GAME'
  | 'CATEGORY_UNDEFINED';

export type LauncherTheme = 'amoled' | 'paper' | 'slate' | 'ereader';

export type DisplayMode = 'text-only' | 'monochrome-icon' | 'compact-grid';

export type FontScaleOption = 'small' | 'medium' | 'large' | 'xlarge';

export type ClockScaleOption = 'small' | 'medium' | 'large' | 'xlarge';

export type IconStyleOption = 'adapted' | 'text-only' | 'original';

export type WeatherSourceOption = 'auto' | 'ecmwf' | 'icon' | 'gfs' | 'metno';

export type LockClockStyle = 'iphone' | 'minimal' | 'editorial' | 'compact';

export type DrawerTab = 'categories' | 'az' | 'cards';

export interface CustomAppCard {
  id: string;
  title: string;
  packageNames: string[];
}

export interface LauncherApp {
  id: string;
  name: string;
  packageName: string;
  iconKey: string;
  category: AppCategory;
  autoCategory: AppCategory;
  matchReason: string;
  androidFlag: AndroidCategoryFlag;
  pinned: boolean;
  hidden: boolean;
  launchCount: number;
  lastLaunchedAt?: number;
}

export interface CategoryRule {
  category: AppCategory;
  packagePrefixes: string[];
  keywords: string[];
  androidFlags: AndroidCategoryFlag[];
  description: string;
}

export interface LauncherConfig {
  launcherName: string;
  theme: LauncherTheme;
  displayMode: DisplayMode;
  fontScale: FontScaleOption;
  clockScale: ClockScaleOption;
  iconStyle: IconStyleOption;
  dockCount: 0 | 3 | 4 | 5;
  dockPackageNames: string[];
  drawerMode: DrawerTab;
  customCards: CustomAppCard[];
  showRecents: boolean;
  showNotificationsPanel: boolean;
  showCategoryCounts: boolean;
  focusMode: boolean;
  autoSortByUsage: boolean;
  thumbSearchEnabled: boolean;
  showGreeting: boolean;
  clock24h: boolean;
  showWeather: boolean;
  weatherBesideClock: boolean;
  weatherCity: string;
  weatherUnit: 'C' | 'F';
  weatherSource: WeatherSourceOption;
  weatherAppPackage: string;
  readingWarmth: number;
  lockScreenEnabled: boolean;
  fingerprintUnlock: boolean;
  lockClockStyle: LockClockStyle;
  lockShowNotifications: boolean;
  lockShowQuickActions: boolean;
  lockMessage: string;
}
