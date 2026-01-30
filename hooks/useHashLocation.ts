import React, { useState, useContext, createContext, ReactNode } from 'react';

const NavigationContext = createContext<{
  currentPath: string;
  navigate: (path: string) => void;
} | undefined>(undefined);

export const NavigationProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentPath, setCurrentPath] = useState('/project');
  return React.createElement(
    NavigationContext.Provider,
    { value: { currentPath, navigate: setCurrentPath } },
    children
  );
};

export const useHashLocation = () => {
  const context = useContext(NavigationContext);
  if (!context) {
     throw new Error("useHashLocation must be used within NavigationProvider");
  }
  return [context.currentPath, context.navigate] as const;
};