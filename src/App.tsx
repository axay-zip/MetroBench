import React, { lazy, Suspense } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { CommandPalette } from './components/CommandPalette';
import { MetroToast } from './components/MetroToast';
import { DashboardPage } from './pages/DashboardPage';
import { CategoryPage } from './pages/CategoryPage';
import { ToolRenderer } from './tools/ToolRenderer';
import { CalculatorProvider, useCalculator } from './components/CalculatorDock';

const PqcCompliancePage = lazy(() =>
  import('./pages/PqcCompliancePage').then((m) => ({ default: m.PqcCompliancePage }))
);

const MainShell: React.FC = () => {
  const { view } = useApp();
  const { open: calculatorOpen } = useCalculator();

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <TopBar />
      <div className="flex flex-1 min-h-0 overflow-hidden">
        <Sidebar />
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <main className={`min-h-0 flex-1 overflow-y-auto overflow-x-hidden ${calculatorOpen ? 'max-lg:pb-[22rem]' : ''}`}>
          {view.kind === 'dashboard' && <DashboardPage />}
          {view.kind === 'category' && (
            <CategoryPage mode="category" categoryId={view.categoryId} />
          )}
          {view.kind === 'favorites' && <CategoryPage mode="favorites" />}
          {view.kind === 'recent' && <CategoryPage mode="recent" />}
          {view.kind === 'pqc-compliance' && (
            <Suspense fallback={<div className="p-8 text-sm text-[var(--text-muted)]">Opening security check…</div>}>
              <PqcCompliancePage />
            </Suspense>
          )}
          {view.kind === 'tool' && <ToolRenderer toolId={view.toolId} />}
        </main>
        </div>
      </div>
      <CommandPalette />
      <MetroToast />
    </div>
  );
};

export function App() {
  return (
    <AppProvider>
      <CalculatorProvider>
        <MainShell />
      </CalculatorProvider>
    </AppProvider>
  );
}

export default App;
