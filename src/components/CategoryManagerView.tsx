import { useMemo, useState } from 'react';
import { Eye, EyeOff, Pin, RotateCcw, Search, Upload } from 'lucide-react';
import type { AppCategory, LauncherApp } from '../types/launcher';
import { ALL_CATEGORIES, DEFAULT_CATEGORY_RULES } from '../utils/categorizer';
import { AppIconGlyph } from './AppIconGlyph';

interface CategoryManagerViewProps {
  apps: LauncherApp[];
  onChangeAppCategory: (id: string, category: AppCategory) => void;
  onTogglePin: (id: string) => void;
  onToggleHidden: (id: string) => void;
  onResetCategoryOverrides: () => void;
  onImportPackages: (rawText: string) => number;
}

const SAMPLE_ADB_OUTPUT = `package:com.whatsapp
package:com.mercadopago.wallet
package:com.spotify.music
package:md.obsidian
package:com.ubercab
package:com.strava
package:org.mozilla.firefox
package:com.wallapop
package:com.duolingo`;

export function CategoryManagerView({
  apps,
  onChangeAppCategory,
  onTogglePin,
  onToggleHidden,
  onResetCategoryOverrides,
  onImportPackages,
}: CategoryManagerViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<'Todas' | AppCategory>('Todas');
  const [search, setSearch] = useState('');
  const [showImporter, setShowImporter] = useState(false);
  const [adbText, setAdbText] = useState('');
  const [importFeedback, setImportFeedback] = useState<string | null>(null);

  const categoryCounts = useMemo(() => {
    const counts = new Map<AppCategory, number>();
    for (const cat of ALL_CATEGORIES) counts.set(cat, 0);
    for (const app of apps) {
      counts.set(app.category, (counts.get(app.category) ?? 0) + 1);
    }
    return counts;
  }, [apps]);

  const filteredApps = useMemo(() => {
    const q = search.trim().toLowerCase();
    return apps
      .filter((app) => {
        if (selectedCategory !== 'Todas' && app.category !== selectedCategory) {
          return false;
        }
        if (!q) return true;
        return (
          app.name.toLowerCase().includes(q) ||
          app.packageName.toLowerCase().includes(q) ||
          app.matchReason.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return a.name.localeCompare(b.name, 'es');
      });
  }, [apps, selectedCategory, search]);

  const overrideCount = useMemo(
    () => apps.filter((a) => a.category !== a.autoCategory).length,
    [apps]
  );

  const handleImportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adbText.trim()) return;
    const count = onImportPackages(adbText);
    setImportFeedback(`Se clasificaron e importaron ${count} aplicaciones nuevas.`);
    setAdbText('');
  };

  return (
    <div className="space-y-8">
      {/* Header row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-zinc-200 pb-6">
        <div className="space-y-1 max-w-2xl">
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Motor de categorización automática
          </h1>
          <p className="text-sm text-zinc-600">
            Cada aplicación se clasifica sin conexión mediante prefijos de paquete, la API nativa{' '}
            <span className="font-mono text-xs text-zinc-800">ApplicationInfo.category</span> y
            diccionarios bilingües. Puedes ajustar cualquier categoría y el cambio se exportará al código Kotlin.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {overrideCount > 0 && (
            <button
              type="button"
              onClick={onResetCategoryOverrides}
              className="inline-flex items-center gap-1.5 py-2 px-3.5 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 rounded-lg hover:border-zinc-300 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restaurar ({overrideCount})</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setShowImporter(!showImporter);
              setImportFeedback(null);
            }}
            className="inline-flex items-center gap-2 py-2 px-4 text-xs font-medium bg-zinc-900 text-white rounded-lg hover:bg-zinc-800 transition-colors whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Importar paquetes ADB</span>
          </button>
        </div>
      </div>

      {/* Optional ADB batch importer */}
      {showImporter && (
        <form
          onSubmit={handleImportSubmit}
          className="bg-white border border-zinc-200 rounded-xl p-5 space-y-3"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-zinc-900">
                Importar aplicaciones reales desde Android
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Ejecuta <span className="font-mono text-zinc-800">adb shell pm list packages -3</span> y pega aquí las líneas o nombres de apps.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAdbText(SAMPLE_ADB_OUTPUT)}
              className="text-xs font-medium text-zinc-700 underline underline-offset-4 hover:text-zinc-900 self-start sm:self-auto"
            >
              Cargar ejemplo real
            </button>
          </div>

          <textarea
            rows={4}
            value={adbText}
            onChange={(e) => setAdbText(e.target.value)}
            placeholder="package:com.whatsapp&#10;package:com.mercadopago.wallet&#10;Spotify"
            className="w-full p-3 text-xs font-mono bg-[#F9F9F7] border border-zinc-200 rounded-lg outline-none focus:border-zinc-900"
          />

          <div className="flex items-center justify-between gap-4">
            <span className="text-xs text-zinc-600">
              {importFeedback ?? 'Las apps duplicadas por paquete se omitirán automáticamente.'}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowImporter(false)}
                className="py-2 px-3 text-xs font-medium text-zinc-600 hover:text-zinc-900"
              >
                Cerrar
              </button>
              <button
                type="submit"
                disabled={!adbText.trim()}
                className="py-2 px-4 text-xs font-medium bg-zinc-900 text-white rounded-lg hover:bg-zinc-800 disabled:opacity-40"
              >
                Clasificar e importar
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Filter & search bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('Todas')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              selectedCategory === 'Todas'
                ? 'bg-zinc-900 text-white'
                : 'bg-white border border-zinc-200 text-zinc-600 hover:text-zinc-900'
            }`}
          >
            Todas ({apps.length})
          </button>
          {ALL_CATEGORIES.map((cat) => {
            const count = categoryCounts.get(cat) ?? 0;
            if (count === 0) return null;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  selectedCategory === cat
                    ? 'bg-zinc-900 text-white'
                    : 'bg-white border border-zinc-200 text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72 shrink-0">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrar por nombre o paquete..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-zinc-200 rounded-lg outline-none focus:border-zinc-900"
          />
        </div>
      </div>

      {/* High-density app classification table */}
      <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-200 text-xs font-medium text-zinc-500 bg-[#FAFAF8]">
                <th className="py-3 px-4">Aplicación</th>
                <th className="py-3 px-4">Paquete Android</th>
                <th className="py-3 px-4">Regla detectada</th>
                <th className="py-3 px-4">Categoría asignada</th>
                <th className="py-3 px-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 text-sm">
              {filteredApps.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-xs text-zinc-500">
                    No se encontraron aplicaciones con ese criterio.
                  </td>
                </tr>
              ) : (
                filteredApps.map((app) => {
                  const isManual = app.category !== app.autoCategory;
                  return (
                    <tr key={app.id} className="hover:bg-zinc-50/80 transition-colors">
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-3">
                          <span className="w-7 h-7 rounded-md bg-zinc-100 flex items-center justify-center text-zinc-700 shrink-0">
                            <AppIconGlyph iconKey={app.iconKey} className="w-3.5 h-3.5" />
                          </span>
                          <span className={`font-medium ${app.hidden ? 'line-through text-zinc-400' : 'text-zinc-900'}`}>
                            {app.name}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 px-4 font-mono text-xs text-zinc-500">
                        {app.packageName}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-zinc-600">
                        {isManual ? (
                          <span className="text-zinc-900 font-medium">
                            Ajuste manual (auto: {app.autoCategory})
                          </span>
                        ) : (
                          <span>{app.matchReason}</span>
                        )}
                      </td>
                      <td className="py-2.5 px-4">
                        <select
                          aria-label={`Categoría de ${app.name}`}
                          value={app.category}
                          onChange={(e) =>
                            onChangeAppCategory(app.id, e.target.value as AppCategory)
                          }
                          className="text-xs font-medium text-zinc-800 bg-white border border-zinc-200 rounded-md px-2.5 py-1.5 outline-none focus:border-zinc-900"
                        >
                          {ALL_CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onTogglePin(app.id)}
                            title={app.pinned ? 'Desfijar del inicio' : 'Fijar en el inicio'}
                            className={`p-1.5 rounded-md transition-colors ${
                              app.pinned
                                ? 'bg-zinc-900 text-white'
                                : 'text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100'
                            }`}
                          >
                            <Pin className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleHidden(app.id)}
                            title={app.hidden ? 'Mostrar aplicación' : 'Ocultar aplicación'}
                            className={`p-1.5 rounded-md transition-colors ${
                              app.hidden
                                ? 'bg-zinc-200 text-zinc-800'
                                : 'text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100'
                            }`}
                          >
                            {app.hidden ? (
                              <EyeOff className="w-3.5 h-3.5" />
                            ) : (
                              <Eye className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Transparent rules summary */}
      <div className="pt-2">
        <h2 className="text-sm font-semibold text-zinc-900 mb-3">
          Taxonomía de reglas integrada
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-4 border-t border-zinc-200 pt-4">
          {DEFAULT_CATEGORY_RULES.map((rule) => (
            <div key={rule.category} className="space-y-1">
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-medium text-zinc-900">{rule.category}</span>
                <span className="text-xs text-zinc-500 tabular-nums">
                  {categoryCounts.get(rule.category) ?? 0} apps
                </span>
              </div>
              <p className="text-xs text-zinc-500 leading-relaxed">{rule.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
