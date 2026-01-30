import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { ProjectState, ProjectSettings, Zone, Circuit, Local, Load } from '../types';
import { generateId } from '../services/projectService';
import { INITIAL_PROJECT_STATE as INIT_CONST } from '../constants';

// Initial state wrapper
const INITIAL_STATE: ProjectState = {
  ...INIT_CONST as unknown as ProjectState,
  locals: []
};

interface ProjectContextType {
  state: ProjectState;
  updateSettings: (settings: Partial<ProjectSettings>) => void;
  // Zones
  addZone: (zone: Omit<Zone, 'id'>) => void;
  updateZone: (id: string, zone: Partial<Zone>) => void;
  removeZone: (id: string) => void;
  // Locals (NEW)
  addLocal: (local: Omit<Local, 'id'>) => void;
  updateLocal: (id: string, local: Partial<Local>) => void;
  removeLocal: (id: string) => void;
  // Circuits
  addCircuit: (circuit: Omit<Circuit, 'id'>) => void;
  addCircuitsBatch: (circuits: Partial<Circuit>[]) => void;
  updateCircuit: (id: string, circuit: Partial<Circuit>) => void;
  removeCircuit: (id: string) => void;
  resetProject: () => void;
}

const ProjectContext = createContext<ProjectContextType | undefined>(undefined);

export const ProjectProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, setState] = useState<ProjectState>(() => {
    const saved = localStorage.getItem('projel_state');
    return saved ? JSON.parse(saved) : INITIAL_STATE;
  });

  useEffect(() => {
    localStorage.setItem('projel_state', JSON.stringify(state));
  }, [state]);

  const updateSettings = (newSettings: Partial<ProjectSettings>) => {
    setState(prev => ({
      ...prev,
      settings: { ...prev.settings, ...newSettings }
    }));
  };

  // --- ZONES ---
  const addZone = (zoneData: Omit<Zone, 'id'>) => {
    const newZone: Zone = { ...zoneData, id: generateId() };
    setState(prev => ({ ...prev, zones: [...prev.zones, newZone] }));
  };

  const updateZone = (id: string, zoneData: Partial<Zone>) => {
    setState(prev => ({
      ...prev,
      zones: prev.zones.map(z => z.id === id ? { ...z, ...zoneData } : z)
    }));
  };

  const removeZone = (id: string) => {
    setState(prev => ({
      ...prev,
      // Delete Zone
      zones: prev.zones.filter(z => z.id !== id),
      // Cascade: Delete Locals in this Zone
      locals: prev.locals.filter(l => l.zoneId !== id),
      // Cascade: Delete Circuits in this Zone (Prevent Orphaned Circuits logic)
      circuits: prev.circuits.filter(c => c.zoneId !== id)
    }));
  };

  // --- LOCALS ---
  const addLocal = (localData: Omit<Local, 'id'>) => {
    const newLocal: Local = { ...localData, id: generateId() };
    setState(prev => ({ ...prev, locals: [...prev.locals, newLocal] }));
  };

  const updateLocal = (id: string, localData: Partial<Local>) => {
    setState(prev => ({
      ...prev,
      locals: prev.locals.map(l => l.id === id ? { ...l, ...localData } : l)
    }));
  };

  const removeLocal = (id: string) => {
    setState(prev => ({
      ...prev,
      locals: prev.locals.filter(l => l.id !== id)
      // Note: We do NOT delete circuits here. A circuit created from a local
      // becomes an independent electrical entity (load snapshot).
    }));
  };

  // --- CIRCUITS ---
  const addCircuit = (circuitData: Omit<Circuit, 'id'>) => {
    const newCircuit: Circuit = { ...circuitData, id: generateId() };
    setState(prev => ({ ...prev, circuits: [...prev.circuits, newCircuit] }));
  };

  const addCircuitsBatch = (circuitsData: Partial<Circuit>[]) => {
    const newCircuits = circuitsData.map(c => ({
       ...c,
       id: c.id || generateId()
    })) as Circuit[];
    
    setState(prev => ({ ...prev, circuits: [...prev.circuits, ...newCircuits] }));
  };

  const updateCircuit = (id: string, circuitData: Partial<Circuit>) => {
    setState(prev => ({
      ...prev,
      circuits: prev.circuits.map(c => c.id === id ? { ...c, ...circuitData } : c)
    }));
  };

  const removeCircuit = (id: string) => {
    setState(prev => ({
      ...prev,
      circuits: prev.circuits.filter(c => c.id !== id)
    }));
  };

  const resetProject = () => {
    setState(INITIAL_STATE);
  };

  return (
    <ProjectContext.Provider value={{
      state,
      updateSettings,
      addZone,
      updateZone,
      removeZone,
      addLocal,
      updateLocal,
      removeLocal,
      addCircuit,
      addCircuitsBatch,
      updateCircuit,
      removeCircuit,
      resetProject
    }}>
      {children}
    </ProjectContext.Provider>
  );
};

export const useProject = () => {
  const context = useContext(ProjectContext);
  if (!context) {
    throw new Error('useProject must be used within a ProjectProvider');
  }
  return context;
};