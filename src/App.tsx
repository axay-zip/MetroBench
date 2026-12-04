import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { CommandPalette } from './components/CommandPalette';
import { MetroToast } from './components/MetroToast';
import { DashboardPage } from './pages/DashboardPage';
import { CategoryPage } from './pages/CategoryPage';
import { PqcCompliancePage } from './pages/PqcCompliancePage';
import { ToolRenderer } from './tools/ToolRenderer';

const MainShell: React.FC = () => {
  const { view } = useApp();

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <TopBar />
      <div className="flex flex-1 min-h-0 overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-y-auto overflow-x-hidden">
          {view.kind === 'dashboard' && <DashboardPage />}
          {view.kind === 'category' && (
            <CategoryPage mode="category" categoryId={view.categoryId} />
          )}
          {view.kind === 'favorites' && <CategoryPage mode="favorites" />}
          {view.kind === 'recent' && <CategoryPage mode="recent" />}
          {view.kind === 'pqc-compliance' && <PqcCompliancePage />}
          {view.kind === 'tool' && <ToolRenderer toolId={view.toolId} />}
        </main>
      </div>
      <CommandPalette />
      <MetroToast />
    </div>
  );
};

export function App() {
  return (
    <AppProvider>
      <MainShell />
    </AppProvider>
  );
}

export default App;
