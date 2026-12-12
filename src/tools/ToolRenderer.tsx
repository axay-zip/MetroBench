import React, { lazy, Suspense } from 'react';
import { ToolShell } from '../components/ToolShell';

const PqcEncryptorTool = lazy(() =>
  import('./pqc/PqcEncryptorTool').then((m) => ({ default: m.PqcEncryptorTool }))
);
const PqcSignerTool = lazy(() =>
  import('./pqc/PqcSignerTool').then((m) => ({ default: m.PqcSignerTool }))
);
const PqcAuditorTool = lazy(() =>
  import('./pqc/PqcAuditorTool').then((m) => ({ default: m.PqcAuditorTool }))
);
const PqcHashTool = lazy(() => import('./pqc/PqcHashTool').then((m) => ({ default: m.PqcHashTool })));
const SecretGenTool = lazy(() => import('./pqc/SecretGenTool').then((m) => ({ default: m.SecretGenTool })));
const PiiRedactorTool = lazy(() =>
  import('./pqc/PiiRedactorTool').then((m) => ({ default: m.PiiRedactorTool }))
);
const ImageCompressTool = lazy(() =>
  import('./images/ImageCompressTool').then((m) => ({ default: m.ImageCompressTool }))
);
const ImageResizeTool = lazy(() =>
  import('./images/ImageResizeTool').then((m) => ({ default: m.ImageResizeTool }))
);
const ImageExifTool = lazy(() =>
  import('./images/ImageExifTool').then((m) => ({ default: m.ImageExifTool }))
);
const SvgStudioTool = lazy(() =>
  import('./images/SvgStudioTool').then((m) => ({ default: m.SvgStudioTool }))
);
const PdfMergeTool = lazy(() => import('./pdf/PdfMergeTool').then((m) => ({ default: m.PdfMergeTool })));
const PdfSplitTool = lazy(() => import('./pdf/PdfSplitTool').then((m) => ({ default: m.PdfSplitTool })));
const PdfRotateTool = lazy(() => import('./pdf/PdfRotateTool').then((m) => ({ default: m.PdfRotateTool })));
const ImagesToPdfTool = lazy(() =>
  import('./pdf/ImagesToPdfTool').then((m) => ({ default: m.ImagesToPdfTool }))
);
const JsonStudioTool = lazy(() =>
  import('./developer/JsonStudioTool').then((m) => ({ default: m.JsonStudioTool }))
);
const JwtInspectorTool = lazy(() =>
  import('./developer/JwtInspectorTool').then((m) => ({ default: m.JwtInspectorTool }))
);
const RegexTesterTool = lazy(() =>
  import('./developer/RegexTesterTool').then((m) => ({ default: m.RegexTesterTool }))
);
const DiffCheckerTool = lazy(() =>
  import('./developer/DiffCheckerTool').then((m) => ({ default: m.DiffCheckerTool }))
);
const CodecStudioTool = lazy(() =>
  import('./developer/CodecStudioTool').then((m) => ({ default: m.CodecStudioTool }))
);
const CsvStudioTool = lazy(() => import('./data/CsvStudioTool').then((m) => ({ default: m.CsvStudioTool })));
const UuidGenTool = lazy(() => import('./data/UuidGenTool').then((m) => ({ default: m.UuidGenTool })));
const TimeCronTool = lazy(() => import('./data/TimeCronTool').then((m) => ({ default: m.TimeCronTool })));
const MarkdownStudioTool = lazy(() =>
  import('./text/MarkdownStudioTool').then((m) => ({ default: m.MarkdownStudioTool }))
);
const TextCleanerTool = lazy(() =>
  import('./text/TextCleanerTool').then((m) => ({ default: m.TextCleanerTool }))
);
const WordAnalyzerTool = lazy(() =>
  import('./text/WordAnalyzerTool').then((m) => ({ default: m.WordAnalyzerTool }))
);
const ColorStudioTool = lazy(() =>
  import('./design/ColorStudioTool').then((m) => ({ default: m.ColorStudioTool }))
);
const QrGeneratorTool = lazy(() =>
  import('./design/QrGeneratorTool').then((m) => ({ default: m.QrGeneratorTool }))
);
const UnitConverterTool = lazy(() =>
  import('./design/UnitConverterTool').then((m) => ({ default: m.UnitConverterTool }))
);
const ZipStudioTool = lazy(() => import('./files/ZipStudioTool').then((m) => ({ default: m.ZipStudioTool })));
const FileInspectorTool = lazy(() =>
  import('./files/FileInspectorTool').then((m) => ({ default: m.FileInspectorTool }))
);

const TOOL_COMPONENTS: Record<string, React.FC> = {
  'pqc-encryptor': PqcEncryptorTool,
  'pqc-sign': PqcSignerTool,
  'pqc-auditor': PqcAuditorTool,
  'pqc-hash': PqcHashTool,
  'secret-gen': SecretGenTool,
  'pii-redactor': PiiRedactorTool,
  'image-compress': ImageCompressTool,
  'image-resize': ImageResizeTool,
  'image-exif': ImageExifTool,
  'svg-studio': SvgStudioTool,
  'pdf-merge': PdfMergeTool,
  'pdf-split': PdfSplitTool,
  'pdf-rotate': PdfRotateTool,
  'images-to-pdf': ImagesToPdfTool,
  'json-studio': JsonStudioTool,
  'jwt-inspector': JwtInspectorTool,
  'regex-tester': RegexTesterTool,
  'diff-checker': DiffCheckerTool,
  'codec-studio': CodecStudioTool,
  'csv-studio': CsvStudioTool,
  'uuid-gen': UuidGenTool,
  'time-cron': TimeCronTool,
  'markdown-studio': MarkdownStudioTool,
  'text-cleaner': TextCleanerTool,
  'word-analyzer': WordAnalyzerTool,
  'color-studio': ColorStudioTool,
  'qr-generator': QrGeneratorTool,
  'unit-converter': UnitConverterTool,
  'zip-studio': ZipStudioTool,
  'file-inspector': FileInspectorTool,
};

class ToolErrorBoundary extends React.Component<
  { toolId: string; children: React.ReactNode },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidUpdate(prevProps: { toolId: string }) {
    if (prevProps.toolId !== this.props.toolId && this.state.error) {
      this.setState({ error: null });
    }
  }

  render() {
    if (this.state.error) {
      return (
        <ToolShell toolId={this.props.toolId}>
          <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-6 space-y-3">
            <div className="text-sm font-bold text-rose-500">Module Execution Error</div>
            <div className="font-mono-code text-xs text-[var(--text-secondary)]">
              {this.state.error.message}
            </div>
            <button
              onClick={() => this.setState({ error: null })}
              className="rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white"
            >
              Reset Module
            </button>
          </div>
        </ToolShell>
      );
    }
    return this.props.children;
  }
}

export const ToolRenderer: React.FC<{ toolId: string }> = ({ toolId }) => {
  const Component = TOOL_COMPONENTS[toolId];
  if (!Component) {
    return (
      <div className="p-8 text-center text-sm text-[var(--text-muted)]">
        Unknown tool &ldquo;{toolId}&rdquo;.
      </div>
    );
  }
  return (
    <ToolErrorBoundary toolId={toolId}>
      <Suspense
        fallback={<div className="p-8 text-sm text-[var(--text-muted)]">Opening tool…</div>}
      >
        <Component />
      </Suspense>
    </ToolErrorBoundary>
  );
};
