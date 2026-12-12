import { useEffect, useMemo, useState } from 'react';
import { Download, Pin, X } from 'lucide-react';
import { AndroidCodeView } from './components/AndroidCodeView';
import { CategoryManagerView } from './components/CategoryManagerView';
import { PhoneSimulator } from './components/PhoneSimulator';
import { StudioConfigPanel } from './components/StudioConfigPanel';
import type { AppCategory, CustomAppCard, DrawerTab, LauncherApp, LauncherConfig } from './types/launcher';
import { generateAndroidProjectFiles } from './utils/androidExport';
import {
  ALL_CATEGORIES,
  classifyApp,
  createInitialApps,
  inferIconKey,
  parseAdbOrAppList,
} from './utils/categorizer';
import { createZipBlob } from './utils/zipBuilder';

type ActiveTab = 'simulator' | 'categories' | 'code';

const STORAGE_APPS_KEY = 'kanso_launcher_apps_v1';
const STORAGE_CONFIG_KEY = 'kanso_launcher_config_v1';
const STORAGE_NO_DEFAULT_PINS_KEY = 'senda_no_default_pins_v1';

const LEGACY_DEFAULT_PINNED_PKGS = new Set([
  'com.google.android.dialer',
  'com.whatsapp',
  'notion.id',
  'com.google.android.calendar',
  'com.spotify.music',
  'com.android.camera2',
]);

const DEFAULT_CONFIG: LauncherConfig = {
  launcherName: 'Senda Launcher',
  theme: 'amoled',
  displayMode: 'monochrome-icon',
  fontScale: 'large',
  clockScale: 'medium',
  iconStyle: 'adapted',
  dockCount: 4,
  dockPackageNames: [
    'com.google.android.dialer',
    'com.whatsapp',
    'com.spotify.music',
    'com.android.camera2',
  ],
  drawerMode: 'categories',
  customCards: [],
  showRecents: true,
  showNotificationsPanel: true,
  showCategoryCounts: true,
  focusMode: false,
  autoSortByUsage: true,
  thumbSearchEnabled: true,
  showGreeting: false,
  clock24h: true,
  showWeather: true,
  weatherBesideClock: false,
  weatherCity: 'Buenos Aires',
  weatherUnit: 'C',
  weatherSource: 'auto',
  weatherAppPackage: 'de.wetteronline.wetterapp',
  readingWarmth: 45,
  lockScreenEnabled: false,
  fingerprintUnlock: false,
  lockClockStyle: 'iphone',
  lockShowNotifications: true,
  lockShowQuickActions: true,
  lockMessage: 'Menos pantalla, más foco',
};

function sanitizeConfig(raw: unknown): LauncherConfig {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return DEFAULT_CONFIG;
  }
  const c = raw as Partial<LauncherConfig>;
  const validThemes = ['amoled', 'paper', 'slate', 'ereader'] as const;
  const validDisplayModes = ['text-only', 'monochrome-icon', 'compact-grid'] as const;
  const validFontScales = ['small', 'medium', 'large', 'xlarge'] as const;
  const validClockScales = ['small', 'medium', 'large', 'xlarge'] as const;
  const validIconStyles = ['adapted', 'text-only', 'original'] as const;
  const validDockCounts = [0, 3, 4, 5] as const;
  const validDrawerModes = ['categories', 'az', 'cards'] as const;
  const validWeatherSources = ['auto', 'ecmwf', 'icon', 'gfs', 'metno'] as const;
  const validLockStyles = ['iphone', 'minimal', 'editorial', 'compact'] as const;

  const sanitizedCards: CustomAppCard[] = Array.isArray(c.customCards)
    ? c.customCards
        .filter(
          (card): card is CustomAppCard =>
            Boolean(card) &&
            typeof card.id === 'string' &&
            typeof card.title === 'string' &&
            Array.isArray(card.packageNames)
        )
        .map((card) => ({
          id: card.id,
          title: card.title,
          packageNames: card.packageNames.filter((p): p is string => typeof p === 'string'),
        }))
    : DEFAULT_CONFIG.customCards;

  return {
    ...DEFAULT_CONFIG,
    ...c,
    launcherName: typeof c.launcherName === 'string' ? c.launcherName : DEFAULT_CONFIG.launcherName,
    theme: validThemes.includes(c.theme as LauncherConfig['theme']) ? (c.theme as LauncherConfig['theme']) : DEFAULT_CONFIG.theme,
    displayMode: validDisplayModes.includes(c.displayMode as LauncherConfig['displayMode']) ? (c.displayMode as LauncherConfig['displayMode']) : DEFAULT_CONFIG.displayMode,
    fontScale: validFontScales.includes(c.fontScale as LauncherConfig['fontScale']) ? (c.fontScale as LauncherConfig['fontScale']) : DEFAULT_CONFIG.fontScale,
    clockScale: validClockScales.includes(c.clockScale as LauncherConfig['clockScale']) ? (c.clockScale as LauncherConfig['clockScale']) : DEFAULT_CONFIG.clockScale,
    iconStyle: validIconStyles.includes(c.iconStyle as LauncherConfig['iconStyle']) ? (c.iconStyle as LauncherConfig['iconStyle']) : DEFAULT_CONFIG.iconStyle,
    dockCount: validDockCounts.includes(c.dockCount as LauncherConfig['dockCount']) ? (c.dockCount as LauncherConfig['dockCount']) : DEFAULT_CONFIG.dockCount,
    dockPackageNames: Array.isArray(c.dockPackageNames) ? c.dockPackageNames.filter((p): p is string => typeof p === 'string') : DEFAULT_CONFIG.dockPackageNames,
    drawerMode: validDrawerModes.includes(c.drawerMode as DrawerTab) ? (c.drawerMode as DrawerTab) : DEFAULT_CONFIG.drawerMode,
    customCards: sanitizedCards,
    weatherCity: typeof c.weatherCity === 'string' ? c.weatherCity : DEFAULT_CONFIG.weatherCity,
    weatherUnit: c.weatherUnit === 'F' ? 'F' : 'C',
    weatherSource: validWeatherSources.includes(c.weatherSource as LauncherConfig['weatherSource']) ? (c.weatherSource as LauncherConfig['weatherSource']) : DEFAULT_CONFIG.weatherSource,
    weatherAppPackage: typeof c.weatherAppPackage === 'string' ? c.weatherAppPackage : DEFAULT_CONFIG.weatherAppPackage,
    readingWarmth: typeof c.readingWarmth === 'number' && Number.isFinite(c.readingWarmth) ? Math.min(100, Math.max(0, c.readingWarmth)) : DEFAULT_CONFIG.readingWarmth,
    lockClockStyle: validLockStyles.includes(c.lockClockStyle as LauncherConfig['lockClockStyle']) ? (c.lockClockStyle as LauncherConfig['lockClockStyle']) : DEFAULT_CONFIG.lockClockStyle,
    lockMessage: typeof c.lockMessage === 'string' ? c.lockMessage : DEFAULT_CONFIG.lockMessage,
  };
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('simulator');

  const [apps, setApps] = useState<LauncherApp[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_APPS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const valid = parsed.filter(
            (a): a is LauncherApp =>
              Boolean(a) &&
              typeof a.id === 'string' &&
              typeof a.name === 'string' &&
              typeof a.packageName === 'string' &&
              typeof a.category === 'string'
          );
          if (valid.length > 0) {
            const migrated = localStorage.getItem(STORAGE_NO_DEFAULT_PINS_KEY) === '1';
            if (!migrated) {
              localStorage.setItem(STORAGE_NO_DEFAULT_PINS_KEY, '1');
              const pinnedOnes = valid.filter((a) => a.pinned);
              if (
                pinnedOnes.length > 0 &&
                pinnedOnes.every((a) => LEGACY_DEFAULT_PINNED_PKGS.has(a.packageName))
              ) {
                return valid.map((a) => (a.pinned ? { ...a, pinned: false } : a));
              }
            }
            return valid;
          }
        }
      }
      localStorage.setItem(STORAGE_NO_DEFAULT_PINS_KEY, '1');
    } catch {
      // ignore storage errors
    }
    return createInitialApps();
  });

  const [config, setConfig] = useState<LauncherConfig>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_CONFIG_KEY);
      if (saved) {
        return sanitizeConfig(JSON.parse(saved));
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_CONFIG;
  });

  const [editingAppId, setEditingAppId] = useState<string | null>(null);
  const [previousTheme, setPreviousTheme] = useState<'amoled' | 'paper' | 'slate'>('amoled');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_APPS_KEY, JSON.stringify(apps));
    } catch {
      // ignore
    }
  }, [apps]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(config));
    } catch {
      // ignore
    }
  }, [config]);

  const editingApp = useMemo(
    () => apps.find((a) => a.id === editingAppId) ?? null,
    [apps, editingAppId]
  );

  const stats = useMemo(() => {
    const visible = apps.filter(
      (a) => !a.hidden && !(config.focusMode && (a.category === 'Social' || a.category === 'Juegos'))
    );
    const categories = new Set(visible.map((a) => a.category)).size;
    const pinned = visible.filter((a) => a.pinned).length;
    return {
      total: visible.length,
      categories,
      pinned,
    };
  }, [apps, config.focusMode]);

  const handleLaunchApp = (launched: LauncherApp) => {
    setApps((prev) =>
      prev.map((a) =>
        a.id === launched.id
          ? { ...a, launchCount: a.launchCount + 1, lastLaunchedAt: Date.now() }
          : a
      )
    );
  };

  const handleAddQuickApp = (name: string, packageInput: string) => {
    const pkg =
      packageInput ||
      `com.app.${name.toLowerCase().replace(/[^a-z0-9]+/g, '')}`;
    const { category, reason } = classifyApp(name, pkg);
    const nextApp: LauncherApp = {
      id: `custom-${Date.now()}`,
      name,
      packageName: pkg,
      iconKey: inferIconKey(category),
      category,
      autoCategory: category,
      matchReason: reason,
      androidFlag: 'CATEGORY_UNDEFINED',
      pinned: false,
      hidden: false,
      launchCount: 1,
    };
    setApps((prev) => [nextApp, ...prev]);
    setEditingAppId(nextApp.id);
  };

  const handleChangeAppCategory = (id: string, category: AppCategory) => {
    setApps((prev) =>
      prev.map((a) => (a.id === id ? { ...a, category } : a))
    );
  };

  const handleTogglePin = (id: string) => {
    setApps((prev) =>
      prev.map((a) => (a.id === id ? { ...a, pinned: !a.pinned } : a))
    );
  };

  const handleClearPins = () => {
    setApps((prev) => prev.map((a) => (a.pinned ? { ...a, pinned: false } : a)));
  };

  const handleToggleHidden = (id: string) => {
    setApps((prev) =>
      prev.map((a) => (a.id === id ? { ...a, hidden: !a.hidden } : a))
    );
  };

  const handleResetCategoryOverrides = () => {
    setApps((prev) =>
      prev.map((a) => ({ ...a, category: a.autoCategory }))
    );
  };

  const handleImportPackages = (rawText: string): number => {
    const imported = parseAdbOrAppList(rawText);
    let addedCount = 0;
    setApps((prev) => {
      const existingPkgs = new Set(prev.map((a) => a.packageName.toLowerCase()));
      const fresh = imported.filter((item) => {
        const key = item.packageName.toLowerCase();
        if (existingPkgs.has(key)) return false;
        existingPkgs.add(key);
        return true;
      });
      addedCount = fresh.length;
      return [...fresh, ...prev];
    });
    return addedCount;
  };

  const handleChangeConfig = (next: LauncherConfig) => {
    if (next.theme !== 'ereader') {
      setPreviousTheme(next.theme);
    }
    setConfig(next);
  };

  const handleQuickToggleEReader = () => {
    if (config.theme === 'ereader') {
      setConfig({ ...config, theme: previousTheme });
    } else {
      setPreviousTheme(config.theme === 'paper' || config.theme === 'slate' ? config.theme : 'amoled');
      setConfig({ ...config, theme: 'ereader' });
    }
  };

  const handleResetAll = () => {
    setApps(createInitialApps());
    setConfig(DEFAULT_CONFIG);
    setEditingAppId(null);
  };

  const handleDownloadZip = () => {
    const files = generateAndroidProjectFiles(config, apps);
    const slug =
      (config.launcherName.trim() || 'Senda Launcher')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'senda-launcher';
    const blob = createZipBlob(
      files.map((f) => ({ path: `${slug}/${f.path}`, content: f.content }))
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${slug}-android.zip`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F6F3] text-zinc-900">
      {/* 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#F6F6F3]/90 backdrop-blur-md border-b border-zinc-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('simulator')}
            className="text-lg font-bold tracking-tight text-zinc-900 whitespace-nowrap shrink-0 text-left"
          >
            {config.launcherName.trim() || 'Senda Launcher'}
          </button>

          {/* Zone 2: Clean single-line text nav links */}
          <nav className="flex items-center gap-6 sm:gap-8 text-sm font-medium overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab('simulator')}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors ${
                activeTab === 'simulator'
                  ? 'text-zinc-900 underline underline-offset-8 decoration-2'
                  : 'text-zinc-500 hover:text-zinc-900'
              }`}
            >
              Simulador
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('categories')}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors ${
                activeTab === 'categories'
                  ? 'text-zinc-900 underline underline-offset-8 decoration-2'
                  : 'text-zinc-500 hover:text-zinc-900'
              }`}
            >
              Categorías
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('code')}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors ${
                activeTab === 'code'
                  ? 'text-zinc-900 underline underline-offset-8 decoration-2'
                  : 'text-zinc-500 hover:text-zinc-900'
              }`}
            >
              Código Android
            </button>
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="shrink-0 hidden sm:block">
            <button
              type="button"
              onClick={handleDownloadZip}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-zinc-900 text-white rounded-lg hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Descargar Proyecto</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-8 sm:py-10">
        {activeTab === 'simulator' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Left studio column */}
            <div className="lg:col-span-5 space-y-8">
              <div className="space-y-3">
                <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 text-balance leading-[1.15]">
                  Launcher Android minimalista con autoclasificación
                </h1>
                <p className="text-sm text-zinc-600 leading-relaxed max-w-md">
                  Prueba la experiencia táctil en tiempo real, ajusta la densidad visual y exporta el código nativo en Kotlin y Jetpack Compose listo para Android Studio.
                </p>
                <div className="flex items-center gap-2 text-xs text-zinc-500 tabular-nums pt-1">
                  <span>{stats.total} apps visibles</span>
                  <span aria-hidden="true">·</span>
                  <span>{stats.categories} categorías activas</span>
                  <span aria-hidden="true">·</span>
                  <span>{stats.pinned} fijadas</span>
                </div>
              </div>

              <div className="bg-white border border-zinc-200 rounded-2xl p-6">
                <StudioConfigPanel
                  config={config}
                  onChangeConfig={handleChangeConfig}
                  onAddQuickApp={handleAddQuickApp}
                  onResetAll={handleResetAll}
                />
              </div>
            </div>

            {/* Right interactive Android phone preview */}
            <div className="lg:col-span-7 flex flex-col items-center lg:items-center gap-6">
              <PhoneSimulator
                apps={apps}
                config={config}
                onQuickToggleEReader={handleQuickToggleEReader}
                onChangeConfig={handleChangeConfig}
                onTogglePin={handleTogglePin}
                onClearPins={handleClearPins}
                onLaunchApp={handleLaunchApp}
                onSelectAppForEdit={(app) => setEditingAppId(app.id)}
              />

              {/* Contextual quick editor when an app is selected from simulator or added */}
              {editingApp && (
                <div className="w-full max-w-[364px] bg-white border border-zinc-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-zinc-900 truncate">
                        {editingApp.name}
                      </div>
                      <div className="text-[11px] font-mono text-zinc-500 truncate">
                        {editingApp.packageName}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingAppId(null)}
                      aria-label="Cerrar editor rápido"
                      className="text-zinc-400 hover:text-zinc-900 p-1"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="text-xs text-zinc-500">
                    Regla detectada: <span className="text-zinc-800">{editingApp.matchReason}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      aria-label="Cambiar categoría"
                      value={editingApp.category}
                      onChange={(e) =>
                        handleChangeAppCategory(
                          editingApp.id,
                          e.target.value as AppCategory
                        )
                      }
                      className="flex-1 text-xs font-medium bg-[#F9F9F7] border border-zinc-200 rounded-lg px-2.5 py-2 outline-none focus:border-zinc-900"
                    >
                      {ALL_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => handleTogglePin(editingApp.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors ${
                        editingApp.pinned
                          ? 'bg-zinc-900 text-white border-zinc-900'
                          : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-300'
                      }`}
                    >
                      <Pin className="w-3.5 h-3.5" />
                      <span>{editingApp.pinned ? 'Fijada' : 'Fijar'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'categories' && (
          <CategoryManagerView
            apps={apps}
            onChangeAppCategory={handleChangeAppCategory}
            onTogglePin={handleTogglePin}
            onToggleHidden={handleToggleHidden}
            onResetCategoryOverrides={handleResetCategoryOverrides}
            onImportPackages={handleImportPackages}
          />
        )}

        {activeTab === 'code' && (
          <AndroidCodeView
            config={config}
            apps={apps}
            onDownloadZip={handleDownloadZip}
          />
        )}
      </main>
    </div>
  );
}
