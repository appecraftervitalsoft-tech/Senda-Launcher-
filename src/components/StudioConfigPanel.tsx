import { useState } from 'react';
import { Lock, Plus, RotateCcw, Unlock } from 'lucide-react';
import type {
  ClockScaleOption,
  DisplayMode,
  FontScaleOption,
  IconStyleOption,
  LauncherConfig,
  LauncherTheme,
  LockClockStyle,
} from '../types/launcher';

interface StudioConfigPanelProps {
  config: LauncherConfig;
  isLocked: boolean;
  onToggleLock: () => void;
  onChangeConfig: (next: LauncherConfig) => void;
  onAddQuickApp: (name: string, packageName: string) => void;
  onResetAll: () => void;
}

export function StudioConfigPanel({
  config,
  isLocked,
  onToggleLock,
  onChangeConfig,
  onAddQuickApp,
  onResetAll,
}: StudioConfigPanelProps) {
  const [appName, setAppName] = useState('');
  const [packageName, setPackageName] = useState('');

  const update = <K extends keyof LauncherConfig>(key: K, value: LauncherConfig[K]) => {
    onChangeConfig({ ...config, [key]: value });
  };

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!appName.trim()) return;
    onAddQuickApp(appName.trim(), packageName.trim());
    setAppName('');
    setPackageName('');
  };

  const themes: { id: LauncherTheme; label: string }[] = [
    { id: 'amoled', label: 'Oscuro' },
    { id: 'paper', label: 'Claro' },
    { id: 'slate', label: 'Pizarra' },
    { id: 'ereader', label: 'E-Reader' },
  ];

  const displayModes: { id: DisplayMode; label: string }[] = [
    { id: 'text-only', label: 'Solo texto' },
    { id: 'monochrome-icon', label: 'Icono + texto' },
    { id: 'compact-grid', label: 'Cuadrícula' },
  ];

  const fontScales: { id: FontScaleOption; label: string }[] = [
    { id: 'small', label: 'Pequeña' },
    { id: 'medium', label: 'Normal' },
    { id: 'large', label: 'Grande' },
    { id: 'xlarge', label: 'Extra' },
  ];

  const clockScales: { id: ClockScaleOption; label: string }[] = [
    { id: 'small', label: 'Chico' },
    { id: 'medium', label: 'Mediano' },
    { id: 'large', label: 'Grande' },
    { id: 'xlarge', label: 'Giga' },
  ];

  const iconStyles: { id: IconStyleOption; label: string }[] = [
    { id: 'adapted', label: 'Adaptados' },
    { id: 'text-only', label: 'Solo texto' },
    { id: 'original', label: 'Originales' },
  ];

  const dockOptions: { count: 0 | 3 | 4 | 5; label: string }[] = [
    { count: 0, label: 'Sin dock' },
    { count: 3, label: '3 apps' },
    { count: 4, label: '4 apps' },
    { count: 5, label: '5 apps' },
  ];

  const lockStyles: { id: LockClockStyle; label: string }[] = [
    { id: 'iphone', label: 'iPhone' },
    { id: 'minimal', label: 'Minimal' },
    { id: 'editorial', label: 'Editorial' },
    { id: 'compact', label: 'Compacto' },
  ];

  return (
    <div className="space-y-7">
      {/* Custom Launcher Name */}
      <section className="space-y-2">
        <div className="flex items-baseline justify-between">
          <label htmlFor="launcher-name-input" className="text-sm font-semibold text-zinc-900">
            Nombre del launcher
          </label>
          <span className="text-xs text-zinc-500">Se aplica al APK</span>
        </div>
        <input
          id="launcher-name-input"
          type="text"
          maxLength={28}
          value={config.launcherName}
          onChange={(e) => update('launcherName', e.target.value)}
          placeholder="Senda Launcher"
          className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg outline-none focus:border-zinc-900 transition-colors"
        />
      </section>

      {/* Theme selector */}
      <section className="space-y-3 border-t border-zinc-200 pt-5">
        <div className="flex items-baseline justify-between">
          <h2 className="text-sm font-semibold text-zinc-900">Superficie y tema</h2>
          <span className="text-xs text-zinc-500">
            {config.theme === 'ereader' ? 'Tinta electrónica mate' : 'Sin fondos pesados'}
          </span>
        </div>
        <div className="grid grid-cols-4 gap-1 p-1 bg-zinc-200/70 rounded-lg">
          {themes.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => update('theme', t.id)}
              className={`py-2 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                config.theme === t.id
                  ? 'bg-white text-zinc-900 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Eye-care warmth slider shown in E-Reader mode */}
        {config.theme === 'ereader' && (
          <div className="pt-2 space-y-2 border-t border-zinc-100">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-zinc-800">
                Luz cálida (filtro visual)
              </span>
              <span className="font-mono text-zinc-500 tabular-nums">
                {config.readingWarmth}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={config.readingWarmth}
              onChange={(e) => update('readingWarmth', Number(e.target.value))}
              aria-label="Nivel de luz cálida para modo lectura"
              className="w-full accent-zinc-900 cursor-pointer"
            />
            <p className="text-[11px] text-zinc-500 leading-relaxed">
              Reduce la fatiga ocular con contraste de tinta mate, tipografía legible y transiciones sin destellos.
            </p>
          </div>
        )}
      </section>

      {/* Display style & typography */}
      <section className="space-y-4 border-t border-zinc-200 pt-5">
        <div className="space-y-2">
          <div className="flex items-baseline justify-between">
            <h2 className="text-sm font-semibold text-zinc-900">Tamaño de letra</h2>
            <span className="text-xs text-zinc-500">Legibilidad</span>
          </div>
          <div className="grid grid-cols-4 gap-1 p-1 bg-zinc-200/70 rounded-lg">
            {fontScales.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => update('fontScale', f.id)}
                className={`py-2 px-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  config.fontScale === f.id
                    ? 'bg-white text-zinc-900 shadow-sm'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-baseline justify-between">
            <h2 className="text-sm font-semibold text-zinc-900">Tamaño del reloj</h2>
            <span className="text-xs text-zinc-500">Inicio y bloqueo</span>
          </div>
          <div className="grid grid-cols-4 gap-1 p-1 bg-zinc-200/70 rounded-lg">
            {clockScales.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => update('clockScale', c.id)}
                className={`py-2 px-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  config.clockScale === c.id
                    ? 'bg-white text-zinc-900 shadow-sm'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-baseline justify-between">
            <h2 className="text-sm font-semibold text-zinc-900">Estilo de iconos</h2>
            <span className="text-xs text-zinc-500">Monocromo adaptativo</span>
          </div>
          <div className="grid grid-cols-3 gap-1 p-1 bg-zinc-200/70 rounded-lg">
            {iconStyles.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => update('iconStyle', s.id)}
                className={`py-2 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  config.iconStyle === s.id
                    ? 'bg-white text-zinc-900 shadow-sm'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-baseline justify-between">
            <h2 className="text-sm font-semibold text-zinc-900">Dock inferior</h2>
            <span className="text-xs text-zinc-500">Apps rápidas abajo</span>
          </div>
          <div className="grid grid-cols-4 gap-1 p-1 bg-zinc-200/70 rounded-lg">
            {dockOptions.map((d) => (
              <button
                key={d.count}
                type="button"
                onClick={() => update('dockCount', d.count)}
                className={`py-2 px-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  config.dockCount === d.count
                    ? 'bg-white text-zinc-900 shadow-sm'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-baseline justify-between">
            <h2 className="text-sm font-semibold text-zinc-900">Disposición</h2>
            <span className="text-xs text-zinc-500">Lista o cuadrícula</span>
          </div>
          <div className="grid grid-cols-3 gap-1 p-1 bg-zinc-200/70 rounded-lg">
            {displayModes.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => update('displayMode', m.id)}
                className={`py-2 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  config.displayMode === m.id
                    ? 'bg-white text-zinc-900 shadow-sm'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Lock Screen Configuration */}
      <section className="space-y-3 border-t border-zinc-200 pt-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900">Pantalla de bloqueo</h2>
            <p className="text-xs text-zinc-500">Vista previa e-ink o minimalista</p>
          </div>
          <button
            type="button"
            onClick={onToggleLock}
            disabled={!config.lockScreenEnabled && !isLocked}
            className="inline-flex items-center gap-1.5 py-1.5 px-3 text-xs font-medium bg-zinc-900 text-white rounded-lg hover:bg-zinc-800 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
          >
            {isLocked ? (
              <>
                <Unlock className="w-3.5 h-3.5" />
                <span>Desbloquear</span>
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5" />
                <span>Probar bloqueo</span>
              </>
            )}
          </button>
        </div>

        <ToggleRow
          label="Activar pantalla de bloqueo"
          hint="Muestra el bloqueo al pulsar encendido"
          checked={config.lockScreenEnabled}
          onChange={(v) => update('lockScreenEnabled', v)}
        />

        {config.lockScreenEnabled && (
          <div className="space-y-3 pt-1">
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-zinc-700">Estilo del reloj</span>
              <div className="grid grid-cols-4 gap-1 p-1 bg-zinc-200/70 rounded-lg">
                {lockStyles.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => update('lockClockStyle', s.id)}
                    className={`py-1.5 px-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      config.lockClockStyle === s.id
                        ? 'bg-white text-zinc-900 shadow-sm'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="lock-message-input"
                className="text-xs font-medium text-zinc-700"
              >
                Recordatorio en bloqueo
              </label>
              <input
                id="lock-message-input"
                type="text"
                maxLength={60}
                value={config.lockMessage}
                onChange={(e) => update('lockMessage', e.target.value)}
                placeholder="Ej. Menos pantalla, más foco"
                className="w-full px-3 py-1.5 text-xs bg-white border border-zinc-200 rounded-lg outline-none focus:border-zinc-900 transition-colors"
              />
            </div>

            <ToggleRow
              label="Desbloqueo por huella"
              hint="Usa el lector biométrico de Android al desbloquear"
              checked={config.fingerprintUnlock}
              onChange={(v) => update('fingerprintUnlock', v)}
            />
            <ToggleRow
              label="Resumen de avisos"
              hint="Muestra alertas en texto limpio sin iconos"
              checked={config.lockShowNotifications}
              onChange={(v) => update('lockShowNotifications', v)}
            />
            <ToggleRow
              label="Accesos rápidos inferiores"
              hint="Teléfono y Cámara desde el bloqueo"
              checked={config.lockShowQuickActions}
              onChange={(v) => update('lockShowQuickActions', v)}
            />
          </div>
        )}
      </section>

      {/* Behavior toggles */}
      <section className="space-y-2 border-t border-zinc-200 pt-5">
        <h2 className="text-sm font-semibold text-zinc-900 mb-2">Comportamiento</h2>

        <ToggleRow
          label="Mostrar 3 recientes"
          hint="Junto a Fijadas para volver rápido"
          checked={config.showRecents}
          onChange={(v) => update('showRecents', v)}
        />
        <ToggleRow
          label="Modo enfoque"
          hint="Oculta automáticamente Social y Juegos"
          checked={config.focusMode}
          onChange={(v) => update('focusMode', v)}
        />
        <ToggleRow
          label="Ordenar por uso"
          hint="Prioriza apps más abiertas arriba"
          checked={config.autoSortByUsage}
          onChange={(v) => update('autoSortByUsage', v)}
        />
        <ToggleRow
          label="Contadores de categoría"
          hint="Muestra el total junto a cada grupo"
          checked={config.showCategoryCounts}
          onChange={(v) => update('showCategoryCounts', v)}
        />
        <ToggleRow
          label="Búsqueda en zona del pulgar"
          hint="Barra inferior para una sola mano"
          checked={config.thumbSearchEnabled}
          onChange={(v) => update('thumbSearchEnabled', v)}
        />
        <ToggleRow
          label="Formato 24 horas"
          hint="Reloj minimalista superior"
          checked={config.clock24h}
          onChange={(v) => update('clock24h', v)}
        />
        <ToggleRow
          label="Sector de notificaciones"
          hint="Muestra avisos discretos en la pantalla principal"
          checked={config.showNotificationsPanel}
          onChange={(v) => update('showNotificationsPanel', v)}
        />
        <ToggleRow
          label="Clima en pantalla"
          hint="Temperatura y estado discreto junto al reloj"
          checked={config.showWeather}
          onChange={(v) => update('showWeather', v)}
        />
        {config.showWeather && (
          <div className="pt-1 pb-2 space-y-2.5">
            <ToggleRow
              label="Icono de clima grande al lado del reloj"
              hint="Muestra el estado y temperatura en grande junto a la hora"
              checked={Boolean(config.weatherBesideClock)}
              onChange={(v) => update('weatherBesideClock', v)}
            />
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={config.weatherCity}
                onChange={(e) => update('weatherCity', e.target.value)}
                placeholder="Ciudad (vacío = GPS en teléfono)"
                aria-label="Ciudad para el clima"
                className="flex-1 px-3 py-1.5 text-xs bg-white border border-zinc-200 rounded-lg outline-none focus:border-zinc-900 transition-colors"
              />
              <div className="grid grid-cols-2 gap-0.5 p-0.5 bg-zinc-200/70 rounded-lg shrink-0">
                {(['C', 'F'] as const).map((unit) => (
                  <button
                    key={unit}
                    type="button"
                    onClick={() => update('weatherUnit', unit)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                      config.weatherUnit === unit
                        ? 'bg-white text-zinc-900 shadow-sm'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    °{unit}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="weather-source-select" className="text-xs text-zinc-500 shrink-0">
                Fuente:
              </label>
              <select
                id="weather-source-select"
                value={config.weatherSource}
                onChange={(e) =>
                  update('weatherSource', e.target.value as LauncherConfig['weatherSource'])
                }
                className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-zinc-200 rounded-lg outline-none focus:border-zinc-900"
              >
                <option value="auto">Automático (o Tiempo & Radar)</option>
                <option value="icon">DWD ICON (WetterOnline)</option>
                <option value="ecmwf">ECMWF (Global)</option>
                <option value="gfs">NOAA GFS</option>
                <option value="metno">MET Norway</option>
              </select>
            </div>
          </div>
        )}
      </section>

      {/* Quick classify test */}
      <section className="border-t border-zinc-200 pt-6 space-y-3">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900">Probar autoclasificador</h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Añade una app y el motor la ubicará en su categoría al instante.
          </p>
        </div>

        <form onSubmit={handleQuickAdd} className="space-y-2.5">
          <input
            type="text"
            value={appName}
            onChange={(e) => setAppName(e.target.value)}
            placeholder="Nombre (ej. Mercado Libre, Duolingo)"
            className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg outline-none focus:border-zinc-900 transition-colors"
          />
          <input
            type="text"
            value={packageName}
            onChange={(e) => setPackageName(e.target.value)}
            placeholder="Paquete opcional (ej. com.mercadolibre)"
            className="w-full px-3 py-2 text-xs font-mono bg-white border border-zinc-200 rounded-lg outline-none focus:border-zinc-900 transition-colors"
          />
          <div className="flex items-center gap-2 pt-1">
            <button
              type="submit"
              disabled={!appName.trim()}
              className="flex-1 inline-flex items-center justify-center gap-2 py-2 px-4 text-xs font-medium bg-zinc-900 text-white rounded-lg hover:bg-zinc-800 disabled:opacity-40 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Clasificar y añadir</span>
            </button>
            <button
              type="button"
              onClick={onResetAll}
              title="Restaurar apps y ajustes predeterminados"
              className="inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium text-zinc-600 bg-white border border-zinc-200 rounded-lg hover:text-zinc-900 hover:border-zinc-300 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restaurar</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

function ToggleRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="w-full flex items-center justify-between gap-4 py-2 text-left group"
    >
      <div>
        <div className="text-sm font-medium text-zinc-900 group-hover:text-zinc-700">
          {label}
        </div>
        <div className="text-xs text-zinc-500">{hint}</div>
      </div>
      <span
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
          checked ? 'bg-zinc-900' : 'bg-zinc-300'
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
            checked ? 'translate-x-4.5' : 'translate-x-1'
          }`}
        />
      </span>
    </button>
  );
}
