import React from 'react';
import { Zap, Map, LayoutGrid, Calculator, Menu, BookOpen, Sun, Moon, FileText, Home } from 'lucide-react';
import { useHashLocation } from '../hooks/useHashLocation';
import { useTheme } from '../context/ThemeContext';

interface NavItemProps {
  icon: React.ElementType;
  label: string;
  path: string;
  active: boolean;
  onClick: (path: string) => void;
}

const NavItem: React.FC<NavItemProps> = ({ icon: Icon, label, path, active, onClick }) => (
  <button
    onClick={() => onClick(path)}
    className={`w-full flex items-center space-x-3 px-4 py-3 text-sm font-medium transition-colors ${
      active 
        ? 'bg-brand-50 text-brand-700 border-r-4 border-brand-600 dark:bg-brand-900/20 dark:text-brand-400 dark:border-brand-500' 
        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
    }`}
  >
    <Icon size={20} className={active ? 'text-brand-600 dark:text-brand-400' : 'text-slate-400 dark:text-slate-500'} />
    <span>{label}</span>
  </button>
);

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [location, navigate] = useHashLocation();
  const { theme, toggleTheme } = useTheme();
  const currentPath = location || '/project';

  return (
    <div className="flex h-screen bg-slate-100 dark:bg-slate-950 overflow-hidden transition-colors duration-200">
      {/* Sidebar - Hidden on Print */}
      <aside className="w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col shadow-sm z-10 transition-colors duration-200 print:hidden">
        <div className="p-6 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 text-brand-700 dark:text-brand-500">
                <Zap className="h-8 w-8" />
                <h1 className="text-xl font-bold tracking-tight">PROJEL</h1>
            </div>
            <button 
                onClick={toggleTheme}
                className="p-2 text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                title="Alternar Tema"
            >
                {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            </button>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 uppercase tracking-wider font-semibold">NBR 5410 Support</p>
        </div>

        <nav className="flex-1 py-6 space-y-1">
          <NavItem 
            icon={BookOpen} 
            label="1. Projeto" 
            path="/project" 
            active={currentPath === '/project'} 
            onClick={navigate} 
          />
          <NavItem 
            icon={Map} 
            label="2. Zonas de Influência" 
            path="/zones" 
            active={currentPath === '/zones'} 
            onClick={navigate} 
          />
          <NavItem 
            icon={Home} 
            label="3. Locais (Ambientes)" 
            path="/locals" 
            active={currentPath === '/locals'} 
            onClick={navigate} 
          />
          <NavItem 
            icon={LayoutGrid} 
            label="4. Circuitos" 
            path="/circuits" 
            active={currentPath === '/circuits'} 
            onClick={navigate} 
          />
          <NavItem 
            icon={Calculator} 
            label="5. Resumo & Cálculo" 
            path="/calculation" 
            active={currentPath === '/calculation'} 
            onClick={navigate} 
          />
           <NavItem 
            icon={FileText} 
            label="6. Relatório Técnico" 
            path="/reports" 
            active={currentPath === '/reports'} 
            onClick={navigate} 
          />
        </nav>

        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
          <p className="text-xs text-slate-500 dark:text-slate-500 text-center leading-relaxed">
            "O domínio decide o que é engenharia."
          </p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto print:overflow-visible">
        <div className="w-full h-full px-4 py-6 print:p-0">
          {children}
        </div>
      </main>
    </div>
  );
};