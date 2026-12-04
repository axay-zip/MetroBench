import React from 'react';
import { ToolShell } from '../components/ToolShell';
import { PqcEncryptorTool } from './pqc/PqcEncryptorTool';
import { PqcSignerTool } from './pqc/PqcSignerTool';
import { PqcAuditorTool } from './pqc/PqcAuditorTool';
import { PqcHashTool } from './pqc/PqcHashTool';
import { SecretGenTool } from './pqc/SecretGenTool';
import { PiiRedactorTool } from './pqc/PiiRedactorTool';
import { ImageCompressTool } from './images/ImageCompressTool';
import { ImageResizeTool } from './images/ImageResizeTool';
import { ImageExifTool } from './images/ImageExifTool';
import { SvgStudioTool } from './images/SvgStudioTool';
import { PdfMergeTool } from './pdf/PdfMergeTool';
import { PdfSplitTool } from './pdf/PdfSplitTool';
import { PdfRotateTool } from './pdf/PdfRotateTool';
import { ImagesToPdfTool } from './pdf/ImagesToPdfTool';
import { JsonStudioTool } from './developer/JsonStudioTool';
import { JwtInspectorTool } from './developer/JwtInspectorTool';
import { RegexTesterTool } from './developer/RegexTesterTool';
import { DiffCheckerTool } from './developer/DiffCheckerTool';
import { CodecStudioTool } from './developer/CodecStudioTool';
import { CsvStudioTool } from './data/CsvStudioTool';
import { UuidGenTool } from './data/UuidGenTool';
import { TimeCronTool } from './data/TimeCronTool';
import { MarkdownStudioTool } from './text/MarkdownStudioTool';
import { TextCleanerTool } from './text/TextCleanerTool';
import { WordAnalyzerTool } from './text/WordAnalyzerTool';
import { ColorStudioTool } from './design/ColorStudioTool';
import { QrGeneratorTool } from './design/QrGeneratorTool';
import { UnitConverterTool } from './design/UnitConverterTool';
import { ZipStudioTool } from './files/ZipStudioTool';
import { FileInspectorTool } from './files/FileInspectorTool';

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
      <Component />
    </ToolErrorBoundary>
  );
};
