import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Battery,
  BookOpen,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSun,
  Fingerprint,
  Grid,
  Home,
  Lock,
  Phone,
  Pin,
  Plus,
  RotateCw,
  Search,
  Settings,
  Snowflake,
  Sun,
  Trash2,
  Unlock,
  Wifi,
  Wind,
  X,
} from 'lucide-react';
import type {
  AppCategory,
  ClockScaleOption,
  CustomAppCard,
  DrawerTab,
  FontScaleOption,
  IconStyleOption,
  LauncherApp,
  LauncherConfig,
  LauncherTheme,
  LockClockStyle,
} from '../types/launcher';
import { ALL_CATEGORIES } from '../utils/categorizer';
import { AppIconGlyph } from './AppIconGlyph';

interface PhoneSimulatorProps {
  apps: LauncherApp[];
  config: LauncherConfig;
  isLocked: boolean;
  onToggleLock: () => void;
  onQuickToggleEReader: () => void;
  onChangeConfig: (next: LauncherConfig) => void;
  onTogglePin: (id: string) => void;
  onLaunchApp: (app: LauncherApp) => void;
  onSelectAppForEdit?: (app: LauncherApp) => void;
}

const CATEGORY_ACCENT_MAP: Record<AppCategory, string> = {
  Comunicación: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  Productividad: 'bg-blue-500/15 text-blue-600 dark:text-blue-400',
  Finanzas: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
  Multimedia: 'bg-rose-500/15 text-rose-600 dark:text-rose-400',
  Viajes: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400',
  Salud: 'bg-lime-500/15 text-lime-600 dark:text-lime-400',
  Social: 'bg-violet-500/15 text-violet-600 dark:text-violet-400',
  Compras: 'bg-orange-500/15 text-orange-600 dark:text-orange-400',
  Utilidades: 'bg-zinc-500/15 text-zinc-600 dark:text-zinc-300',
  Juegos: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400',
  Sistema: 'bg-slate-500/15 text-slate-600 dark:text-slate-300',
};

function mapWmoWeatherEs(code: number): string {
  if (code === 0) return 'Despejado';
  if (code <= 2) return 'Algo nublado';
  if (code === 3) return 'Nublado';
  if (code === 45 || code === 48) return 'Niebla';
  if (code >= 51 && code <= 57) return 'Llovizna';
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 'Lluvia';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'Nieve';
  if (code >= 95) return 'Tormenta';
  return 'Templado';
}

function WeatherConditionIcon({
  condition,
  className = 'w-4 h-4',
}: {
  condition: string;
  className?: string;
}) {
  const c = condition.toLowerCase();
  if (c.includes('tormenta')) return <CloudLightning className={className} />;
  if (c.includes('llovizna')) return <CloudDrizzle className={className} />;
  if (c.includes('lluvia')) return <CloudRain className={className} />;
  if (c.includes('nieve')) return <Snowflake className={className} />;
  if (c.includes('niebla')) return <CloudFog className={className} />;
  if (c.includes('algo nublado') || c.includes('parcial')) return <CloudSun className={className} />;
  if (c.includes('nublado')) return <Cloud className={className} />;
  if (c.includes('despejado') || c.includes('soleado')) return <Sun className={className} />;
  return <Wind className={className} />;
}

interface WeatherSnapshot {
  tempC: number;
  condition: string;
  city: string;
  feelsLikeC?: number;
  humidity?: number;
  windKmh?: number;
  pressureHpa?: number;
  tempMinC?: number;
  tempMaxC?: number;
}

interface SimNotification {
  id: string;
  appName: string;
  packageName: string;
  title: string;
  text: string;
  fullText?: string;
  time: string;
  canReply?: boolean;
  repliedText?: string;
}

const INITIAL_NOTIFICATIONS: SimNotification[] = [
  {
    id: 'n1',
    appName: 'WhatsApp',
    packageName: 'com.whatsapp',
    title: 'Sofía',
    text: '¿Nos vemos a las 17:30 en el café?',
    fullText:
      '¿Nos vemos a las 17:30 en la cafetería de siempre? Llevo las llaves de la oficina y el libro que me pediste la semana pasada.',
    time: 'ahora',
    canReply: true,
  },
  {
    id: 'n2',
    appName: 'Tiempo & Radar',
    packageName: 'de.wetteronline.wetterapp',
    title: 'Pronóstico horario',
    text: '21° · Sin lluvias en las próximas 4 h',
    fullText:
      'Temperatura actual 21°C, sensación térmica 21°C. Viento suave del noreste a 12 km/h y cielo mayormente despejado hasta la noche.',
    time: '12 min',
    canReply: false,
  },
  {
    id: 'n3',
    appName: 'Gmail',
    packageName: 'com.google.android.gm',
    title: 'Resumen semanal',
    text: 'Tu agenda para mañana está lista',
    fullText:
      'Mañana tienes 3 eventos programados:\n09:30 · Reunión de diseño\n12:00 · Revisión semanal\n16:30 · Entrega de prototipo',
    time: '35 min',
    canReply: true,
  },
];

export function PhoneSimulator({
  apps,
  config,
  isLocked,
  onToggleLock,
  onQuickToggleEReader,
  onChangeConfig,
  onTogglePin,
  onLaunchApp,
  onSelectAppForEdit,
}: PhoneSimulatorProps) {
  const [now, setNow] = useState(() => new Date());
  const [query, setQuery] = useState('');
  const [pickerQuery, setPickerQuery] = useState('');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [expandedCategory, setExpandedCategory] = useState<AppCategory | null>(null);
  const [editingCardId, setEditingCardId] = useState<string | 'new' | null>(null);
  const [cardTitleDraft, setCardTitleDraft] = useState('');
  const [cardAppsDraft, setCardAppsDraft] = useState<string[]>([]);
  const [cardSearchQuery, setCardSearchQuery] = useState('');
  const [launchedToast, setLaunchedToast] = useState<LauncherApp | null>(null);
  const [lockNoticeToast, setLockNoticeToast] = useState<string | null>(null);
  const [showAllLockNotifs, setShowAllLockNotifs] = useState(false);
  const [expandedLockNotifId, setExpandedLockNotifId] = useState<string | null>(null);
  const [replyingLockNotifId, setReplyingLockNotifId] = useState<string | null>(null);
  const [lockReplyDraft, setLockReplyDraft] = useState('');
  const [phoneSubView, setPhoneSubView] = useState<'home' | 'settings' | 'edit-pinned' | 'edit-dock' | 'swap-dock' | 'pick-weather-app'>('home');
  const [dockSlotToSwap, setDockSlotToSwap] = useState<number | null>(null);

  const drawerTab: DrawerTab = config.drawerMode ?? 'categories';
  const setDrawerTab = (nextMode: DrawerTab) => {
    setEditingCardId(null);
    setCardSearchQuery('');
    onChangeConfig({ ...config, drawerMode: nextMode });
  };
  const [notifications, setNotifications] = useState<SimNotification[]>(INITIAL_NOTIFICATIONS);
  const [weather, setWeather] = useState<WeatherSnapshot>({
    tempC: 21,
    condition: 'Despejado',
    city: (config.weatherCity ?? '').trim() || 'Buenos Aires',
    feelsLikeC: 21,
    humidity: 54,
    windKmh: 12,
    pressureHpa: 1015,
    tempMinC: 16,
    tempMaxC: 25,
  });
  const [isLandscape, setIsLandscape] = useState(false);
  const [homeDragUpPx, setHomeDragUpPx] = useState(0);
  const [draggingDockIdx, setDraggingDockIdx] = useState<number | null>(null);
  const [dockDragOffsetX, setDockDragOffsetX] = useState(0);
  const dockGridRef = useRef<HTMLDivElement | null>(null);
  const dockHoldTimerRef = useRef<number | null>(null);
  const dockLongPressedRef = useRef(false);
  const dockDidDragRef = useRef(false);
  const dockAppsRef = useRef<LauncherApp[]>([]);
  const configRef = useRef(config);
  const homeScrollRef = useRef<HTMLDivElement | null>(null);
  const homeSwipeStartYRef = useRef<number | null>(null);
  const homeDidSwipeRef = useRef(false);
  const drawerScrollRef = useRef<HTMLDivElement | null>(null);
  const drawerSwipeStartYRef = useRef<number | null>(null);
  const drawerDidSwipeRef = useRef(false);
  const lockSwipeStartYRef = useRef<number | null>(null);
  const pillSwipeStartYRef = useRef<number | null>(null);

  const LONG_SWIPE_OPEN_PX = 88;
  configRef.current = config;

  const handleHomeGesture = () => {
    if (isLocked) return;
    setPhoneSubView('home');
    setDockSlotToSwap(null);
    setIsDrawerOpen(false);
    setQuery('');
    setPickerQuery('');
    setEditingCardId(null);
    setCardSearchQuery('');
    setExpandedCategory(null);
    setHomeDragUpPx(0);
    if (homeScrollRef.current) {
      homeScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    setPickerQuery('');
  }, [phoneSubView]);

  useEffect(() => {
    if (!isDrawerOpen) {
      setEditingCardId(null);
      setCardSearchQuery('');
    }
  }, [isDrawerOpen]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!launchedToast) return;
    const t = window.setTimeout(() => setLaunchedToast(null), 1900);
    return () => window.clearTimeout(t);
  }, [launchedToast]);

  useEffect(() => {
    if (!lockNoticeToast) return;
    const t = window.setTimeout(() => setLockNoticeToast(null), 1800);
    return () => window.clearTimeout(t);
  }, [lockNoticeToast]);

  useEffect(() => {
    if (!config.showWeather) return;
    let cancelled = false;
    const cityQuery = config.weatherCity.trim() || 'Buenos Aires';
    const modelParam =
      config.weatherSource === 'ecmwf'
        ? '&models=ecmwf_ifs025'
        : config.weatherSource === 'icon'
        ? '&models=icon_seamless'
        : config.weatherSource === 'gfs'
        ? '&models=gfs_seamless'
        : config.weatherSource === 'metno'
        ? '&models=metno_seamless'
        : '';

    const fetchLiveWeather = async () => {
      try {
        const geoRes = await fetch(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityQuery)}&count=1&language=es&format=json`
        );
        const geoJson = await geoRes.json();
        const first = geoJson?.results?.[0];
        const lat = typeof first?.latitude === 'number' ? first.latitude : -34.6037;
        const lon = typeof first?.longitude === 'number' ? first.longitude : -58.3816;
        const resolvedCity = typeof first?.name === 'string' ? first.name : cityQuery;

        let wxRes = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,surface_pressure&daily=temperature_2m_max,temperature_2m_min&forecast_days=1&timezone=auto${modelParam}`
        );
        if (!wxRes.ok && modelParam) {
          wxRes = await fetch(
            `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,surface_pressure&daily=temperature_2m_max,temperature_2m_min&forecast_days=1&timezone=auto`
          );
        }
        const wxJson = await wxRes.json();
        const cur = wxJson?.current;
        const daily = wxJson?.daily;
        const tempC = Math.round(Number(cur?.temperature_2m ?? 21));
        const code = Number(cur?.weather_code ?? 0);
        const feelsLikeC =
          typeof cur?.apparent_temperature === 'number'
            ? Math.round(cur.apparent_temperature)
            : undefined;
        const humidity =
          typeof cur?.relative_humidity_2m === 'number'
            ? Math.round(cur.relative_humidity_2m)
            : undefined;
        const windKmh =
          typeof cur?.wind_speed_10m === 'number'
            ? Math.round(cur.wind_speed_10m)
            : undefined;
        const pressureHpa =
          typeof cur?.surface_pressure === 'number'
            ? Math.round(cur.surface_pressure)
            : undefined;
        const tempMinC =
          typeof daily?.temperature_2m_min?.[0] === 'number'
            ? Math.round(daily.temperature_2m_min[0])
            : undefined;
        const tempMaxC =
          typeof daily?.temperature_2m_max?.[0] === 'number'
            ? Math.round(daily.temperature_2m_max[0])
            : undefined;
        if (!cancelled) {
          setWeather({
            tempC,
            condition: mapWmoWeatherEs(code),
            city: resolvedCity,
            feelsLikeC,
            humidity,
            windKmh,
            pressureHpa,
            tempMinC,
            tempMaxC,
          });
        }
      } catch {
        if (!cancelled) {
          setWeather((prev) => ({ ...prev, city: cityQuery }));
        }
      }
    };

    const timer = window.setTimeout(fetchLiveWeather, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [config.showWeather, config.weatherCity, config.weatherSource]);

  const timeString = useMemo(() => {
    return now.toLocaleTimeString('es-ES', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: !config.clock24h,
    });
  }, [now, config.clock24h]);

  const dateString = useMemo(() => {
    const raw = now.toLocaleDateString('es-ES', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }, [now]);

  const visibleApps = useMemo(() => {
    const q = query.trim().toLowerCase();
    return apps
      .filter((app) => {
        if (app.hidden) return false;
        if (config.focusMode && (app.category === 'Social' || app.category === 'Juegos')) {
          return false;
        }
        if (!q) return true;
        return (
          app.name.toLowerCase().includes(q) ||
          app.category.toLowerCase().includes(q) ||
          app.packageName.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        if (config.autoSortByUsage && b.launchCount !== a.launchCount) {
          return b.launchCount - a.launchCount;
        }
        return a.name.localeCompare(b.name, 'es');
      });
  }, [apps, query, config.focusMode, config.autoSortByUsage]);

  const pinnedApps = useMemo(
    () => visibleApps.filter((a) => a.pinned),
    [visibleApps]
  );

  const recentApps = useMemo(() => {
    return [...visibleApps]
      .filter((a) => typeof a.lastLaunchedAt === 'number')
      .sort((a, b) => (b.lastLaunchedAt ?? 0) - (a.lastLaunchedAt ?? 0))
      .slice(0, 3);
  }, [visibleApps]);

  const dockApps = useMemo(() => {
    if (config.dockCount === 0) return [];
    const byPkg = new Map(visibleApps.map((a) => [a.packageName, a]));
    const selected: LauncherApp[] = [];
    for (const pkg of config.dockPackageNames ?? []) {
      const found = byPkg.get(pkg);
      if (found && !selected.some((s) => s.id === found.id)) {
        selected.push(found);
      }
    }
    for (const app of pinnedApps) {
      if (selected.length >= config.dockCount) break;
      if (!selected.some((s) => s.id === app.id)) {
        selected.push(app);
      }
    }
    for (const app of visibleApps) {
      if (selected.length >= config.dockCount) break;
      if (!selected.some((s) => s.id === app.id)) {
        selected.push(app);
      }
    }
    return selected.slice(0, config.dockCount);
  }, [config.dockCount, config.dockPackageNames, visibleApps, pinnedApps]);

  dockAppsRef.current = dockApps;

  const groupedByCategory = useMemo(() => {
    const map = new Map<AppCategory, LauncherApp[]>();
    for (const cat of ALL_CATEGORIES) {
      const list = visibleApps.filter((a) => a.category === cat);
      if (list.length > 0) {
        map.set(cat, list);
      }
    }
    return Array.from(map.entries());
  }, [visibleApps]);

  const pickerFilteredApps = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    return apps
      .filter((a) => {
        if (a.hidden) return false;
        if (!q) return true;
        return (
          a.name.toLowerCase().includes(q) ||
          a.category.toLowerCase().includes(q) ||
          a.packageName.toLowerCase().includes(q)
        );
      })
      .sort((a, b) =>
        a.pinned !== b.pinned ? (a.pinned ? -1 : 1) : a.name.localeCompare(b.name, 'es')
      );
  }, [apps, pickerQuery]);

  const cardPickerApps = useMemo(() => {
    const q = cardSearchQuery.trim().toLowerCase();
    const selectedSet = new Set(cardAppsDraft);
    return apps
      .filter((a) => {
        if (a.hidden) return false;
        if (!q) return true;
        return (
          a.name.toLowerCase().includes(q) ||
          a.category.toLowerCase().includes(q) ||
          a.packageName.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const aSel = selectedSet.has(a.packageName);
        const bSel = selectedSet.has(b.packageName);
        if (aSel !== bSel) return aSel ? -1 : 1;
        return a.name.localeCompare(b.name, 'es');
      });
  }, [apps, cardSearchQuery, cardAppsDraft]);

  const openNewCardEditor = () => {
    setEditingCardId('new');
    setCardTitleDraft('');
    setCardAppsDraft([]);
    setCardSearchQuery('');
  };

  const openEditCardEditor = (card: CustomAppCard) => {
    setEditingCardId(card.id);
    setCardTitleDraft(card.title);
    setCardAppsDraft([...card.packageNames]);
    setCardSearchQuery('');
  };

  const saveCardDraft = () => {
    const cleanTitle = cardTitleDraft.trim() || `Tarjeta ${(config.customCards ?? []).length + 1}`;
    const existing = config.customCards ?? [];
    const nextCards: CustomAppCard[] =
      editingCardId === 'new'
        ? [...existing, { id: `card-${Date.now()}`, title: cleanTitle, packageNames: cardAppsDraft }]
        : existing.map((c) =>
            c.id === editingCardId ? { ...c, title: cleanTitle, packageNames: cardAppsDraft } : c
          );
    onChangeConfig({ ...config, customCards: nextCards });
    setEditingCardId(null);
    setCardSearchQuery('');
  };

  const deleteCardById = (cardId: string) => {
    const nextCards = (config.customCards ?? []).filter((c) => c.id !== cardId);
    onChangeConfig({ ...config, customCards: nextCards });
    setEditingCardId(null);
    setCardSearchQuery('');
  };

  const moveCardById = (cardId: string, delta: -1 | 1) => {
    const existing = [...(config.customCards ?? [])];
    const idx = existing.findIndex((c) => c.id === cardId);
    const targetIdx = idx + delta;
    if (idx < 0 || targetIdx < 0 || targetIdx >= existing.length) return;
    const tmp = existing[idx];
    existing[idx] = existing[targetIdx];
    existing[targetIdx] = tmp;
    onChangeConfig({ ...config, customCards: existing });
  };

  const isEReader = config.theme === 'ereader';

  const fontMetrics = useMemo(() => {
    switch (config.fontScale) {
      case 'small':
        return { item: 'text-[12px]', cat: 'text-[13px]', compact: 'text-[11px]' };
      case 'medium':
        return { item: 'text-[15px]', cat: 'text-[17px]', compact: 'text-[14px]' };
      case 'large':
        return { item: 'text-[19px]', cat: 'text-[21px]', compact: 'text-[16px]' };
      case 'xlarge':
        return { item: 'text-[24px]', cat: 'text-[26px]', compact: 'text-[19px]' };
    }
  }, [config.fontScale]);

  const clockMetrics = useMemo(() => {
    const is12h = !config.clock24h;
    switch (config.clockScale ?? 'medium') {
      case 'small':
        return {
          home: 'text-[28px]',
          lock: 'text-[44px]',
          iphoneLock: is12h ? 'text-[56px]' : 'text-[92px]',
          iphoneLockLandscape: is12h ? 'text-[44px]' : 'text-[68px]',
        };
      case 'medium':
        return {
          home: 'text-[38px]',
          lock: 'text-[58px]',
          iphoneLock: is12h ? 'text-[66px]' : 'text-[112px]',
          iphoneLockLandscape: is12h ? 'text-[52px]' : 'text-[80px]',
        };
      case 'large':
        return {
          home: 'text-[48px]',
          lock: 'text-[72px]',
          iphoneLock: is12h ? 'text-[74px]' : 'text-[128px]',
          iphoneLockLandscape: is12h ? 'text-[58px]' : 'text-[90px]',
        };
      case 'xlarge':
        return {
          home: 'text-[58px]',
          lock: 'text-[84px]',
          iphoneLock: is12h ? 'text-[82px]' : 'text-[142px]',
          iphoneLockLandscape: is12h ? 'text-[64px]' : 'text-[98px]',
        };
    }
  }, [config.clockScale, config.clock24h]);

  const themeClasses = useMemo(() => {
    if (config.theme === 'ereader') {
      return {
        shell: 'bg-[#F0EEE6] text-[#1D1C18] eink-paper font-serif',
        surface: 'bg-[#EAE6D9] border-[#C9C3B2]',
        adaptedIcon: 'bg-[#E3DEC9] text-[#1D1C18] border border-[#BEB8A4]',
        muted: 'text-[#5C584C]',
        subtleBorder: 'border-[#CFC9B8]',
        hoverRow: 'hover:bg-[#E2DDD0]',
        gridTile: 'bg-[#ECE8DC] border-[#CCC6B5] hover:border-[#1D1C18]',
        toast: 'bg-[#1D1C18] text-[#F0EEE6] border-[#1D1C18]',
      };
    }
    if (config.theme === 'amoled') {
      return {
        shell: 'bg-black text-zinc-100',
        surface: 'bg-[#111113] border-zinc-800/80',
        adaptedIcon: 'bg-zinc-900 text-zinc-100 border border-zinc-800',
        muted: 'text-zinc-500',
        subtleBorder: 'border-zinc-800/80',
        hoverRow: 'hover:bg-zinc-900/80',
        gridTile: 'bg-[#0F0F12] border-zinc-800/70 hover:border-zinc-600',
        toast: 'bg-zinc-900 text-zinc-100 border-zinc-700',
      };
    }
    if (config.theme === 'paper') {
      return {
        shell: 'bg-[#F7F7F3] text-zinc-900',
        surface: 'bg-white border-zinc-200',
        adaptedIcon: 'bg-zinc-100 text-zinc-900 border border-zinc-200',
        muted: 'text-zinc-500',
        subtleBorder: 'border-zinc-200/90',
        hoverRow: 'hover:bg-zinc-200/60',
        gridTile: 'bg-white border-zinc-200 hover:border-zinc-400',
        toast: 'bg-zinc-900 text-white border-zinc-800',
      };
    }
    return {
      shell: 'bg-[#12151B] text-zinc-100',
      surface: 'bg-[#1B1F28] border-slate-700/60',
      adaptedIcon: 'bg-slate-800 text-zinc-100 border border-slate-700',
      muted: 'text-slate-400',
      subtleBorder: 'border-slate-800',
      hoverRow: 'hover:bg-slate-800/70',
      gridTile: 'bg-[#1A1E26] border-slate-800 hover:border-slate-600',
      toast: 'bg-slate-800 text-zinc-100 border-slate-700',
    };
  }, [config.theme]);

  const handleOpenApp = (app: LauncherApp) => {
    setLaunchedToast(app);
    onLaunchApp(app);
  };

  const renderStyledIcon = (app: LauncherApp, size: 'sm' | 'md' = 'sm') => {
    if (config.iconStyle === 'text-only' || (config.displayMode === 'text-only' && size === 'sm')) {
      return null;
    }
    const boxSize = size === 'md' ? 'w-10 h-10 rounded-xl' : 'w-6 h-6 rounded-md';
    const glyphSize = size === 'md' ? 'w-4 h-4' : 'w-3.5 h-3.5';

    if (config.iconStyle === 'original') {
      return (
        <span
          className={`flex items-center justify-center shrink-0 ${boxSize} ${CATEGORY_ACCENT_MAP[app.category]}`}
        >
          <AppIconGlyph iconKey={app.iconKey} className={glyphSize} />
        </span>
      );
    }

    return (
      <span
        className={`flex items-center justify-center shrink-0 ${boxSize} ${themeClasses.adaptedIcon}`}
      >
        <AppIconGlyph iconKey={app.iconKey} className={glyphSize} />
      </span>
    );
  };

  const renderAppItem = (app: LauncherApp, showCategorySubtitle = false) => {
    if (config.displayMode === 'compact-grid' && !showCategorySubtitle) {
      return (
        <button
          key={app.id}
          type="button"
          onClick={() => handleOpenApp(app)}
          className={`flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-xl border min-h-[68px] ${
            isEReader ? 'transition-none' : 'transition-colors'
          } ${themeClasses.gridTile}`}
        >
          {renderStyledIcon(app, 'sm') ?? (
            <span className="text-[11px] font-semibold opacity-70">
              {app.name.slice(0, 2).toUpperCase()}
            </span>
          )}
          <span className={`${fontMetrics.compact} font-medium truncate w-full text-center`}>
            {app.name}
          </span>
        </button>
      );
    }

    return (
      <div
        key={app.id}
        className={`group flex items-center justify-between rounded-lg px-2 py-1.5 ${
          isEReader ? 'transition-none' : 'transition-colors'
        } ${themeClasses.hoverRow}`}
      >
        <button
          type="button"
          onClick={() => handleOpenApp(app)}
          className="flex items-center gap-2.5 flex-1 text-left min-h-[28px] min-w-0"
        >
          {renderStyledIcon(app, 'sm')}
          <span className={`${fontMetrics.item} font-normal tracking-[-0.01em] truncate`}>
            {app.name}
          </span>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          {showCategorySubtitle && (
            <span className={`text-[11px] ${themeClasses.muted}`}>
              {app.category}
            </span>
          )}
          {onSelectAppForEdit && (
            <button
              type="button"
              onClick={() => onSelectAppForEdit(app)}
              title="Editar categoría"
              className={`opacity-0 group-hover:opacity-100 focus:opacity-100 text-[11px] px-1.5 py-0.5 rounded ${
                isEReader ? 'transition-none' : 'transition-opacity'
              } ${themeClasses.muted}`}
            >
              Editar
            </button>
          )}
        </div>
      </div>
    );
  };

  const toggleDockPackage = (pkg: string) => {
    const currentDock = config.dockPackageNames ?? [];
    const exists = currentDock.includes(pkg);
    let next: string[];
    if (exists) {
      next = currentDock.filter((p) => p !== pkg);
    } else {
      const limit = config.dockCount === 0 ? 4 : config.dockCount;
      next = [...currentDock, pkg].slice(-limit);
    }
    onChangeConfig({ ...config, dockPackageNames: next });
  };

  const replaceDockSlot = (slotIndex: number, newPkg: string) => {
    const limit = config.dockCount === 0 ? 4 : config.dockCount;
    const currentSlots = dockApps.map((a) => a.packageName);
    while (currentSlots.length < limit) {
      const candidate = apps.find((a) => !a.hidden && !currentSlots.includes(a.packageName));
      if (!candidate) break;
      currentSlots.push(candidate.packageName);
    }
    const existingIndex = currentSlots.indexOf(newPkg);
    if (existingIndex >= 0 && existingIndex !== slotIndex) {
      currentSlots[existingIndex] = currentSlots[slotIndex];
    }
    currentSlots[slotIndex] = newPkg;
    onChangeConfig({ ...config, dockPackageNames: currentSlots.slice(0, limit) });
    setDockSlotToSwap(null);
    setPhoneSubView('home');
  };

  const formatTemp = (celsius: number) =>
    config.weatherUnit === 'F' ? Math.round((celsius * 9) / 5 + 32) : celsius;

  const formatWeatherText = () => {
    return `${formatTemp(weather.tempC)}°${config.weatherUnit} · ${weather.condition} · ${weather.city}`;
  };

  const openWeatherTarget = () => {
    const weatherApp = apps.find((a) => a.packageName === config.weatherAppPackage);
    if (weatherApp) {
      handleOpenApp(weatherApp);
    } else {
      setPhoneSubView('settings');
    }
  };

  const startDockPointerInteraction = (
    initialIdx: number,
    downEvent: React.PointerEvent<HTMLButtonElement>
  ) => {
    if (downEvent.button !== 0 && downEvent.pointerType === 'mouse') return;
    dockLongPressedRef.current = false;
    dockDidDragRef.current = false;
    if (dockHoldTimerRef.current) {
      window.clearTimeout(dockHoldTimerRef.current);
      dockHoldTimerRef.current = null;
    }

    let currentIdx = initialIdx;
    const startX = downEvent.clientX;
    let anchorX = downEvent.clientX;
    let dragging = false;
    let didSwap = false;

    dockHoldTimerRef.current = window.setTimeout(() => {
      if (!dragging && !dockDidDragRef.current) {
        dockLongPressedRef.current = true;
        setDockSlotToSwap(currentIdx);
        setPhoneSubView('swap-dock');
      }
    }, 450);

    const onMove = (moveEvent: PointerEvent) => {
      const dxFromStart = moveEvent.clientX - startX;
      if (!dragging && Math.abs(dxFromStart) > 8) {
        dragging = true;
        dockDidDragRef.current = true;
        if (dockHoldTimerRef.current) {
          window.clearTimeout(dockHoldTimerRef.current);
          dockHoldTimerRef.current = null;
        }
        setDraggingDockIdx(currentIdx);
      }

      if (!dragging) return;

      const currentDock = dockAppsRef.current;
      const count = currentDock.length;
      if (count <= 1) return;
      const gridWidth = dockGridRef.current?.getBoundingClientRect().width ?? 240;
      const slotW = Math.max(44, gridWidth / count);
      let offset = moveEvent.clientX - anchorX;

      if (offset > slotW * 0.48 && currentIdx < count - 1) {
        const order = currentDock.map((a) => a.packageName);
        const tmp = order[currentIdx];
        order[currentIdx] = order[currentIdx + 1];
        order[currentIdx + 1] = tmp;
        currentIdx += 1;
        anchorX += slotW;
        offset = moveEvent.clientX - anchorX;
        didSwap = true;
        setDraggingDockIdx(currentIdx);
        onChangeConfig({ ...configRef.current, dockPackageNames: order });
      } else if (offset < -slotW * 0.48 && currentIdx > 0) {
        const order = currentDock.map((a) => a.packageName);
        const tmp = order[currentIdx];
        order[currentIdx] = order[currentIdx - 1];
        order[currentIdx - 1] = tmp;
        currentIdx -= 1;
        anchorX -= slotW;
        offset = moveEvent.clientX - anchorX;
        didSwap = true;
        setDraggingDockIdx(currentIdx);
        onChangeConfig({ ...configRef.current, dockPackageNames: order });
      }

      const maxLeft = -currentIdx * slotW;
      const maxRight = (count - 1 - currentIdx) * slotW;
      setDockDragOffsetX(Math.max(maxLeft, Math.min(maxRight, offset)));
    };

    const cleanup = () => {
      if (dockHoldTimerRef.current) {
        window.clearTimeout(dockHoldTimerRef.current);
        dockHoldTimerRef.current = null;
      }
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', cleanup);
      window.removeEventListener('pointercancel', cleanup);
      setDraggingDockIdx(null);
      setDockDragOffsetX(0);
      if (dragging || didSwap) {
        window.setTimeout(() => {
          dockDidDragRef.current = false;
        }, 60);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', cleanup);
    window.addEventListener('pointercancel', cleanup);
  };

  const warmthOpacity = isEReader ? (config.readingWarmth / 100) * 0.24 : 0;

  return (
    <div className="flex flex-col items-center gap-3 select-none">
      {/* Realistic minimalist Android chassis (supports Portrait & Landscape Desk Station) */}
      <div
        className={`relative p-[11px] bg-zinc-900 shadow-2xl border border-zinc-800 transition-all duration-300 ${
          isLandscape
            ? 'w-full max-w-[650px] h-[344px] sm:h-[364px] rounded-[40px]'
            : 'w-[344px] sm:w-[364px] h-[712px] rounded-[44px]'
        }`}
      >
        {/* Interactive Hardware Power / Side Fingerprint Sensor Button */}
        <button
          type="button"
          onClick={onToggleLock}
          title={
            isLocked
              ? config.fingerprintUnlock
                ? 'Sensor lateral de huella (Desbloquear)'
                : 'Botón de encendido (Desbloquear)'
              : 'Botón de encendido (Bloquear)'
          }
          aria-label={
            isLocked
              ? config.fingerprintUnlock
                ? 'Desbloquear con sensor lateral de huella'
                : 'Desbloquear pantalla'
              : 'Bloquear pantalla'
          }
          className={`absolute cursor-pointer transition-all ${
            isLandscape
              ? '-top-[5px] right-28 h-[5px] w-16 rounded-t'
              : '-right-[5px] top-28 w-[5px] h-16 rounded-r'
          } ${
            isLocked && config.fingerprintUnlock
              ? 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.75)] hover:bg-emerald-300'
              : 'bg-zinc-600 hover:bg-zinc-400'
          }`}
        />
        {isLocked && config.fingerprintUnlock && !isLandscape && (
          <div className="pointer-events-none absolute -right-24 top-31 hidden sm:flex items-center gap-1 text-[10px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md shadow-xs whitespace-nowrap">
            <span>← Sensor lateral</span>
          </div>
        )}
        <div
          className={`absolute bg-zinc-700 ${
            isLandscape
              ? '-top-[3px] right-48 h-[3px] w-10 rounded-t'
              : '-right-[3px] top-48 w-[3px] h-10 rounded-r'
          }`}
        />

        {/* Screen viewport */}
        <div
          className={`relative w-full h-full overflow-hidden flex flex-col ${
            isLandscape ? 'rounded-[30px]' : 'rounded-[34px]'
          } ${
            isEReader ? 'transition-none' : 'transition-colors duration-200'
          } ${themeClasses.shell}`}
        >
          {/* Warm amber candlelight filter for E-Reader eye care */}
          {isEReader && warmthOpacity > 0 && (
            <div
              aria-hidden="true"
              className="absolute inset-0 z-30 pointer-events-none"
              style={{ backgroundColor: `rgba(217, 155, 58, ${warmthOpacity})` }}
            />
          )}

          {/* Android Status Bar */}
          <div className="relative z-10 flex items-center justify-between px-6 pt-3.5 pb-2 text-[11px] font-medium tabular-nums shrink-0">
            <span>
              {isLocked
                ? (config.launcherName.trim().split(/\s+/)[0] || 'Senda')
                : timeString}
            </span>
            <div className="w-3 h-3 rounded-full bg-zinc-950 border border-zinc-800/70" />
            <div className="flex items-center gap-2 opacity-80">
              <Wifi className="w-3.5 h-3.5" />
              <div className="flex items-center gap-1">
                <span>94%</span>
                <Battery className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>

          {isLocked ? (
            /* Interactive Minimalist Lock Screen */
            <div
              onPointerDown={(e) => {
                lockSwipeStartYRef.current = e.clientY;
              }}
              onPointerUp={(e) => {
                if (lockSwipeStartYRef.current !== null) {
                  const dy = lockSwipeStartYRef.current - e.clientY;
                  lockSwipeStartYRef.current = null;
                  if (dy >= 64) {
                    onToggleLock();
                  }
                }
              }}
              onPointerCancel={() => {
                lockSwipeStartYRef.current = null;
              }}
              className={`relative z-10 flex-1 min-h-0 flex px-6 ${
                isLandscape
                  ? 'flex-row items-center gap-6 pt-1 pb-2'
                  : 'flex-col justify-between gap-3 pt-5 pb-5'
              }`}
            >
              <div
                className={`${
                  config.lockClockStyle === 'compact'
                    ? isLandscape
                      ? 'w-[44%] shrink-0 text-left space-y-1.5'
                      : 'w-full shrink-0 text-left space-y-1.5'
                    : isLandscape
                    ? 'w-[44%] shrink-0 text-center space-y-1'
                    : 'shrink-0 text-center space-y-1'
                }`}
              >
                {config.lockClockStyle === 'iphone' ? (
                  <>
                    <div
                      className={`inline-flex flex-wrap items-center justify-center gap-1.5 text-[13px] font-medium ${themeClasses.muted}`}
                    >
                      <Lock className="w-3 h-3 shrink-0 opacity-80" />
                      <span>
                        {dateString}
                        {isEReader ? ' · Modo lectura' : ''}
                      </span>
                      {config.showWeather && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            <WeatherConditionIcon
                              condition={weather.condition}
                              className="w-3.5 h-3.5 shrink-0"
                            />
                            <span>
                              {formatTemp(weather.tempC)}°
                            </span>
                          </span>
                        </>
                      )}
                    </div>

                    <div
                      className={`${isLandscape ? 'py-2.5' : 'py-5'} flex items-center justify-center`}
                    >
                      <div
                        className={`tabular-nums leading-[0.82] whitespace-nowrap font-light tracking-[-0.02em] opacity-90 scale-y-[1.28] origin-center ${
                          isLandscape ? clockMetrics.iphoneLockLandscape : clockMetrics.iphoneLock
                        } ${isEReader ? 'font-serif' : "font-['Barlow_Condensed',sans-serif]"}`}
                      >
                        {timeString}
                      </div>
                    </div>
                  </>
                ) : config.lockClockStyle === 'minimal' ? (
                  (() => {
                    const core = timeString.split(/\s+/)[0] ?? timeString;
                    const suffix = timeString.split(/\s+/).slice(1).join(' ');
                    const [hh, mm] = core.split(':');
                    return (
                      <div className="flex flex-col items-center py-1">
                        <div className={`text-[10px] font-sans font-medium uppercase tracking-[0.18em] ${themeClasses.muted}`}>
                          {dateString}
                        </div>
                        <div className="mt-1.5 font-sans font-extralight tabular-nums tracking-[-0.03em] leading-[0.86] select-none">
                          <div className={isLandscape ? 'text-[52px]' : 'text-[72px]'}>{hh}</div>
                          {mm && (
                            <div className={`${isLandscape ? 'text-[52px]' : 'text-[72px]'} opacity-70`}>
                              {mm}
                            </div>
                          )}
                        </div>
                        {suffix && (
                          <div className={`mt-1 text-[10px] font-sans uppercase tracking-[0.16em] ${themeClasses.muted}`}>
                            {suffix}
                          </div>
                        )}
                        {config.showWeather && (
                          <div className={`mt-2 inline-flex items-center gap-1.5 text-[11px] font-sans ${themeClasses.muted}`}>
                            <WeatherConditionIcon condition={weather.condition} className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {formatTemp(weather.tempC)}°{config.weatherUnit} · {weather.condition}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })()
                ) : config.lockClockStyle === 'editorial' ? (
                  <div className="flex flex-col items-center py-1">
                    <div className={`text-[10px] font-serif font-medium uppercase tracking-[0.2em] ${themeClasses.muted}`}>
                      {dateString}
                    </div>
                    <div className={`my-2 w-12 border-t ${themeClasses.subtleBorder}`} />
                    <div
                      className={`font-serif italic font-normal tabular-nums leading-none tracking-tight ${
                        isLandscape ? 'text-[48px]' : 'text-[66px]'
                      }`}
                    >
                      {timeString}
                    </div>
                    {config.showWeather && (
                      <div className={`mt-2 inline-flex items-center gap-1.5 text-xs font-serif italic ${themeClasses.muted}`}>
                        <WeatherConditionIcon condition={weather.condition} className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {formatTemp(weather.tempC)}°{config.weatherUnit} — {weather.condition} · {weather.city}
                        </span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="w-full flex items-center justify-between gap-3 py-1">
                    <div className="min-w-0">
                      <div className="text-[36px] leading-none font-bold tracking-tight tabular-nums">
                        {timeString}
                      </div>
                      <div className={`mt-1 text-[11px] truncate ${themeClasses.muted}`}>
                        {dateString}
                        {isEReader ? ' · Lectura' : ''}
                      </div>
                    </div>
                    {config.showWeather && (
                      <div className="flex items-center gap-2 shrink-0 text-right">
                        <WeatherConditionIcon condition={weather.condition} className="w-6 h-6 opacity-90 shrink-0" />
                        <div className="leading-tight">
                          <div className="text-[17px] font-semibold tabular-nums">
                            {formatTemp(weather.tempC)}°{config.weatherUnit}
                          </div>
                          <div className={`text-[10px] ${themeClasses.muted}`}>{weather.condition}</div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {config.lockMessage.trim() && (
                  <p
                    className={`pt-2 text-xs leading-relaxed ${
                      config.lockClockStyle === 'compact' ? 'max-w-[240px]' : 'mx-auto max-w-[230px]'
                    } ${config.lockClockStyle === 'editorial' ? 'font-serif italic' : ''} ${themeClasses.muted}`}
                  >
                    {config.lockMessage}
                  </p>
                )}
              </div>

              <div className="flex-1 min-h-0 flex flex-col justify-between gap-3 w-full">
              {config.lockShowNotifications ? (
                <div className="flex-1 min-h-0 flex flex-col justify-center">
                  {notifications.length === 0 ? (
                    <div className={`text-center text-[13px] py-4 ${themeClasses.muted}`}>
                      Sin notificaciones pendientes
                    </div>
                  ) : (
                    <div className="max-h-full overflow-y-auto kanso-scroll space-y-2.5 pr-0.5">
                      <div className={`flex items-center justify-between px-1 text-[11px] ${themeClasses.muted}`}>
                        <span>Notificaciones · {notifications.length}</span>
                        <div className="flex items-center gap-3">
                          {notifications.length > 2 && (
                            <button
                              type="button"
                              onClick={() => setShowAllLockNotifs((v) => !v)}
                              className="font-medium hover:opacity-80"
                            >
                              {showAllLockNotifs ? 'Ver menos' : 'Ver todas'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setNotifications([]);
                              setExpandedLockNotifId(null);
                              setReplyingLockNotifId(null);
                              setLockReplyDraft('');
                            }}
                            className="font-medium hover:opacity-80"
                          >
                            Limpiar
                          </button>
                        </div>
                      </div>
                      {(showAllLockNotifs ? notifications : notifications.slice(0, 2)).map((n) => {
                        const isFeatured = notifications.length === 1;
                        const isExpanded = expandedLockNotifId === n.id;
                        const isReplying = replyingLockNotifId === n.id;
                        const displayBody = isExpanded ? (n.fullText ?? n.text) : n.text;
                        return (
                          <div
                            key={`lock-${n.id}`}
                            className={`w-full text-left rounded-2xl border px-3.5 py-3 space-y-1.5 transition-colors ${themeClasses.surface}`}
                          >
                            <div
                              role="button"
                              tabIndex={0}
                              onClick={() => {
                                setExpandedLockNotifId(isExpanded ? null : n.id);
                                if (isExpanded && isReplying) {
                                  setReplyingLockNotifId(null);
                                  setLockReplyDraft('');
                                }
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  setExpandedLockNotifId(isExpanded ? null : n.id);
                                }
                              }}
                              className="cursor-pointer space-y-1.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span
                                    className={`w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-semibold shrink-0 border ${themeClasses.subtleBorder}`}
                                  >
                                    {n.appName.slice(0, 1).toUpperCase()}
                                  </span>
                                  <span className={`text-[12px] font-medium truncate ${themeClasses.muted}`}>
                                    {n.appName}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <span className={`text-[11px] tabular-nums ${themeClasses.muted}`}>
                                    {n.time}
                                  </span>
                                  {isExpanded ? (
                                    <ChevronUp className={`w-3.5 h-3.5 ${themeClasses.muted}`} />
                                  ) : (
                                    <ChevronDown className={`w-3.5 h-3.5 ${themeClasses.muted}`} />
                                  )}
                                  <button
                                    type="button"
                                    aria-label={`Descartar notificación de ${n.appName}`}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setNotifications((prev) => prev.filter((item) => item.id !== n.id));
                                      if (expandedLockNotifId === n.id) setExpandedLockNotifId(null);
                                      if (replyingLockNotifId === n.id) {
                                        setReplyingLockNotifId(null);
                                        setLockReplyDraft('');
                                      }
                                    }}
                                    className={`p-0.5 rounded hover:opacity-100 opacity-70 ${themeClasses.muted}`}
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                              <div
                                className={`font-semibold leading-snug ${isExpanded ? '' : 'truncate'} ${
                                  isFeatured ? 'text-[16px]' : 'text-[15px]'
                                }`}
                              >
                                {n.title}
                              </div>
                              <div
                                className={`leading-snug whitespace-pre-line ${
                                  isExpanded ? '' : 'line-clamp-2'
                                } ${isFeatured ? 'text-[14px]' : 'text-[13px]'} ${themeClasses.muted}`}
                              >
                                {displayBody}
                              </div>
                              {n.repliedText && (
                                <div className="text-[11px] font-medium opacity-80">
                                  ✓ Tu respuesta: "{n.repliedText}"
                                </div>
                              )}
                            </div>

                            {isExpanded && (
                              <div className={`pt-2 mt-1 border-t ${themeClasses.subtleBorder} space-y-2`}>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setExpandedLockNotifId(null);
                                      setReplyingLockNotifId(null);
                                      setLockReplyDraft('');
                                      const targetApp = apps.find(
                                        (a) => a.name.toLowerCase() === n.appName.toLowerCase()
                                      );
                                      onToggleLock();
                                      if (targetApp) {
                                        handleOpenApp(targetApp);
                                      }
                                    }}
                                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium ${themeClasses.surface} ${themeClasses.hoverRow}`}
                                  >
                                    Abrir
                                  </button>
                                  {n.canReply && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setReplyingLockNotifId(isReplying ? null : n.id);
                                        setLockReplyDraft('');
                                      }}
                                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium ${
                                        isReplying ? themeClasses.toast : `${themeClasses.surface} ${themeClasses.hoverRow}`
                                      }`}
                                    >
                                      Responder
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setNotifications((prev) => prev.filter((item) => item.id !== n.id));
                                      setExpandedLockNotifId(null);
                                      setReplyingLockNotifId(null);
                                      setLockReplyDraft('');
                                    }}
                                    className={`ml-auto px-2.5 py-1 rounded-lg border text-[11px] ${themeClasses.surface} ${themeClasses.muted}`}
                                  >
                                    Descartar
                                  </button>
                                </div>

                                {isReplying && n.canReply && (
                                  <form
                                    onSubmit={(e) => {
                                      e.preventDefault();
                                      const trimmed = lockReplyDraft.trim();
                                      if (!trimmed) return;
                                      setNotifications((prev) =>
                                        prev.map((item) =>
                                          item.id === n.id ? { ...item, repliedText: trimmed } : item
                                        )
                                      );
                                      setLockReplyDraft('');
                                      setReplyingLockNotifId(null);
                                      setLockNoticeToast(`Respuesta enviada a ${n.title}`);
                                    }}
                                    className="flex items-center gap-1.5"
                                  >
                                    <input
                                      type="text"
                                      value={lockReplyDraft}
                                      onChange={(e) => setLockReplyDraft(e.target.value)}
                                      placeholder="Escribir respuesta..."
                                      className={`flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border text-xs bg-transparent outline-none ${themeClasses.surface}`}
                                    />
                                    <button
                                      type="submit"
                                      disabled={!lockReplyDraft.trim()}
                                      className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold disabled:opacity-40 ${themeClasses.toast}`}
                                    >
                                      Enviar
                                    </button>
                                  </form>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                      {!showAllLockNotifs && notifications.length > 2 && (
                        <button
                          type="button"
                          onClick={() => setShowAllLockNotifs(true)}
                          className={`w-full text-center text-[12px] font-medium py-1.5 rounded-xl border ${themeClasses.surface} ${themeClasses.muted}`}
                        >
                          {notifications.length - 2 === 1
                            ? '+ 1 notificación más'
                            : `+ ${notifications.length - 2} notificaciones más`}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex-1" />
              )}

              {lockNoticeToast && (
                <div className="shrink-0 mx-auto text-center">
                  <span
                    className={`inline-block px-3 py-1.5 rounded-lg border text-[11px] ${themeClasses.toast}`}
                  >
                    {lockNoticeToast}
                  </span>
                </div>
              )}

              <div className="space-y-3 shrink-0">
                <div className={`text-center text-[11px] ${themeClasses.muted}`}>
                  {config.fingerprintUnlock
                    ? 'Toca el sensor lateral o pulsa Huella'
                    : 'Desliza hacia arriba o pulsa Desbloquear'}
                </div>
                <div className="flex items-center justify-between gap-3">
                  {config.lockShowQuickActions ? (
                    <button
                      type="button"
                      onClick={() => setLockNoticeToast('Acceso rápido: Teléfono')}
                      aria-label="Abrir teléfono desde pantalla de bloqueo"
                      className={`w-11 h-11 rounded-full border flex items-center justify-center transition-colors ${themeClasses.surface}`}
                    >
                      <Phone className="w-4 h-4" />
                    </button>
                  ) : (
                    <div className="w-11" />
                  )}

                  <button
                    type="button"
                    onClick={onToggleLock}
                    aria-label="Desbloquear dispositivo"
                    className={`flex flex-col items-center gap-1.5 px-5 py-2.5 rounded-2xl border transition-colors ${themeClasses.surface}`}
                  >
                    {config.fingerprintUnlock ? (
                      <>
                        <Fingerprint className="w-6 h-6" />
                        <span className="text-[11px] font-medium">Huella · Desbloquear</span>
                      </>
                    ) : (
                      <>
                        <Unlock className="w-5 h-5" />
                        <span className="text-[11px] font-medium">Desbloquear</span>
                      </>
                    )}
                  </button>

                  {config.lockShowQuickActions ? (
                    <button
                      type="button"
                      onClick={() => setLockNoticeToast('Acceso rápido: Cámara')}
                      aria-label="Abrir cámara desde pantalla de bloqueo"
                      className={`w-11 h-11 rounded-full border flex items-center justify-center transition-colors ${themeClasses.surface}`}
                    >
                      <Camera className="w-4 h-4" />
                    </button>
                  ) : (
                    <div className="w-11" />
                  )}
                </div>
              </div>
              </div>
            </div>
          ) : phoneSubView === 'settings' ? (
            /* In-Phone Opciones Screen */
            <div className="relative z-10 flex-1 flex flex-col overflow-hidden px-5 pt-3 pb-4">
              <div className={`flex items-center gap-3 pb-3 border-b ${themeClasses.subtleBorder}`}>
                <button
                  type="button"
                  onClick={() => setPhoneSubView('home')}
                  aria-label="Volver al inicio"
                  className={`p-1.5 rounded-lg ${themeClasses.hoverRow}`}
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <span className="text-sm font-semibold">Opciones del launcher</span>
              </div>

              <div className="flex-1 overflow-y-auto kanso-scroll py-3 space-y-5 text-xs">
                {/* Tema */}
                <div className="space-y-2">
                  <div className={`font-medium ${themeClasses.muted}`}>Tema visual</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        ['amoled', 'Oscuro (AMOLED)'],
                        ['paper', 'Claro'],
                        ['slate', 'Pizarra'],
                        ['ereader', 'E-Reader'],
                      ] as [LauncherTheme, string][]
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onChangeConfig({ ...config, theme: id })}
                        className={`px-2.5 py-2 rounded-lg border text-left font-medium ${
                          config.theme === id ? themeClasses.toast : themeClasses.surface
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Tamaño de letra */}
                <div className="space-y-2">
                  <div className={`font-medium ${themeClasses.muted}`}>Tamaño de letra</div>
                  <div className="grid grid-cols-4 gap-1">
                    {(
                      [
                        ['small', 'Chica'],
                        ['medium', 'Normal'],
                        ['large', 'Grande'],
                        ['xlarge', 'XL'],
                      ] as [FontScaleOption, string][]
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onChangeConfig({ ...config, fontScale: id })}
                        className={`py-2 rounded-lg border font-medium ${
                          config.fontScale === id ? themeClasses.toast : themeClasses.surface
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Tamaño del reloj */}
                <div className="space-y-2">
                  <div className={`font-medium ${themeClasses.muted}`}>Tamaño del reloj</div>
                  <div className="grid grid-cols-4 gap-1">
                    {(
                      [
                        ['small', 'Chico'],
                        ['medium', 'Mediano'],
                        ['large', 'Grande'],
                        ['xlarge', 'Giga'],
                      ] as [ClockScaleOption, string][]
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onChangeConfig({ ...config, clockScale: id })}
                        className={`py-2 rounded-lg border font-medium ${
                          (config.clockScale ?? 'medium') === id ? themeClasses.toast : themeClasses.surface
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Estilo de iconos */}
                <div className="space-y-2">
                  <div className={`font-medium ${themeClasses.muted}`}>Iconos de aplicaciones</div>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        ['adapted', 'Adaptados'],
                        ['text-only', 'Sin icono'],
                        ['original', 'Originales'],
                      ] as [IconStyleOption, string][]
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onChangeConfig({ ...config, iconStyle: id })}
                        className={`py-2 rounded-lg border font-medium ${
                          config.iconStyle === id ? themeClasses.toast : themeClasses.surface
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Dock inferior */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className={`font-medium ${themeClasses.muted}`}>Dock inferior</span>
                    <button
                      type="button"
                      onClick={() => setPhoneSubView('edit-dock')}
                      className="underline underline-offset-4 font-medium"
                    >
                      Elegir apps
                    </button>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {([0, 3, 4, 5] as const).map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => onChangeConfig({ ...config, dockCount: cnt })}
                        className={`py-2 rounded-lg border font-medium ${
                          config.dockCount === cnt ? themeClasses.toast : themeClasses.surface
                        }`}
                      >
                        {cnt === 0 ? 'No' : `${cnt}`}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Editar Fijadas & Recientes */}
                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setPhoneSubView('edit-pinned')}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg border ${themeClasses.surface}`}
                  >
                    <span className="font-medium">Editar apps fijadas</span>
                    <span className={themeClasses.muted}>{pinnedApps.length} activas →</span>
                  </button>

                  <SimSwitchRow
                    label="Mostrar 3 recientes"
                    checked={config.showRecents}
                    surfaceClass={themeClasses.surface}
                    switchTheme={config.theme}
                    onChange={(next) => onChangeConfig({ ...config, showRecents: next })}
                  />

                  <SimSwitchRow
                    label="Sector de notificaciones"
                    checked={config.showNotificationsPanel}
                    surfaceClass={themeClasses.surface}
                    switchTheme={config.theme}
                    onChange={(next) =>
                      onChangeConfig({ ...config, showNotificationsPanel: next })
                    }
                  />

                  <SimSwitchRow
                    label="Clima en pantalla"
                    checked={config.showWeather}
                    surfaceClass={themeClasses.surface}
                    switchTheme={config.theme}
                    onChange={(next) => onChangeConfig({ ...config, showWeather: next })}
                  />

                  {config.showWeather && (
                    <div className="space-y-1.5">
                      <SimSwitchRow
                        label="Clima grande junto al reloj"
                        checked={Boolean(config.weatherBesideClock)}
                        surfaceClass={themeClasses.surface}
                        switchTheme={config.theme}
                        onChange={(next) =>
                          onChangeConfig({ ...config, weatherBesideClock: next })
                        }
                      />

                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={config.weatherCity}
                          onChange={(e) =>
                            onChangeConfig({ ...config, weatherCity: e.target.value })
                          }
                          placeholder="Ciudad (ej. Buenos Aires)"
                          className={`flex-1 px-2.5 py-2 rounded-lg border text-xs bg-transparent outline-none ${themeClasses.surface}`}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            onChangeConfig({
                              ...config,
                              weatherUnit: config.weatherUnit === 'C' ? 'F' : 'C',
                            })
                          }
                          className={`px-2.5 py-2 rounded-lg border font-medium ${themeClasses.surface}`}
                        >
                          °{config.weatherUnit}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPhoneSubView('pick-weather-app')}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border ${themeClasses.surface}`}
                      >
                        <span className="font-medium">App al tocar clima</span>
                        <span className={`${themeClasses.muted} truncate ml-2`}>
                          {apps.find((a) => a.packageName === config.weatherAppPackage)?.name ?? 'Tiempo & Radar'} →
                        </span>
                      </button>
                    </div>
                  )}

                  <SimSwitchRow
                    label="Pantalla de bloqueo"
                    checked={config.lockScreenEnabled}
                    surfaceClass={themeClasses.surface}
                    switchTheme={config.theme}
                    onChange={(next) =>
                      onChangeConfig({ ...config, lockScreenEnabled: next })
                    }
                  />

                  {config.lockScreenEnabled && (
                    <>
                      <div className="space-y-1.5 pt-0.5">
                        <div className={`font-medium ${themeClasses.muted}`}>
                          Reloj en pantalla de bloqueo
                        </div>
                        <div className="grid grid-cols-4 gap-1">
                          {(
                            [
                              ['iphone', 'iPhone'],
                              ['minimal', 'Minimal'],
                              ['editorial', 'Editorial'],
                              ['compact', 'Compacto'],
                            ] as [LockClockStyle, string][]
                          ).map(([id, label]) => (
                            <button
                              key={id}
                              type="button"
                              onClick={() =>
                                onChangeConfig({ ...config, lockClockStyle: id })
                              }
                              className={`py-2 rounded-lg border font-medium text-[11px] ${
                                config.lockClockStyle === id
                                  ? themeClasses.toast
                                  : themeClasses.surface
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <SimSwitchRow
                        label="Desbloqueo por huella"
                        checked={config.fingerprintUnlock}
                        surfaceClass={themeClasses.surface}
                        switchTheme={config.theme}
                        onChange={(next) =>
                          onChangeConfig({ ...config, fingerprintUnlock: next })
                        }
                      />
                    </>
                  )}
                </div>
              </div>
            </div>
          ) : phoneSubView === 'edit-pinned' ? (
            /* In-Phone Edit Pinned Apps */
            <div className="relative z-10 flex-1 flex flex-col overflow-hidden px-5 pt-3 pb-4">
              <div className={`flex items-center justify-between pb-3 border-b ${themeClasses.subtleBorder}`}>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPhoneSubView('home')}
                    aria-label="Volver"
                    className={`p-1.5 rounded-lg ${themeClasses.hoverRow}`}
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <span className="text-sm font-semibold">Editar fijadas</span>
                </div>
                <span className={`text-xs ${themeClasses.muted}`}>{pinnedApps.length}</span>
              </div>
              <div className="pt-2.5 pb-1 shrink-0">
                <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border ${themeClasses.surface}`}>
                  <Search className={`w-3.5 h-3.5 shrink-0 ${themeClasses.muted}`} />
                  <input
                    type="text"
                    value={pickerQuery}
                    onChange={(e) => setPickerQuery(e.target.value)}
                    placeholder="Buscar aplicación para fijar..."
                    aria-label="Buscar aplicación para fijar"
                    className="w-full bg-transparent text-xs outline-none placeholder:opacity-50"
                  />
                  {pickerQuery && (
                    <button
                      type="button"
                      onClick={() => setPickerQuery('')}
                      aria-label="Limpiar búsqueda"
                      className={`p-0.5 rounded ${themeClasses.muted}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
              <div className="flex-1 overflow-y-auto kanso-scroll py-2 space-y-1">
                {pickerFilteredApps.length === 0 ? (
                  <p className={`px-2.5 py-6 text-xs text-center ${themeClasses.muted}`}>
                    Sin coincidencias para "{pickerQuery}"
                  </p>
                ) : (
                  pickerFilteredApps.map((app) => (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => onTogglePin(app.id)}
                      className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs ${themeClasses.hoverRow}`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {renderStyledIcon(app, 'sm')}
                        <span className="font-medium truncate">{app.name}</span>
                      </div>
                      <span
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                          app.pinned ? themeClasses.toast : themeClasses.surface
                        }`}
                      >
                        {app.pinned && <Check className="w-3 h-3" />}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          ) : phoneSubView === 'edit-dock' ? (
            /* In-Phone Edit Bottom Dock Apps */
            <div className="relative z-10 flex-1 flex flex-col overflow-hidden px-5 pt-3 pb-4">
              <div className={`flex items-center justify-between pb-3 border-b ${themeClasses.subtleBorder}`}>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPhoneSubView('settings')}
                    aria-label="Volver a opciones"
                    className={`p-1.5 rounded-lg ${themeClasses.hoverRow}`}
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <span className="text-sm font-semibold">
                    Elegir apps del dock ({config.dockCount || 4})
                  </span>
                </div>
              </div>
              <div className="pt-2.5 pb-1 shrink-0">
                <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border ${themeClasses.surface}`}>
                  <Search className={`w-3.5 h-3.5 shrink-0 ${themeClasses.muted}`} />
                  <input
                    type="text"
                    value={pickerQuery}
                    onChange={(e) => setPickerQuery(e.target.value)}
                    placeholder="Buscar aplicación..."
                    aria-label="Buscar aplicación para el dock"
                    className="w-full bg-transparent text-xs outline-none placeholder:opacity-50"
                  />
                  {pickerQuery && (
                    <button
                      type="button"
                      onClick={() => setPickerQuery('')}
                      aria-label="Limpiar búsqueda"
                      className={`p-0.5 rounded ${themeClasses.muted}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
              <div className="flex-1 overflow-y-auto kanso-scroll py-2 space-y-1">
                {pickerFilteredApps.map((app) => {
                  const selected = (config.dockPackageNames ?? []).includes(app.packageName);
                  return (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => toggleDockPackage(app.packageName)}
                      className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs ${themeClasses.hoverRow}`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {renderStyledIcon(app, 'sm')}
                        <span className="font-medium truncate">{app.name}</span>
                      </div>
                      <span
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                          selected ? themeClasses.toast : themeClasses.surface
                        }`}
                      >
                        {selected && <Check className="w-3 h-3" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
            /* In-Phone Swap Specific Dock Slot */
          ) : phoneSubView === 'swap-dock' ? (
            <div className="relative z-10 flex-1 flex flex-col overflow-hidden px-5 pt-3 pb-4">
              <div className={`flex items-center justify-between pb-3 border-b ${themeClasses.subtleBorder}`}>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDockSlotToSwap(null);
                      setPhoneSubView('home');
                    }}
                    aria-label="Cancelar cambio de dock"
                    className={`p-1.5 rounded-lg ${themeClasses.hoverRow}`}
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <span className="text-sm font-semibold">
                    Cambiar icono #{(dockSlotToSwap ?? 0) + 1} del dock
                  </span>
                </div>
              </div>
              <div className="pt-2.5 pb-1 shrink-0">
                <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border ${themeClasses.surface}`}>
                  <Search className={`w-3.5 h-3.5 shrink-0 ${themeClasses.muted}`} />
                  <input
                    type="text"
                    value={pickerQuery}
                    onChange={(e) => setPickerQuery(e.target.value)}
                    placeholder="Buscar aplicación..."
                    aria-label="Buscar aplicación para cambiar dock"
                    className="w-full bg-transparent text-xs outline-none placeholder:opacity-50"
                  />
                  {pickerQuery && (
                    <button
                      type="button"
                      onClick={() => setPickerQuery('')}
                      aria-label="Limpiar búsqueda"
                      className={`p-0.5 rounded ${themeClasses.muted}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
              <div className="flex-1 overflow-y-auto kanso-scroll py-2 space-y-1">
                {pickerFilteredApps.map((app) => {
                  const isCurrent = dockApps[dockSlotToSwap ?? 0]?.packageName === app.packageName;
                  return (
                    <button
                      key={`swap-${app.id}`}
                      type="button"
                      onClick={() => replaceDockSlot(dockSlotToSwap ?? 0, app.packageName)}
                      className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs ${themeClasses.hoverRow}`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {renderStyledIcon(app, 'sm')}
                        <span className="font-medium truncate">{app.name}</span>
                      </div>
                      {isCurrent && (
                        <span className={`text-[11px] font-medium shrink-0 ${themeClasses.muted}`}>
                          Actual
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
            /* In-Phone Pick Weather App */
          ) : phoneSubView === 'pick-weather-app' ? (
            <div className="relative z-10 flex-1 flex flex-col overflow-hidden px-5 pt-3 pb-4">
              <div className={`flex items-center justify-between pb-3 border-b ${themeClasses.subtleBorder}`}>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPhoneSubView('settings')}
                    aria-label="Volver a opciones"
                    className={`p-1.5 rounded-lg ${themeClasses.hoverRow}`}
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <span className="text-sm font-semibold">App de clima al tocar</span>
                </div>
              </div>
              <div className="pt-2.5 pb-1 shrink-0">
                <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border ${themeClasses.surface}`}>
                  <Search className={`w-3.5 h-3.5 shrink-0 ${themeClasses.muted}`} />
                  <input
                    type="text"
                    value={pickerQuery}
                    onChange={(e) => setPickerQuery(e.target.value)}
                    placeholder="Buscar aplicación..."
                    aria-label="Buscar aplicación de clima"
                    className="w-full bg-transparent text-xs outline-none placeholder:opacity-50"
                  />
                  {pickerQuery && (
                    <button
                      type="button"
                      onClick={() => setPickerQuery('')}
                      aria-label="Limpiar búsqueda"
                      className={`p-0.5 rounded ${themeClasses.muted}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
              <div className="flex-1 overflow-y-auto kanso-scroll py-2 space-y-1">
                {pickerFilteredApps.map((app) => {
                  const selected = config.weatherAppPackage === app.packageName;
                  return (
                    <button
                      key={`wx-app-${app.id}`}
                      type="button"
                      onClick={() => {
                        onChangeConfig({ ...config, weatherAppPackage: app.packageName });
                        setPhoneSubView('settings');
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs ${themeClasses.hoverRow}`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {renderStyledIcon(app, 'sm')}
                        <span className="font-medium truncate">{app.name}</span>
                      </div>
                      {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div
              className="relative z-10 flex-1 min-h-0 flex flex-col"
              onClickCapture={(e) => {
                if (homeDidSwipeRef.current) {
                  e.stopPropagation();
                  e.preventDefault();
                  homeDidSwipeRef.current = false;
                }
              }}
              onPointerDown={(e) => {
                if (isDrawerOpen) return;
                const target = e.target as HTMLElement;
                if (target.closest('input, select, textarea')) return;
                homeDidSwipeRef.current = false;
                homeSwipeStartYRef.current = e.clientY;
                setHomeDragUpPx(0);
              }}
              onPointerMove={(e) => {
                if (isDrawerOpen || homeSwipeStartYRef.current === null) return;
                const el = homeScrollRef.current;
                const atBottom = !el || el.scrollTop + el.clientHeight >= el.scrollHeight - 4;
                const dy = homeSwipeStartYRef.current - e.clientY;
                if (Math.abs(dy) > 12) {
                  homeDidSwipeRef.current = true;
                }
                if (dy > 0 && atBottom) {
                  setHomeDragUpPx(Math.min(dy, LONG_SWIPE_OPEN_PX * 1.25));
                } else {
                  setHomeDragUpPx(0);
                }
              }}
              onPointerUp={() => {
                if (!isDrawerOpen && homeDragUpPx >= LONG_SWIPE_OPEN_PX) {
                  homeDidSwipeRef.current = true;
                  setIsDrawerOpen(true);
                }
                homeSwipeStartYRef.current = null;
                setHomeDragUpPx(0);
              }}
              onPointerCancel={() => {
                homeSwipeStartYRef.current = null;
                homeDidSwipeRef.current = false;
                setHomeDragUpPx(0);
              }}
            >
              {isLandscape && !isDrawerOpen ? (
                /* Landscape Desk Clock & Weather Station */
                <div className="relative z-10 flex-1 min-h-0 flex items-center px-7 py-2">
                  <div className="absolute top-1 left-7 right-7 z-10 flex items-center justify-between gap-3">
                    <span className={`text-[11px] font-medium tracking-wide uppercase ${themeClasses.muted}`}>
                      Estación reloj & clima
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setIsDrawerOpen(true)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-medium ${themeClasses.surface}`}
                      >
                        <Grid className="w-3 h-3" />
                        <span>Apps</span>
                      </button>
                      {config.lockScreenEnabled && (
                        <button
                          type="button"
                          onClick={onToggleLock}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] ${themeClasses.surface}`}
                        >
                          <Lock className="w-3 h-3" />
                          <span>Bloquear</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setPhoneSubView('settings')}
                        title="Opciones del launcher"
                        aria-label="Abrir opciones del launcher"
                        className={`p-1.5 rounded-lg border ${themeClasses.surface}`}
                      >
                        <Settings className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 min-w-0 flex items-center gap-7 pt-5">
                    {/* Left: Giant Desk Clock & Date */}
                    <div className="flex-1 min-w-0 flex flex-col justify-center items-center text-center">
                      <div
                        className={`text-[68px] sm:text-[78px] leading-[0.95] font-light tracking-[-0.04em] tabular-nums ${
                          isEReader ? 'font-serif' : ''
                        }`}
                      >
                        {timeString}
                      </div>
                      <div className={`mt-2 text-sm font-medium ${themeClasses.muted}`}>
                        {dateString}
                      </div>
                      {(config.focusMode || isEReader) && (
                        <div className={`mt-1 text-[11px] ${themeClasses.muted}`}>
                          {[config.focusMode && 'Modo enfoque', isEReader && 'Modo E-Reader']
                            .filter(Boolean)
                            .join(' · ')}
                        </div>
                      )}
                    </div>

                    <div className={`w-px h-[68%] border-l ${themeClasses.subtleBorder}`} />

                    {/* Right: Weather Station Panel */}
                    <button
                      type="button"
                      onClick={openWeatherTarget}
                      title="Abrir app del clima"
                      className="flex-1 min-w-0 flex flex-col justify-center text-left hover:opacity-90 transition-opacity"
                    >
                      <div className="flex items-center gap-3.5">
                        <WeatherConditionIcon
                          condition={weather.condition}
                          className="w-12 h-12 shrink-0 opacity-95"
                        />
                        <div className="min-w-0">
                          <div className="text-[40px] leading-none font-light tabular-nums">
                            {formatTemp(weather.tempC)}°
                            <span className="text-xl opacity-75">{config.weatherUnit}</span>
                          </div>
                          <div className="mt-1 text-sm font-medium truncate">
                            {weather.condition}
                          </div>
                          <div className={`text-xs truncate ${themeClasses.muted}`}>
                            {weather.city}
                          </div>
                        </div>
                      </div>

                      <div className={`mt-4 pt-3 border-t ${themeClasses.subtleBorder} grid grid-cols-3 gap-x-3 gap-y-2 text-[11px]`}>
                        <div>
                          <div className={themeClasses.muted}>Sensación</div>
                          <div className="font-medium tabular-nums">
                            {weather.feelsLikeC !== undefined ? `${formatTemp(weather.feelsLikeC)}°` : '—'}
                          </div>
                        </div>
                        <div>
                          <div className={themeClasses.muted}>Humedad</div>
                          <div className="font-medium tabular-nums">
                            {weather.humidity !== undefined ? `${weather.humidity}%` : '—'}
                          </div>
                        </div>
                        <div>
                          <div className={themeClasses.muted}>Viento</div>
                          <div className="font-medium tabular-nums">
                            {weather.windKmh !== undefined ? `${weather.windKmh} km/h` : '—'}
                          </div>
                        </div>
                        {weather.tempMinC !== undefined && weather.tempMaxC !== undefined && (
                          <div>
                            <div className={themeClasses.muted}>Mín / Máx</div>
                            <div className="font-medium tabular-nums">
                              {formatTemp(weather.tempMinC)}° / {formatTemp(weather.tempMaxC)}°
                            </div>
                          </div>
                        )}
                        {weather.pressureHpa !== undefined && (
                          <div>
                            <div className={themeClasses.muted}>Presión</div>
                            <div className="font-medium tabular-nums">{weather.pressureHpa} hPa</div>
                          </div>
                        )}
                      </div>
                    </button>
                  </div>
                </div>
              ) : (
                <>
              {/* Clock & Minimalist Header + Weather + Settings gear button */}
              {config.showWeather && config.weatherBesideClock ? (
                <div className="relative z-10 px-6 pt-2.5 pb-2.5 shrink-0 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className={`min-w-0 flex items-center gap-1.5 text-xs ${themeClasses.muted}`}>
                      <span className="truncate">{dateString}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{weather.city}</span>
                      {config.focusMode && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="shrink-0">Enfoque</span>
                        </>
                      )}
                      {isEReader && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="shrink-0">E-Reader</span>
                        </>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setPhoneSubView('settings')}
                      title="Opciones del launcher"
                      aria-label="Abrir opciones del launcher"
                      className={`p-2 rounded-xl border shrink-0 ${themeClasses.surface} opacity-85 hover:opacity-100`}
                    >
                      <Settings className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2.5">
                    <div
                      className={`${
                        (config.clockScale ?? 'medium') === 'xlarge' ? 'text-[46px]' : clockMetrics.home
                      } leading-none font-light tracking-tight tabular-nums shrink-0`}
                    >
                      {timeString}
                    </div>
                    <button
                      type="button"
                      onClick={openWeatherTarget}
                      title="Abrir app del clima"
                      className="min-w-0 flex items-center gap-2.5 text-left hover:opacity-85 transition-opacity"
                    >
                      <WeatherConditionIcon
                        condition={weather.condition}
                        className="w-14 h-14 shrink-0 opacity-95"
                      />
                      <div className="min-w-0 leading-tight">
                        <div className="text-[26px] font-light tabular-nums leading-none">
                          {formatTemp(weather.tempC)}°{config.weatherUnit}
                        </div>
                        <div className={`mt-1 text-xs leading-tight whitespace-nowrap ${themeClasses.muted}`}>
                          {weather.condition}
                        </div>
                      </div>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="relative z-10 px-6 pt-3 pb-2.5 flex items-start justify-between gap-2 shrink-0">
                  <div className="min-w-0 flex-1">
                    <div className={`${clockMetrics.home} leading-none font-light tracking-tight tabular-nums`}>
                      {timeString}
                    </div>
                    <div className={`mt-1.5 flex items-center gap-1.5 text-xs ${themeClasses.muted}`}>
                      <span>{dateString}</span>
                      {config.focusMode && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Enfoque</span>
                        </>
                      )}
                      {isEReader && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>E-Reader</span>
                        </>
                      )}
                    </div>
                    {config.showWeather && (
                      <button
                        type="button"
                        onClick={openWeatherTarget}
                        title="Abrir app del clima"
                        className={`mt-1.5 inline-flex items-center gap-1.5 text-xs hover:opacity-100 ${themeClasses.muted}`}
                      >
                        <WeatherConditionIcon condition={weather.condition} className="w-4 h-4 shrink-0" />
                        <span>{formatWeatherText()}</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setPhoneSubView('settings')}
                    title="Opciones del launcher"
                    aria-label="Abrir opciones del launcher"
                    className={`p-2 rounded-xl border shrink-0 ${themeClasses.surface} opacity-85 hover:opacity-100`}
                  >
                    <Settings className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Clean Home Body (sin categorías en pantalla principal) */}
              <div
                ref={homeScrollRef}
                className="relative z-10 flex-1 overflow-y-auto kanso-scroll px-4 py-2 space-y-3"
              >
                {query.trim().length > 0 ? (
                  <div className="space-y-1">
                    {visibleApps.length === 0 ? (
                      <p className={`px-2.5 py-6 text-xs text-center ${themeClasses.muted}`}>
                        Sin coincidencias para "{query}"
                      </p>
                    ) : (
                      visibleApps.map((app) => renderAppItem(app, true))
                    )}
                  </div>
                ) : (
                  <>
                    {/* Fijadas + Recientes (3) side by side */}
                    {(pinnedApps.length > 0 || (config.showRecents && recentApps.length > 0)) && (
                      <div>
                        <div
                          className={`grid gap-3 ${
                            config.showRecents && recentApps.length > 0
                              ? 'grid-cols-2'
                              : 'grid-cols-1'
                          }`}
                        >
                          {/* Left: Fijadas (editable) */}
                          <div>
                            <div className={`px-2 pb-1 flex items-center justify-between text-[11px] font-medium ${themeClasses.muted}`}>
                              <span className="inline-flex items-center gap-1">
                                <Pin className="w-3 h-3" />
                                <span>Fijadas</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => setPhoneSubView('edit-pinned')}
                                className="hover:underline underline-offset-2"
                              >
                                Editar
                              </button>
                            </div>
                            <div className="space-y-0.5">
                              {pinnedApps.map((app) => (
                                <button
                                  key={app.id}
                                  type="button"
                                  onClick={() => handleOpenApp(app)}
                                  className={`w-full flex items-center gap-2 rounded-lg px-2 py-1.5 text-left ${themeClasses.hoverRow}`}
                                >
                                  {renderStyledIcon(app, 'sm')}
                                  <span className={`${fontMetrics.compact} truncate`}>
                                    {app.name}
                                  </span>
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Right: 3 Recientes */}
                          {config.showRecents && recentApps.length > 0 && (
                            <div className={`border-l pl-2.5 ${themeClasses.subtleBorder}`}>
                              <div className={`px-1 pb-1 text-[11px] font-medium ${themeClasses.muted}`}>
                                Recientes
                              </div>
                              <div className="space-y-0.5">
                                {recentApps.map((app) => (
                                  <button
                                    key={`rec-${app.id}`}
                                    type="button"
                                    onClick={() => handleOpenApp(app)}
                                    className={`w-full flex items-center gap-2 rounded-lg px-1.5 py-1.5 text-left ${themeClasses.hoverRow}`}
                                  >
                                    {renderStyledIcon(app, 'sm')}
                                    <span className={`${fontMetrics.compact} truncate`}>
                                      {app.name}
                                    </span>
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                        <div className={`mx-2 mt-2.5 border-b ${themeClasses.subtleBorder}`} />
                      </div>
                    )}

                    {/* Sector aparte de Notificaciones */}
                    {config.showNotificationsPanel && (
                      <div className="px-1">
                        <div className={`px-1 pb-1 flex items-center justify-between text-[11px] font-medium ${themeClasses.muted}`}>
                          <span>Notificaciones ({notifications.length})</span>
                          {notifications.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setNotifications([])}
                              className="hover:underline underline-offset-2"
                            >
                              Limpiar
                            </button>
                          )}
                        </div>
                        {notifications.length === 0 ? (
                          <p className={`px-1 py-1 text-[11px] ${themeClasses.muted}`}>
                            Sin avisos pendientes
                          </p>
                        ) : (
                          <div className="space-y-1.5">
                            {notifications.map((n) => (
                              <div
                                key={n.id}
                                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${themeClasses.surface}`}
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    const target = apps.find((a) => a.packageName === n.packageName);
                                    if (target) handleOpenApp(target);
                                  }}
                                  className="min-w-0 flex-1 text-left"
                                >
                                  <div className="flex items-center justify-between gap-2 text-[11px]">
                                    <span className="font-semibold truncate">{n.appName}</span>
                                    <span className={themeClasses.muted}>{n.time}</span>
                                  </div>
                                  <div className={`text-[11px] truncate ${themeClasses.muted}`}>
                                    {n.title} · {n.text}
                                  </div>
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setNotifications((prev) => prev.filter((item) => item.id !== n.id))
                                  }
                                  aria-label="Descartar notificación"
                                  className={`p-0.5 rounded ${themeClasses.muted}`}
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Long swipe up cue for App Drawer */}
              <div className="relative z-10 px-4 pt-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsDrawerOpen(true)}
                  className={`w-full flex flex-col items-center gap-1 py-1.5 rounded-xl transition-opacity ${themeClasses.muted} hover:opacity-100`}
                >
                  {homeDragUpPx > 4 && (
                    <div className="w-16 h-1 rounded-full bg-current/20 overflow-hidden">
                      <div
                        className="h-full bg-current transition-none"
                        style={{
                          width: `${Math.min(100, Math.round((homeDragUpPx / LONG_SWIPE_OPEN_PX) * 100))}%`,
                        }}
                      />
                    </div>
                  )}
                  <span className="inline-flex items-center gap-1 text-[11px]">
                    <ChevronUp className="w-3.5 h-3.5" />
                    <span>
                      {homeDragUpPx > 18
                        ? 'Sigue deslizando para abrir el cajón'
                        : 'Desliza largo hacia arriba · Todas las apps'}
                    </span>
                  </span>
                </button>
              </div>

              {/* Thumb-Zone Bottom Search */}
              {config.thumbSearchEnabled && (
                <div className="relative z-10 px-4 pt-1 pb-1.5 shrink-0">
                  <div
                    className={`flex items-center gap-2.5 px-3.5 py-2 rounded-2xl border ${themeClasses.surface}`}
                  >
                    <Search className={`w-4 h-4 shrink-0 ${themeClasses.muted}`} />
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Buscar aplicación..."
                      aria-label="Buscar aplicación en el simulador"
                      className="w-full bg-transparent text-xs outline-none placeholder:opacity-50"
                    />
                    {query && (
                      <button
                        type="button"
                        onClick={() => setQuery('')}
                        aria-label="Limpiar búsqueda"
                        className={`p-0.5 rounded ${themeClasses.muted}`}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Configurable Bottom Dock (3, 4 or 5 apps, drag horizontally to reorder or hold to change) */}
              {config.dockCount > 0 && dockApps.length > 0 && (
                <div className="relative z-10 px-5 pt-1 pb-1.5 shrink-0">
                  <div
                    ref={dockGridRef}
                    className="grid gap-2 justify-items-center"
                    style={{ gridTemplateColumns: `repeat(${dockApps.length}, minmax(0, 1fr))` }}
                  >
                    {dockApps.map((app, slotIdx) => {
                      const isDragging = draggingDockIdx === slotIdx;
                      return (
                        <button
                          key={`dock-${app.id}`}
                          type="button"
                          onPointerDown={(e) => startDockPointerInteraction(slotIdx, e)}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            setDockSlotToSwap(slotIdx);
                            setPhoneSubView('swap-dock');
                          }}
                          onClick={() => {
                            if (dockLongPressedRef.current || dockDidDragRef.current) {
                              dockLongPressedRef.current = false;
                              return;
                            }
                            handleOpenApp(app);
                          }}
                          style={
                            isDragging
                              ? {
                                  transform: `translateX(${dockDragOffsetX}px) scale(1.12)`,
                                  zIndex: 20,
                                }
                              : undefined
                          }
                          title={`${app.name} (arrastra para mover o mantén para cambiar)`}
                          aria-label={`Abrir ${app.name} desde el dock (arrastra para mover o mantén para cambiar)`}
                          className={`relative flex flex-col items-center gap-0.5 group touch-none ${
                            isDragging ? 'opacity-95' : 'transition-transform duration-150'
                          }`}
                        >
                          <span
                            className={`w-10 h-10 rounded-xl flex items-center justify-center transition-transform group-active:scale-95 ${
                              isDragging ? 'ring-2 ring-current/40 shadow-lg' : ''
                            } ${
                              config.iconStyle === 'original'
                                ? CATEGORY_ACCENT_MAP[app.category]
                                : themeClasses.adaptedIcon
                            }`}
                          >
                            <AppIconGlyph iconKey={app.iconKey} className="w-4 h-4" />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
                </>
              )}

              {/* App Drawer Overlay (Cajón de apps con todas las categorías) */}
              {isDrawerOpen && (
                <div
                  className={`absolute inset-0 z-20 flex flex-col ${themeClasses.shell}`}
                  onClickCapture={(e) => {
                    if (drawerDidSwipeRef.current) {
                      e.stopPropagation();
                      e.preventDefault();
                      drawerDidSwipeRef.current = false;
                    }
                  }}
                  onPointerDown={(e) => {
                    const target = e.target as HTMLElement;
                    if (target.closest('input, select, textarea')) return;
                    drawerDidSwipeRef.current = false;
                    drawerSwipeStartYRef.current = e.clientY;
                  }}
                  onPointerMove={(e) => {
                    if (drawerSwipeStartYRef.current === null) return;
                    if (Math.abs(e.clientY - drawerSwipeStartYRef.current) > 12) {
                      drawerDidSwipeRef.current = true;
                    }
                  }}
                  onPointerUp={(e) => {
                    if (drawerSwipeStartYRef.current !== null) {
                      const dy = e.clientY - drawerSwipeStartYRef.current;
                      const atTop = !drawerScrollRef.current || drawerScrollRef.current.scrollTop <= 2;
                      drawerSwipeStartYRef.current = null;
                      if (atTop && dy >= 75) {
                        drawerDidSwipeRef.current = true;
                        setIsDrawerOpen(false);
                      }
                    }
                  }}
                  onPointerCancel={() => {
                    drawerSwipeStartYRef.current = null;
                    drawerDidSwipeRef.current = false;
                  }}
                >
                  <div className="px-5 pt-2 pb-1.5 shrink-0">
                    <div className="mx-auto w-10 h-1 rounded-full bg-current opacity-25 mb-2.5" />
                    <div className="flex items-center justify-between gap-2 pb-2">
                      <div>
                        <div className="text-sm font-semibold">Todas las apps</div>
                        <div className={`text-[11px] tabular-nums ${themeClasses.muted}`}>
                          {visibleApps.length} aplicaciones
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsDrawerOpen(false)}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium ${themeClasses.surface}`}
                      >
                        Cerrar
                      </button>
                    </div>

                    <div className={`flex items-center gap-4 text-xs border-b ${themeClasses.subtleBorder} pb-2`}>
                      <button
                        type="button"
                        onClick={() => setDrawerTab('categories')}
                        className={`font-medium transition-opacity whitespace-nowrap ${
                          drawerTab === 'categories' ? 'opacity-100 underline underline-offset-8' : 'opacity-50 hover:opacity-80'
                        }`}
                      >
                        Categorías
                      </button>
                      <button
                        type="button"
                        onClick={() => setDrawerTab('az')}
                        className={`font-medium transition-opacity whitespace-nowrap ${
                          drawerTab === 'az' ? 'opacity-100 underline underline-offset-8' : 'opacity-50 hover:opacity-80'
                        }`}
                      >
                        A–Z
                      </button>
                      <button
                        type="button"
                        onClick={() => setDrawerTab('cards')}
                        className={`font-medium transition-opacity whitespace-nowrap ${
                          drawerTab === 'cards' ? 'opacity-100 underline underline-offset-8' : 'opacity-50 hover:opacity-80'
                        }`}
                      >
                        Tarjetas
                      </button>
                    </div>
                  </div>

                  <div
                    ref={drawerScrollRef}
                    className="flex-1 overflow-y-auto kanso-scroll px-4 py-2 space-y-2"
                  >
                    {query.trim().length > 0 ? (
                      visibleApps.length === 0 ? (
                        <p className={`px-2.5 py-6 text-xs text-center ${themeClasses.muted}`}>
                          Sin coincidencias para "{query}"
                        </p>
                      ) : (
                        visibleApps.map((app) => renderAppItem(app, true))
                      )
                    ) : drawerTab === 'cards' ? (
                      editingCardId !== null ? (
                        <div className="space-y-3 pb-4">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold">
                              {editingCardId === 'new' ? 'Nueva tarjeta' : 'Editar tarjeta'}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCardId(null);
                                  setCardSearchQuery('');
                                }}
                                className={`px-2.5 py-1 rounded-lg border text-[11px] ${themeClasses.surface}`}
                              >
                                Cancelar
                              </button>
                              <button
                                type="button"
                                onClick={saveCardDraft}
                                className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold ${themeClasses.toast}`}
                              >
                                Guardar
                              </button>
                            </div>
                          </div>

                          <input
                            type="text"
                            value={cardTitleDraft}
                            onChange={(e) => setCardTitleDraft(e.target.value)}
                            placeholder="Nombre de la tarjeta (ej. Trabajo, Banco)"
                            className={`w-full px-3 py-2 rounded-xl border text-xs bg-transparent outline-none ${themeClasses.surface}`}
                          />

                          {editingCardId === 'new' && (
                            <div className="flex flex-wrap gap-1.5">
                              {['Trabajo', 'Finanzas', 'Día a día', 'Viajes', 'Salud'].map((preset) => (
                                <button
                                  key={preset}
                                  type="button"
                                  onClick={() => setCardTitleDraft(preset)}
                                  className={`px-2 py-1 rounded-lg border text-[11px] ${themeClasses.surface}`}
                                >
                                  {preset}
                                </button>
                              ))}
                            </div>
                          )}

                          {editingCardId !== 'new' && (
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => moveCardById(editingCardId, -1)}
                                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] ${themeClasses.surface}`}
                                >
                                  <ArrowUp className="w-3 h-3" />
                                  <span>Subir</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => moveCardById(editingCardId, 1)}
                                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] ${themeClasses.surface}`}
                                >
                                  <ArrowDown className="w-3 h-3" />
                                  <span>Bajar</span>
                                </button>
                              </div>
                              <button
                                type="button"
                                onClick={() => deleteCardById(editingCardId)}
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] text-rose-500 ${themeClasses.surface}`}
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>Eliminar</span>
                              </button>
                            </div>
                          )}

                          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border ${themeClasses.surface}`}>
                            <Search className={`w-3.5 h-3.5 shrink-0 ${themeClasses.muted}`} />
                            <input
                              type="text"
                              value={cardSearchQuery}
                              onChange={(e) => setCardSearchQuery(e.target.value)}
                              placeholder="Buscar app para esta tarjeta..."
                              className="w-full bg-transparent text-xs outline-none placeholder:opacity-50"
                            />
                            {cardSearchQuery && (
                              <button
                                type="button"
                                onClick={() => setCardSearchQuery('')}
                                className={`p-0.5 rounded ${themeClasses.muted}`}
                              >
                                <X className="w-3 h-3" />
                              </button>
                            )}
                          </div>

                          <div className={`text-[11px] ${themeClasses.muted}`}>
                            Seleccionadas: {cardAppsDraft.length}
                          </div>

                          <div className="space-y-1">
                            {cardPickerApps.map((app) => {
                              const selected = cardAppsDraft.includes(app.packageName);
                              return (
                                <button
                                  key={`card-pick-${app.id}`}
                                  type="button"
                                  onClick={() =>
                                    setCardAppsDraft((prev) =>
                                      prev.includes(app.packageName)
                                        ? prev.filter((p) => p !== app.packageName)
                                        : [...prev, app.packageName]
                                    )
                                  }
                                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs ${themeClasses.hoverRow}`}
                                >
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    {renderStyledIcon(app, 'sm')}
                                    <span className="font-medium truncate">{app.name}</span>
                                  </div>
                                  <span
                                    className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                                      selected ? themeClasses.toast : themeClasses.surface
                                    }`}
                                  >
                                    {selected && <Check className="w-3 h-3" />}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-3 pb-3">
                          <div className="flex items-center justify-between px-1">
                            <span className={`text-[11px] ${themeClasses.muted}`}>
                              {(config.customCards ?? []).length === 0
                                ? 'Organizá tus apps por tarjetas'
                                : `${(config.customCards ?? []).length} ${(config.customCards ?? []).length === 1 ? 'tarjeta' : 'tarjetas'}`}
                            </span>
                            <button
                              type="button"
                              onClick={openNewCardEditor}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-medium ${themeClasses.surface}`}
                            >
                              <Plus className="w-3 h-3" />
                              <span>Nueva tarjeta</span>
                            </button>
                          </div>

                          {(config.customCards ?? []).length === 0 ? (
                            <div className={`rounded-2xl border p-4 text-center space-y-2.5 ${themeClasses.surface}`}>
                              <div className="text-xs font-semibold">
                                Elegí tus apps y armá tus tarjetas
                              </div>
                              <p className={`text-[11px] leading-relaxed ${themeClasses.muted}`}>
                                Agrupá las apps que quieras en tarjetas personalizadas como Trabajo, Banco o Viajes.
                              </p>
                              <button
                                type="button"
                                onClick={openNewCardEditor}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium ${themeClasses.toast}`}
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Crear primera tarjeta</span>
                              </button>
                            </div>
                          ) : (
                            (config.customCards ?? []).map((card) => {
                              const byPkg = new Map(visibleApps.map((a) => [a.packageName, a]));
                              const cardApps = card.packageNames
                                .map((pkg) => byPkg.get(pkg))
                                .filter((a): a is LauncherApp => Boolean(a));
                              return (
                                <div
                                  key={card.id}
                                  className={`rounded-2xl border p-3.5 space-y-2.5 ${themeClasses.surface}`}
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="min-w-0">
                                      <div className="text-xs font-semibold truncate">{card.title}</div>
                                      <div className={`text-[11px] ${themeClasses.muted}`}>
                                        {cardApps.length} {cardApps.length === 1 ? 'app' : 'apps'}
                                      </div>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => openEditCardEditor(card)}
                                      className={`px-2 py-1 rounded-lg border text-[11px] ${themeClasses.hoverRow} ${themeClasses.subtleBorder}`}
                                    >
                                      Editar
                                    </button>
                                  </div>

                                  {cardApps.length === 0 ? (
                                    <button
                                      type="button"
                                      onClick={() => openEditCardEditor(card)}
                                      className={`w-full py-3 rounded-xl border border-dashed text-[11px] ${themeClasses.muted} ${themeClasses.subtleBorder}`}
                                    >
                                      Tocá Editar para elegir apps
                                    </button>
                                  ) : (
                                    <div className="grid grid-cols-3 gap-2">
                                      {cardApps.map((app) => (
                                        <button
                                          key={`${card.id}-${app.id}`}
                                          type="button"
                                          onClick={() => {
                                            setIsDrawerOpen(false);
                                            handleOpenApp(app);
                                          }}
                                          className={`flex flex-col items-center justify-center gap-1.5 p-2 rounded-xl border min-h-[60px] ${themeClasses.gridTile}`}
                                        >
                                          {renderStyledIcon(app, 'sm') ?? (
                                            <span className="text-[11px] font-semibold opacity-70">
                                              {app.name.slice(0, 2).toUpperCase()}
                                            </span>
                                          )}
                                          <span className={`${fontMetrics.compact} font-medium truncate w-full text-center`}>
                                            {app.name}
                                          </span>
                                        </button>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              );
                            })
                          )}
                        </div>
                      )
                    ) : drawerTab === 'az' ? (
                      <div
                        className={
                          config.displayMode === 'compact-grid'
                            ? 'grid grid-cols-3 gap-2 px-1'
                            : 'space-y-0.5'
                        }
                      >
                        {visibleApps.map((app) =>
                          renderAppItem(app, config.displayMode !== 'compact-grid')
                        )}
                      </div>
                    ) : (
                      <div className="space-y-0.5 pb-3">
                        {groupedByCategory.map(([category, catApps]) => {
                          const isOpen = expandedCategory === category;
                          return (
                            <div key={category}>
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedCategory(isOpen ? null : category)
                                }
                                className={`w-full flex items-center justify-between px-2 py-2 rounded-lg ${
                                  isEReader ? 'transition-none' : 'transition-colors'
                                } ${themeClasses.hoverRow}`}
                              >
                                <div className="flex items-center gap-2">
                                  {isOpen ? (
                                    <ChevronDown className="w-3.5 h-3.5 opacity-60" />
                                  ) : (
                                    <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                                  )}
                                  <span
                                    className={`${fontMetrics.cat} ${
                                      isOpen ? 'font-semibold' : 'font-normal'
                                    }`}
                                  >
                                    {category}
                                  </span>
                                </div>
                                {config.showCategoryCounts && (
                                  <span className={`text-xs tabular-nums ${themeClasses.muted}`}>
                                    {catApps.length}
                                  </span>
                                )}
                              </button>

                              {isOpen && (
                                <div
                                  className={
                                    config.displayMode === 'compact-grid'
                                      ? 'grid grid-cols-3 gap-2 px-2 py-2'
                                      : 'pl-4 pr-1 py-0.5 space-y-0.5'
                                  }
                                >
                                  {catApps.map((app) => renderAppItem(app, false))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Drawer Search */}
                  <div className="px-4 pt-1.5 pb-2 shrink-0">
                    <div
                      className={`flex items-center gap-2.5 px-3.5 py-2 rounded-2xl border ${themeClasses.surface}`}
                    >
                      <Search className={`w-4 h-4 shrink-0 ${themeClasses.muted}`} />
                      <input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Buscar en todas las apps..."
                        aria-label="Buscar en el cajón de apps"
                        className="w-full bg-transparent text-xs outline-none placeholder:opacity-50"
                      />
                      {query && (
                        <button
                          type="button"
                          onClick={() => setQuery('')}
                          aria-label="Limpiar búsqueda"
                          className={`p-0.5 rounded ${themeClasses.muted}`}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Launch Simulation Toast */}
              {launchedToast && (
                <div className="absolute left-5 right-5 bottom-28 z-30 pointer-events-none">
                  <div
                    className={`px-3.5 py-2.5 rounded-xl border shadow-lg flex items-center justify-between text-xs ${themeClasses.toast}`}
                  >
                    <span className="font-medium truncate">
                      Abriendo {launchedToast.name}
                    </span>
                    <span className="opacity-70 shrink-0 ml-2">
                      {launchedToast.category}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Interactive Android Home Gesture Pill */}
          <div className="relative z-30 pb-2 pt-1 flex justify-center shrink-0">
            <button
              type="button"
              onClick={handleHomeGesture}
              onPointerDown={(e) => {
                pillSwipeStartYRef.current = e.clientY;
              }}
              onPointerUp={(e) => {
                if (pillSwipeStartYRef.current !== null) {
                  const dy = pillSwipeStartYRef.current - e.clientY;
                  pillSwipeStartYRef.current = null;
                  if (dy >= 16) {
                    handleHomeGesture();
                  }
                }
              }}
              onPointerCancel={() => {
                pillSwipeStartYRef.current = null;
              }}
              title="Gesto Home (toca o desliza hacia arriba para volver al inicio)"
              aria-label="Gesto de inicio (Home)"
              className="px-6 py-1.5 -my-1 group cursor-pointer"
            >
              <span className="block w-24 h-1 rounded-full bg-current opacity-30 group-hover:opacity-60 group-active:scale-x-110 transition-all" />
            </button>
          </div>
        </div>
      </div>

      {/* Quick simulator controls below device */}
      <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
        <button
          type="button"
          onClick={handleHomeGesture}
          disabled={isLocked}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-white text-zinc-700 border border-zinc-200 hover:border-zinc-300 disabled:opacity-40 transition-colors"
        >
          <Home className="w-3.5 h-3.5" />
          <span>Gesto Home</span>
        </button>

        <button
          type="button"
          onClick={onQuickToggleEReader}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
            isEReader
              ? 'bg-zinc-900 text-white border-zinc-900'
              : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-300'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>{isEReader ? 'Modo E-Reader activo' : 'Activar E-Reader'}</span>
        </button>

        {config.lockScreenEnabled && (
          <button
            type="button"
            onClick={onToggleLock}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-white text-zinc-700 border border-zinc-200 hover:border-zinc-300 transition-colors"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>{isLocked ? 'Desbloquear (sensor)' : 'Bloquear pantalla'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setIsLandscape((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
            isLandscape
              ? 'bg-zinc-900 text-white border-zinc-900'
              : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-300'
          }`}
        >
          <RotateCw className="w-3.5 h-3.5" />
          <span>{isLandscape ? 'Modo vertical' : 'Modo horizontal'}</span>
        </button>
      </div>
    </div>
  );
}

function SimSwitchRow({
  label,
  checked,
  surfaceClass,
  switchTheme,
  onChange,
}: {
  label: string;
  checked: boolean;
  surfaceClass: string;
  switchTheme: LauncherTheme;
  onChange: (next: boolean) => void;
}) {
  const isLight = switchTheme === 'paper' || switchTheme === 'ereader';
  const trackClass = checked
    ? isLight
      ? 'bg-zinc-900'
      : 'bg-zinc-100'
    : isLight
    ? 'bg-zinc-300'
    : 'bg-zinc-700';
  const thumbClass = checked
    ? isLight
      ? 'bg-white translate-x-4'
      : 'bg-zinc-900 translate-x-4'
    : 'bg-white translate-x-0.5';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg border ${surfaceClass}`}
    >
      <span className="font-medium text-left">{label}</span>
      <span
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${trackClass}`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 transform rounded-full transition-transform ${thumbClass}`}
        />
      </span>
    </button>
  );
}
