import React from 'react';
import { Layout } from './components/Layout';
import { ProjectStep } from './components/steps/ProjectStep';
import { ZonesStep } from './components/steps/ZonesStep';
import { LocalsStep } from './components/steps/LocalsStep';
import { CircuitsStep } from './components/steps/CircuitsStep';
import { Dashboard } from './components/steps/Dashboard';
import { ReportsStep } from './components/steps/ReportsStep';
import { ProjectProvider } from './context/ProjectContext';
import { ThemeProvider } from './context/ThemeContext';
import { useHashLocation, NavigationProvider } from './hooks/useHashLocation';

const AppContent: React.FC = () => {
  const [location] = useHashLocation();

  const renderStep = () => {
    switch (location) {
      case '/project':
        return <ProjectStep />;
      case '/zones':
        return <ZonesStep />;
      case '/locals':
        return <LocalsStep />;
      case '/circuits':
        return <CircuitsStep />;
      case '/calculation':
        return <Dashboard />;
      case '/reports':
        return <ReportsStep />;
      default:
        return <ProjectStep />;
    }
  };

  return (
    <Layout>
      {renderStep()}
    </Layout>
  );
};

const App: React.FC = () => {
  return (
    <NavigationProvider>
      <ThemeProvider>
        <ProjectProvider>
          <AppContent />
        </ProjectProvider>
      </ThemeProvider>
    </NavigationProvider>
  );
};

export default App;