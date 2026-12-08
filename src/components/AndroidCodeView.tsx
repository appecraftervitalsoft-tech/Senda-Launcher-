import { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2 } from 'lucide-react';
import type { LauncherApp, LauncherConfig } from '../types/launcher';
import { generateAndroidProjectFiles } from '../utils/androidExport';

interface AndroidCodeViewProps {
  config: LauncherConfig;
  apps: LauncherApp[];
  onDownloadZip: () => void;
}

export function AndroidCodeView({
  config,
  apps,
  onDownloadZip,
}: AndroidCodeViewProps) {
  const files = useMemo(
    () => generateAndroidProjectFiles(config, apps),
    [config, apps]
  );

  const [activePath, setActivePath] = useState(files[0].path);
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  const activeFile = useMemo(
    () => files.find((f) => f.path === activePath) ?? files[0],
    [files, activePath]
  );

  const handleCopy = async () => {
    await navigator.clipboard.writeText(activeFile.content);
    setCopiedPath(activeFile.path);
    window.setTimeout(() => setCopiedPath(null), 1600);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-zinc-200 pb-6">
        <div className="space-y-1 max-w-2xl">
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Código fuente Android (Kotlin + Jetpack Compose)
          </h1>
          <p className="text-sm text-zinc-600">
            Proyecto nativo listo para compilar en Android Studio. Incluye tu tema{' '}
            <span className="font-medium text-zinc-900">{config.theme}</span>, las apps fijadas y
            cualquier categoría que hayas ajustado manualmente.
          </p>
        </div>

        <button
          type="button"
          onClick={onDownloadZip}
          className="inline-flex items-center gap-2 py-2.5 px-4 text-xs font-medium bg-zinc-900 text-white rounded-lg hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Descargar proyecto (.zip)</span>
        </button>
      </div>

      {/* 2-pane code explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 border border-zinc-200 rounded-xl overflow-hidden bg-white">
        {/* File sidebar */}
        <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-zinc-200 bg-[#FAFAF8] p-3 space-y-1">
          <div className="px-2.5 py-1.5 text-xs font-medium text-zinc-500">
            Estructura del proyecto
          </div>
          {files.map((file) => {
            const active = file.path === activeFile.path;
            return (
              <button
                key={file.path}
                type="button"
                onClick={() => setActivePath(file.path)}
                className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors flex items-start gap-2.5 ${
                  active
                    ? 'bg-zinc-900 text-white'
                    : 'text-zinc-700 hover:bg-zinc-200/60'
                }`}
              >
                <FileCode2 className="w-4 h-4 shrink-0 mt-0.5 opacity-80" />
                <div className="min-w-0">
                  <div className="text-xs font-medium truncate">{file.title}</div>
                  <div
                    className={`text-[11px] font-mono truncate mt-0.5 ${
                      active ? 'text-zinc-300' : 'text-zinc-500'
                    }`}
                  >
                    {file.path}
                  </div>
                </div>
              </button>
            );
          })}
        </aside>

        {/* Source viewer */}
        <div className="lg:col-span-8 flex flex-col min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 border-b border-zinc-200 bg-white">
            <div className="min-w-0">
              <div className="text-xs font-mono text-zinc-500 truncate">
                {activeFile.path}
              </div>
              <div className="text-xs text-zinc-700 mt-0.5">{activeFile.description}</div>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 py-1.5 px-3 text-xs font-medium text-zinc-800 bg-zinc-100 hover:bg-zinc-200 rounded-md transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              {copiedPath === activeFile.path ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Copiado</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copiar código</span>
                </>
              )}
            </button>
          </div>

          <pre className="p-5 text-xs font-mono leading-relaxed text-zinc-800 bg-[#FCFCFA] overflow-x-auto max-h-[620px] kanso-scroll">
            <code>{activeFile.content}</code>
          </pre>
        </div>
      </div>

      {/* Build steps */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
        <div className="space-y-1">
          <div className="text-sm font-semibold text-zinc-900">01. Súbelo a GitHub (sin PC potente)</div>
          <p className="text-xs text-zinc-600 leading-relaxed">
            Descarga el ZIP y súbelo a un repositorio en GitHub. El archivo{' '}
            <span className="font-mono text-zinc-800">build-apk.yml</span> compila el APK automáticamente en la nube en la pestaña Actions.
          </p>
        </div>
        <div className="space-y-1">
          <div className="text-sm font-semibold text-zinc-900">02. O ábrelo en Android Studio</div>
          <p className="text-xs text-zinc-600 leading-relaxed">
            El proyecto ya incluye los archivos Gradle raíz. Descomprime, abre la carpeta en Android Studio, conecta tu celular por USB y pulsa Run.
          </p>
        </div>
        <div className="space-y-1">
          <div className="text-sm font-semibold text-zinc-900">03. Actívalo como inicio</div>
          <p className="text-xs text-zinc-600 leading-relaxed">
            Tras instalar el APK en tu Android, ve a Ajustes → Aplicaciones predeterminadas → App de inicio y elige{' '}
            {config.launcherName.trim() || 'Senda Launcher'}.
          </p>
        </div>
      </div>
    </div>
  );
}
