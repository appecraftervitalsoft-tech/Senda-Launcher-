import type {
  AndroidCategoryFlag,
  AppCategory,
  CategoryRule,
  LauncherApp,
} from '../types/launcher';

export const ALL_CATEGORIES: AppCategory[] = [
  'Comunicación',
  'Productividad',
  'Finanzas',
  'Multimedia',
  'Viajes',
  'Salud',
  'Social',
  'Compras',
  'Utilidades',
  'Juegos',
  'Sistema',
];

export const DEFAULT_CATEGORY_RULES: CategoryRule[] = [
  {
    category: 'Comunicación',
    packagePrefixes: [
      'com.whatsapp',
      'org.telegram',
      'org.thoughtcrime.securesms',
      'com.google.android.gm',
      'com.google.android.dialer',
      'com.google.android.apps.messaging',
      'com.discord',
      'com.slack',
      'com.microsoft.teams',
      'us.zoom',
    ],
    keywords: [
      'whatsapp',
      'telegram',
      'signal',
      'mail',
      'correo',
      'gmail',
      'outlook',
      'mensajes',
      'teléfono',
      'phone',
      'dialer',
      'chat',
      'slack',
      'discord',
      'zoom',
      'meet',
      'sms',
    ],
    androidFlags: [],
    description: 'Mensajería instantánea, correo electrónico, llamadas y reuniones.',
  },
  {
    category: 'Finanzas',
    packagePrefixes: [
      'com.bbva',
      'com.santander',
      'com.mercadopago',
      'com.revolut',
      'com.paypal',
      'com.nu.',
      'com.binance',
      'com.coinbase',
      'com.wise',
    ],
    keywords: [
      'banco',
      'bank',
      'bbva',
      'santander',
      'wallet',
      'billetera',
      'pago',
      'pay',
      'mercadopago',
      'paypal',
      'revolut',
      'wise',
      'cripto',
      'finanzas',
      'gastos',
      'dinero',
      'nubank',
      'bizum',
    ],
    androidFlags: [],
    description: 'Banca móvil, billeteras digitales, pagos y control de gastos.',
  },
  {
    category: 'Productividad',
    packagePrefixes: [
      'notion.id',
      'com.google.android.keep',
      'com.google.android.calendar',
      'com.google.android.apps.docs',
      'com.todoist',
      'md.obsidian',
      'com.microsoft.office',
      'com.trello',
      'com.evernote',
    ],
    keywords: [
      'notion',
      'keep',
      'notas',
      'notes',
      'obsidian',
      'calendario',
      'calendar',
      'docs',
      'sheets',
      'drive',
      'todo',
      'tareas',
      'todoist',
      'office',
      'pdf',
      'scanner',
      'agenda',
      'trello',
    ],
    androidFlags: ['CATEGORY_PRODUCTIVITY', 'CATEGORY_NEWS'],
    description: 'Notas, calendarios, documentos, listas de tareas y lectura.',
  },
  {
    category: 'Multimedia',
    packagePrefixes: [
      'com.spotify',
      'com.google.android.youtube',
      'com.netflix',
      'au.com.shiftyjelly.pocketcasts',
      'com.apple.android.music',
      'com.amazon.avod',
      'org.videolan.vlc',
      'com.google.android.apps.photos',
    ],
    keywords: [
      'spotify',
      'youtube',
      'music',
      'música',
      'podcast',
      'netflix',
      'prime video',
      'disney',
      'vlc',
      'radio',
      'cámara',
      'camera',
      'galería',
      'fotos',
      'photos',
      'audible',
      'kindle',
    ],
    androidFlags: ['CATEGORY_AUDIO', 'CATEGORY_VIDEO', 'CATEGORY_IMAGE'],
    description: 'Música, podcasts, streaming de vídeo, fotografía y lectura.',
  },
  {
    category: 'Viajes',
    packagePrefixes: [
      'com.google.android.apps.maps',
      'com.ubercab',
      'com.waze',
      'com.cabify',
      'com.airbnb',
      'com.booking',
      'com.citymapper',
      'com.moovit',
    ],
    keywords: [
      'maps',
      'mapas',
      'uber',
      'cabify',
      'waze',
      'metro',
      'bus',
      'renfe',
      'vuelo',
      'flight',
      'airbnb',
      'booking',
      'hotel',
      'ruta',
      'gps',
    ],
    androidFlags: ['CATEGORY_MAPS'],
    description: 'Navegación GPS, transporte urbano, vuelos y alojamientos.',
  },
  {
    category: 'Salud',
    packagePrefixes: [
      'com.strava',
      'com.xiaomi.hm.health',
      'com.google.android.apps.fitness',
      'com.calm',
      'com.headspace',
      'com.nike.plusgps',
      'com.garmin',
    ],
    keywords: [
      'strava',
      'fit',
      'salud',
      'health',
      'calm',
      'medit',
      'sleep',
      'sueño',
      'gym',
      'entreno',
      'garmin',
      'pasos',
      'correr',
      'running',
    ],
    androidFlags: [],
    description: 'Actividad física, sueño, meditación y bienestar diario.',
  },
  {
    category: 'Social',
    packagePrefixes: [
      'com.instagram.android',
      'com.twitter.android',
      'com.zhiliaoapp.musically',
      'com.linkedin.android',
      'com.reddit.frontpage',
      'com.facebook.katana',
      'com.threads',
    ],
    keywords: [
      'instagram',
      'tiktok',
      'twitter',
      'linkedin',
      'reddit',
      'facebook',
      'threads',
      'bluesky',
      'mastodon',
      'social',
      'comunidad',
    ],
    androidFlags: ['CATEGORY_SOCIAL'],
    description: 'Redes sociales y comunidades (ocultables en modo enfoque).',
  },
  {
    category: 'Compras',
    packagePrefixes: [
      'com.amazon.mShop',
      'com.mercadolibre',
      'com.wallapop',
      'com.ebay',
      'com.aliexpress',
      'com.inditex',
    ],
    keywords: [
      'amazon',
      'mercadolibre',
      'wallapop',
      'tienda',
      'shop',
      'store',
      'comprar',
      'supermercado',
      'delivery',
      'glovo',
      'rappi',
      'pedidos',
    ],
    androidFlags: [],
    description: 'Comercio electrónico, pedidos a domicilio y compraventa.',
  },
  {
    category: 'Juegos',
    packagePrefixes: [
      'com.supercell',
      'com.mojang',
      'com.chess',
      'com.nintendo',
      'com.king.',
      'com.riotgames',
    ],
    keywords: [
      'game',
      'juego',
      'chess',
      'ajedrez',
      'sudoku',
      'puzzle',
      'minecraft',
      'brawl',
      'clash',
      'arcade',
    ],
    androidFlags: ['CATEGORY_GAME'],
    description: 'Videojuegos y pasatiempos.',
  },
  {
    category: 'Sistema',
    packagePrefixes: [
      'com.android.settings',
      'com.google.android.deskclock',
      'com.android.vending',
      'com.google.android.documentsui',
      'com.android.systemui',
    ],
    keywords: [
      'ajustes',
      'settings',
      'configuración',
      'play store',
      'reloj',
      'clock',
      'alarma',
      'archivos',
      'files',
      'batería',
      'sistema',
    ],
    androidFlags: [],
    description: 'Configuración del dispositivo, reloj, archivos y tienda.',
  },
  {
    category: 'Utilidades',
    packagePrefixes: [
      'com.google.android.calculator',
      'org.mozilla.firefox',
      'com.android.chrome',
      'com.brave.browser',
      'com.bitwarden',
      'com.onepassword',
      'com.duolingo',
    ],
    keywords: [
      'calculadora',
      'calculator',
      'chrome',
      'firefox',
      'brave',
      'browser',
      'navegador',
      'bitwarden',
      '1password',
      'contraseñas',
      'linterna',
      'clima',
      'tiempo',
      'weather',
      'traductor',
      'translate',
      'authenticator',
      'duolingo',
    ],
    androidFlags: ['CATEGORY_UNDEFINED'],
    description: 'Navegadores, gestores de claves, calculadora, clima y herramientas.',
  },
];

export function classifyApp(
  name: string,
  packageName: string,
  androidFlag: AndroidCategoryFlag = 'CATEGORY_UNDEFINED',
  rules: CategoryRule[] = DEFAULT_CATEGORY_RULES
): { category: AppCategory; reason: string } {
  const pkg = packageName.trim().toLowerCase();
  const label = name.trim().toLowerCase();

  // 1. Package prefix match (highest precision)
  for (const rule of rules) {
    for (const prefix of rule.packagePrefixes) {
      if (pkg.startsWith(prefix.toLowerCase())) {
        return {
          category: rule.category,
          reason: `Prefijo de paquete (${prefix})`,
        };
      }
    }
  }

  // 2. Android ApplicationInfo.category API flag
  if (androidFlag !== 'CATEGORY_UNDEFINED') {
    for (const rule of rules) {
      if (rule.androidFlags.includes(androidFlag)) {
        return {
          category: rule.category,
          reason: `Android API (${androidFlag})`,
        };
      }
    }
  }

  // 3. Name or package keyword match
  for (const rule of rules) {
    for (const kw of rule.keywords) {
      const k = kw.toLowerCase();
      if (label.includes(k) || pkg.includes(k)) {
        return {
          category: rule.category,
          reason: `Palabra clave ("${kw}")`,
        };
      }
    }
  }

  // 4. Fallback
  return {
    category: 'Utilidades',
    reason: 'Clasificación general predeterminada',
  };
}

interface SeedAppDef {
  name: string;
  packageName: string;
  iconKey: string;
  androidFlag: AndroidCategoryFlag;
  pinned?: boolean;
  launchCount?: number;
}

const SEED_APPS: SeedAppDef[] = [
  { name: 'Teléfono', packageName: 'com.google.android.dialer', iconKey: 'phone', androidFlag: 'CATEGORY_UNDEFINED', pinned: true, launchCount: 42 },
  { name: 'WhatsApp', packageName: 'com.whatsapp', iconKey: 'message', androidFlag: 'CATEGORY_SOCIAL', pinned: true, launchCount: 89 },
  { name: 'Gmail', packageName: 'com.google.android.gm', iconKey: 'mail', androidFlag: 'CATEGORY_PRODUCTIVITY', launchCount: 31 },
  { name: 'Telegram', packageName: 'org.telegram.messenger', iconKey: 'send', androidFlag: 'CATEGORY_SOCIAL', launchCount: 24 },
  { name: 'Signal', packageName: 'org.thoughtcrime.securesms', iconKey: 'shield', androidFlag: 'CATEGORY_SOCIAL', launchCount: 11 },
  { name: 'Slack', packageName: 'com.slack', iconKey: 'hash', androidFlag: 'CATEGORY_PRODUCTIVITY', launchCount: 18 },

  { name: 'Notion', packageName: 'notion.id', iconKey: 'file-text', androidFlag: 'CATEGORY_PRODUCTIVITY', pinned: true, launchCount: 36 },
  { name: 'Calendario', packageName: 'com.google.android.calendar', iconKey: 'calendar', androidFlag: 'CATEGORY_PRODUCTIVITY', pinned: true, launchCount: 29 },
  { name: 'Google Keep', packageName: 'com.google.android.keep', iconKey: 'sticky-note', androidFlag: 'CATEGORY_PRODUCTIVITY', launchCount: 19 },
  { name: 'Todoist', packageName: 'com.todoist', iconKey: 'check-square', androidFlag: 'CATEGORY_PRODUCTIVITY', launchCount: 14 },
  { name: 'Obsidian', packageName: 'md.obsidian', iconKey: 'book-open', androidFlag: 'CATEGORY_PRODUCTIVITY', launchCount: 22 },

  { name: 'BBVA', packageName: 'com.bbva.bbvacontigo', iconKey: 'landmark', androidFlag: 'CATEGORY_UNDEFINED', launchCount: 15 },
  { name: 'Mercado Pago', packageName: 'com.mercadopago.wallet', iconKey: 'wallet', androidFlag: 'CATEGORY_UNDEFINED', launchCount: 27 },
  { name: 'Revolut', packageName: 'com.revolut.revolut', iconKey: 'credit-card', androidFlag: 'CATEGORY_UNDEFINED', launchCount: 9 },

  { name: 'Spotify', packageName: 'com.spotify.music', iconKey: 'music', androidFlag: 'CATEGORY_AUDIO', pinned: true, launchCount: 64 },
  { name: 'YouTube', packageName: 'com.google.android.youtube', iconKey: 'play', androidFlag: 'CATEGORY_VIDEO', launchCount: 38 },
  { name: 'Cámara', packageName: 'com.android.camera2', iconKey: 'camera', androidFlag: 'CATEGORY_IMAGE', pinned: true, launchCount: 25 },
  { name: 'Pocket Casts', packageName: 'au.com.shiftyjelly.pocketcasts', iconKey: 'headphones', androidFlag: 'CATEGORY_AUDIO', launchCount: 17 },
  { name: 'Google Fotos', packageName: 'com.google.android.apps.photos', iconKey: 'image', androidFlag: 'CATEGORY_IMAGE', launchCount: 12 },

  { name: 'Google Maps', packageName: 'com.google.android.apps.maps', iconKey: 'map-pin', androidFlag: 'CATEGORY_MAPS', launchCount: 21 },
  { name: 'Uber', packageName: 'com.ubercab', iconKey: 'car', androidFlag: 'CATEGORY_MAPS', launchCount: 7 },

  { name: 'Strava', packageName: 'com.strava', iconKey: 'activity', androidFlag: 'CATEGORY_UNDEFINED', launchCount: 13 },
  { name: 'Calm', packageName: 'com.calm.android', iconKey: 'wind', androidFlag: 'CATEGORY_UNDEFINED', launchCount: 8 },

  { name: 'Instagram', packageName: 'com.instagram.android', iconKey: 'aperture', androidFlag: 'CATEGORY_SOCIAL', launchCount: 20 },
  { name: 'Reddit', packageName: 'com.reddit.frontpage', iconKey: 'globe', androidFlag: 'CATEGORY_SOCIAL', launchCount: 10 },

  { name: 'Amazon', packageName: 'com.amazon.mShop.android.shopping', iconKey: 'shopping-bag', androidFlag: 'CATEGORY_UNDEFINED', launchCount: 6 },
  { name: 'Firefox', packageName: 'org.mozilla.firefox', iconKey: 'compass', androidFlag: 'CATEGORY_UNDEFINED', launchCount: 33 },
  { name: 'Bitwarden', packageName: 'com.x8bit.bitwarden', iconKey: 'key', androidFlag: 'CATEGORY_UNDEFINED', launchCount: 16 },
  { name: 'Calculadora', packageName: 'com.google.android.calculator', iconKey: 'calculator', androidFlag: 'CATEGORY_UNDEFINED', launchCount: 9 },
  { name: 'Tiempo & Radar', packageName: 'de.wetteronline.wetterapp', iconKey: 'wind', androidFlag: 'CATEGORY_UNDEFINED', launchCount: 18 },

  { name: 'Ajustes', packageName: 'com.android.settings', iconKey: 'settings', androidFlag: 'CATEGORY_UNDEFINED', launchCount: 14 },
  { name: 'Reloj', packageName: 'com.google.android.deskclock', iconKey: 'clock', androidFlag: 'CATEGORY_UNDEFINED', launchCount: 11 },
  { name: 'Archivos', packageName: 'com.google.android.documentsui', iconKey: 'folder', androidFlag: 'CATEGORY_UNDEFINED', launchCount: 7 },
  { name: 'Ajedrez', packageName: 'com.chess', iconKey: 'gamepad', androidFlag: 'CATEGORY_GAME', launchCount: 5 },
];

const INITIAL_RECENTS = new Map<string, number>([
  ['com.google.android.gm', 3000],
  ['com.mercadopago.wallet', 2000],
  ['com.google.android.apps.maps', 1000],
]);

export function createInitialApps(): LauncherApp[] {
  const baseTime = Date.now() - 10000;
  return SEED_APPS.map((item, idx) => {
    const result = classifyApp(item.name, item.packageName, item.androidFlag);
    const recentOffset = INITIAL_RECENTS.get(item.packageName);
    return {
      id: `app-${idx}-${item.packageName}`,
      name: item.name,
      packageName: item.packageName,
      iconKey: item.iconKey,
      category: result.category,
      autoCategory: result.category,
      matchReason: result.reason,
      androidFlag: item.androidFlag,
      pinned: Boolean(item.pinned),
      hidden: false,
      launchCount: item.launchCount ?? 1,
      lastLaunchedAt: recentOffset ? baseTime + recentOffset : undefined,
    };
  });
}

function humanizePackageName(pkg: string): string {
  const clean = pkg.replace(/^package:/i, '').trim();
  const parts = clean.split('.').filter(Boolean);
  const ignored = new Set(['com', 'org', 'net', 'io', 'app', 'apps', 'android', 'google', 'mobile', 'client']);
  const meaningful = parts.filter((p) => !ignored.has(p.toLowerCase()));
  const raw = meaningful.length > 0 ? meaningful[meaningful.length - 1] : parts[parts.length - 1] || clean;
  return raw
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function inferIconKey(category: AppCategory): string {
  switch (category) {
    case 'Comunicación':
      return 'message';
    case 'Productividad':
      return 'file-text';
    case 'Finanzas':
      return 'wallet';
    case 'Multimedia':
      return 'play';
    case 'Viajes':
      return 'map-pin';
    case 'Salud':
      return 'activity';
    case 'Social':
      return 'globe';
    case 'Compras':
      return 'shopping-bag';
    case 'Juegos':
      return 'gamepad';
    case 'Sistema':
      return 'settings';
    default:
      return 'box';
  }
}

export function parseAdbOrAppList(
  rawText: string,
  rules: CategoryRule[] = DEFAULT_CATEGORY_RULES
): LauncherApp[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  return lines.map((line, index) => {
    const cleanLine = line.replace(/^package:/i, '').trim();
    const looksLikePackage = /^[a-z0-9_]+(\.[a-z0-9_]+)+$/i.test(cleanLine);

    const packageName = looksLikePackage
      ? cleanLine
      : `com.user.${cleanLine.toLowerCase().replace(/[^a-z0-9]+/g, '.')}`;
    const name = looksLikePackage ? humanizePackageName(cleanLine) : cleanLine;

    const { category, reason } = classifyApp(name, packageName, 'CATEGORY_UNDEFINED', rules);

    return {
      id: `imported-${Date.now()}-${index}`,
      name,
      packageName,
      iconKey: inferIconKey(category),
      category,
      autoCategory: category,
      matchReason: reason,
      androidFlag: 'CATEGORY_UNDEFINED',
      pinned: false,
      hidden: false,
      launchCount: 0,
    };
  });
}
