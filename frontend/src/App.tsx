import React, { useRef } from 'react';
import { Heart, Calculator, GitBranch } from 'lucide-react';
import { ScientificCalculator } from './components/ScientificCalculator';
import { GraphingPanel, GraphingPanelHandle } from './components/GraphingPanel';
import { GraphHistory } from './components/GraphHistory';

function App() {
  const graphPanelRef = useRef<GraphingPanelHandle>(null);
  const appId = encodeURIComponent(window.location.hostname || 'megacalc-app');

  const handleLoadEquation = (eq: string) => {
    graphPanelRef.current?.loadEquation(eq);
    document.getElementById('graph-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <>
      {/* Background */}
      <div className="megacalc-bg" aria-hidden="true" />
      <div className="megacalc-overlay" aria-hidden="true" />

      <div className="min-h-screen flex flex-col">
        {/* Header */}
        <header className="sticky top-0 z-10 backdrop-blur-md bg-card/70 border-b border-border shadow-neon">
          <div className="container max-w-7xl mx-auto px-4 py-3 flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded border border-primary/40 bg-primary/10 neon-glow">
              <Calculator className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-primary leading-none tracking-widest uppercase">
                Megacalc
              </h1>
              <p className="text-[10px] text-muted-foreground mt-0.5 font-mono tracking-wider uppercase">
                Scientific Graphing Calculator
              </p>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <GitBranch className="w-4 h-4 text-accent" />
              <span className="text-xs font-mono text-muted-foreground hidden sm:inline">v1.0</span>
            </div>
          </div>
        </header>

        {/* Main content */}
        <main className="flex-1 container max-w-7xl mx-auto px-4 py-6">
          <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-6">
            {/* Left column: Scientific Calculator */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-mono text-primary uppercase tracking-widest">Calculator</span>
                <div className="flex-1 h-px bg-border" />
              </div>
              <ScientificCalculator />
            </div>

            {/* Right column: Graphing + History */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-mono text-accent uppercase tracking-widest">Graphing</span>
                <div className="flex-1 h-px bg-border" />
              </div>
              <div id="graph-panel">
                <GraphingPanel ref={graphPanelRef} />
              </div>

              <div className="flex items-center gap-2 mt-2 mb-1">
                <span className="text-xs font-mono text-muted-foreground uppercase tracking-widest">History</span>
                <div className="flex-1 h-px bg-border" />
              </div>
              <GraphHistory onLoadEquation={handleLoadEquation} />
            </div>
          </div>
        </main>

        {/* Footer */}
        <footer className="border-t border-border/40 bg-card/50 backdrop-blur-sm py-4 mt-6">
          <div className="container max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted-foreground font-mono">
            <span>© {new Date().getFullYear()} Megacalc. All rights reserved.</span>
            <span className="flex items-center gap-1">
              Built with{' '}
              <Heart className="w-3 h-3 text-primary fill-primary mx-0.5" />
              {' '}using{' '}
              <a
                href={`https://caffeine.ai/?utm_source=Caffeine-footer&utm_medium=referral&utm_content=${appId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-primary hover:underline"
              >
                caffeine.ai
              </a>
            </span>
          </div>
        </footer>
      </div>
    </>
  );
}

export default App;
