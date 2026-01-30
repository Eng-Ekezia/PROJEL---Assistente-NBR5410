import React, { useState, useMemo } from 'react';
import { useProject } from '../../context/ProjectContext';
import { Circuit, CircuitType, ConductorMaterial, InsulationType, Criticality, Influence, Load, Local, LoadType } from '../../types';
import { parseBatchCircuits, generateId } from '../../services/projectService';
import { INSTALLATION_METHODS } from '../../constants';
import { Trash2, Edit2, Plus, Copy, Check, X, ArrowRight, AlertTriangle, Grid, Save, Zap, Settings2, Wand2, ShieldAlert, ArrowLeft, Layers, MapPin, Info, AlertOctagon, GitBranch, GripVertical, Hand, Database, Table } from 'lucide-react';

// --- WIZARD TYPES ---
interface CircuitDraft {
    id: string;
    identificador?: string;
    name: string;
    type: CircuitType;
    zoneId: string | 'MIXED';
    voltage: number;
    loads: { load: Load, localName: string, localZoneId: string }[];
    totalPower: number;
    isMixedZone: boolean;
    isExisting: boolean;
}

interface DragItem {
    loadItem: { load: Load, localName: string, localZoneId: string };
    sourceId: 'POOL' | string;
}

export const CircuitsStep: React.FC = () => {
  const { state, addCircuit, addCircuitsBatch, removeCircuit, updateCircuit } = useProject();
  const [view, setView] = useState<'list' | 'add' | 'import' | 'grid' | 'wizard'>('list');
  const [editId, setEditId] = useState<string | null>(null);

  // --- WIZARD STATE ---
  const [wizardStep, setWizardStep] = useState(1);
  const [wizardSelectedLocalIds, setWizardSelectedLocalIds] = useState<Set<string>>(new Set());
  const [wizardDrafts, setWizardDrafts] = useState<CircuitDraft[]>([]);
  const [wizardAvailableLoads, setWizardAvailableLoads] = useState<{ load: Load, localName: string, localZoneId: string }[]>([]);
  const [draggingItem, setDraggingItem] = useState<DragItem | null>(null);

  // --- SINGLE FORM STATE ---
  const [powerMode, setPowerMode] = useState<'POWER' | 'CURRENT'>('POWER');
  
  const initialFormState: Partial<Circuit> = {
    identificador: '',
    type: CircuitType.ILUMINACAO,
    voltageV: 127,
    powerVA: 0,
    currentA: 0,
    lengthMeters: 10,
    conductorMaterial: ConductorMaterial.COBRE,
    installationMethod: 'B1',
    insulationType: InsulationType.PVC,
    ambientTemp: 30,
    groupingCount: 1,
    criticality: Criticality.NORMAL,
    zoneId: '',
    hasCustomInfluences: false,
    customInfluences: [],
    customJustification: ''
  };

  const [formData, setFormData] = useState<Partial<Circuit>>(initialFormState);
  const [newInfluence, setNewInfluence] = useState<Influence>({ category: 'A', code: '', class: 1, description: '' });

  // --- BATCH IMPORT (TEXT/EXCEL) STATE ---
  const [batchText, setBatchText] = useState('');
  const [batchDefaultZone, setBatchDefaultZone] = useState('');
  const [batchPreview, setBatchPreview] = useState<Partial<Circuit>[]>([]);
  const [showBatchPreview, setShowBatchPreview] = useState(false);

  // --- GRID (TABLE) STATE ---
  const [gridRows, setGridRows] = useState<Partial<Circuit>[]>([]);
  // Defaults for new rows in the grid
  const [gridDefaults, setGridDefaults] = useState({
      zoneId: '',
      voltageV: 127,
      method: 'B1',
      material: ConductorMaterial.COBRE,
      length: 15
  });

  // --- HELPERS ---
  const selectedZone = state.zones.find(z => z.id === formData.zoneId);

  const handleSingleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalData = { ...formData };
    if (powerMode === 'POWER') finalData.currentA = 0;
    else finalData.powerVA = 0;

    if (!finalData.hasCustomInfluences) {
        finalData.customInfluences = [];
        finalData.customJustification = '';
    }

    if (editId) {
      updateCircuit(editId, finalData);
      setEditId(null);
    } else {
      addCircuit(finalData as Circuit);
    }
    setView('list');
    setFormData(initialFormState);
  };

  // --- SINGLE FORM HANDLERS ---
  const addManualOverride = () => {
    if (!newInfluence.code) return;
    setFormData(prev => ({
        ...prev,
        customInfluences: [...(prev.customInfluences || []), { ...newInfluence }]
    }));
    setNewInfluence({ category: 'A', code: '', class: 1, description: '' });
  };

  const removeManualOverride = (idx: number) => {
    setFormData(prev => ({
        ...prev,
        customInfluences: prev.customInfluences?.filter((_, i) => i !== idx)
    }));
  };

  const startEdit = (c: Circuit) => {
    setFormData(c);
    setPowerMode(c.currentA && c.currentA > 0 ? 'CURRENT' : 'POWER');
    setEditId(c.id);
    setView('add');
  };

  // --- BATCH TEXT HANDLERS ---
  const handleBatchParse = () => {
    if (!batchText) return;
    // Uses default zone if provided, otherwise empty
    const circuits = parseBatchCircuits(batchText, batchDefaultZone);
    setBatchPreview(circuits);
    setShowBatchPreview(true);
  };

  const transferBatchToGrid = () => {
      // INSTEAD of saving directly, we move to Grid View for refinement
      // This enforces "User Decides" pattern for technical details
      const newRows = batchPreview.map(c => ({
          ...initialFormState, // Defaults
          ...c, // Parsed values (Id, Power, Voltage)
          // Ensure tech defaults if missing
          installationMethod: gridDefaults.method,
          conductorMaterial: gridDefaults.material,
          lengthMeters: gridDefaults.length,
          // Zone might be empty if user didn't select default
          zoneId: c.zoneId || gridDefaults.zoneId
      }));

      // Merge with existing grid or replace? We append to existing state.circuits logic in openGrid
      // But here we want to EDIT these new ones.
      setGridRows(newRows);
      
      setBatchText('');
      setBatchPreview([]);
      setShowBatchPreview(false);
      setView('grid');
  };

  // --- GRID HANDLERS (UPDATED) ---
  const openGrid = () => {
    setView('grid');
    setEditId(null);
    
    if (state.circuits.length > 0) {
        // Load existing circuits into grid clone
        setGridRows(state.circuits.map(c => ({...c})));
    } else {
        setGridRows([]);
        if (gridRows.length === 0) addGridRow(); // Start with 1 if empty
    }
  };

  const addGridRow = () => {
      const newRow: Partial<Circuit> = {
          // No ID implies new circuit
          identificador: '',
          type: CircuitType.TUG,
          zoneId: gridDefaults.zoneId,
          voltageV: gridDefaults.voltageV,
          powerVA: 0,
          currentA: 0,
          lengthMeters: gridDefaults.length,
          conductorMaterial: gridDefaults.material,
          installationMethod: gridDefaults.method,
          insulationType: InsulationType.PVC,
          ambientTemp: 30,
          groupingCount: 1,
          criticality: Criticality.NORMAL,
          hasCustomInfluences: false
      };
      setGridRows([...gridRows, newRow]);
  };

  const updateGridRow = (index: number, field: keyof Circuit, value: any) => {
      const updated = [...gridRows];
      updated[index] = { ...updated[index], [field]: value };
      setGridRows(updated);
  };

  const removeGridRow = (index: number) => {
      setGridRows(gridRows.filter((_, i) => i !== index));
  };

  const saveGrid = () => {
      // Filter out empty rows
      const validRows = gridRows.filter(r => r.identificador);
      
      // Simple validation
      const missingZone = validRows.find(r => !r.zoneId);
      if (missingZone) {
          alert(`O circuito ${missingZone.identificador} precisa de uma Zona definida.`);
          return;
      }
      
      const newCircuits: Partial<Circuit>[] = [];
      const updateIds: string[] = [];

      validRows.forEach(row => {
          if (row.id && state.circuits.some(c => c.id === row.id)) {
              // Update existing
              updateCircuit(row.id, row);
              updateIds.push(row.id);
          } else {
              // New circuit
              newCircuits.push(row);
          }
      });

      // Handle deletions from Grid?
      // Strict Mode: If it's not in the grid, should it be deleted?
      // Usually Grid view implies "This is the state".
      // Let's implement Delete Logic: If original state had ID, but grid doesn't, delete it.
      if (state.circuits.length > 0) {
          const gridIds = new Set(validRows.map(r => r.id).filter(Boolean));
          state.circuits.forEach(existing => {
              if (!gridIds.has(existing.id)) {
                  removeCircuit(existing.id);
              }
          });
      }

      if (newCircuits.length > 0) {
          addCircuitsBatch(newCircuits);
      }
      
      setGridRows([]);
      setView('list');
  };

  const resetAndCancel = () => {
      setView('list'); 
      setEditId(null); 
      setFormData(initialFormState);
      setGridRows([]);
      setWizardStep(1);
  };

  // ... (WIZARD LOGIC REMAINS SAME) ...
  const validateWizardEntry = () => {
      const missing: string[] = [];
      if (state.zones.length === 0) missing.push("Definição de Zonas");
      if (state.locals.length === 0) missing.push("Criação de Locais");
      const hasLoads = state.locals.some(l => l.loads.length > 0);
      if (!hasLoads) missing.push("Definição de Cargas nos Locais");
      return missing;
  };

  const startWizard = () => {
      const missing = validateWizardEntry();
      if (missing.length > 0) return;
      
      setView('wizard');
      setWizardSelectedLocalIds(new Set(state.locals.map(l => l.id))); 

      if (state.circuits.length > 0) {
          setWizardStep(2); 
          const allLoads: { load: Load, localName: string, localZoneId: string }[] = [];
          state.locals.forEach(local => {
              local.loads.forEach(load => {
                  allLoads.push({ load, localName: local.name, localZoneId: local.zoneId });
              });
          });
          setWizardAvailableLoads(allLoads);

          const existingDrafts: CircuitDraft[] = state.circuits.map(c => {
              const baseLoad: any = {
                 load: {
                     id: `legacy-${c.id}`,
                     name: 'Carga Pré-existente (Consolidada)',
                     type: c.type === CircuitType.ILUMINACAO ? LoadType.LIGHTING : LoadType.TUG,
                     powerVA: c.powerVA || 0,
                     voltage: c.voltageV,
                     origin: 'MANUAL',
                     description: 'Potência definida anteriormente'
                 },
                 localName: 'Circuito Existente',
                 localZoneId: c.zoneId
             };

             return {
                 id: c.id,
                 identificador: c.identificador,
                 name: c.description || c.identificador,
                 type: c.type,
                 zoneId: c.zoneId,
                 voltage: c.voltageV,
                 loads: c.powerVA ? [baseLoad] : [],
                 totalPower: c.powerVA || 0,
                 isMixedZone: false,
                 isExisting: true
             };
          });
          setWizardDrafts(existingDrafts);

      } else {
          setWizardStep(1);
          setWizardDrafts([]);
          setWizardAvailableLoads([]);
      }
  };

  const toggleWizardLocal = (id: string) => {
      const next = new Set(wizardSelectedLocalIds);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      setWizardSelectedLocalIds(next);
  };

  const getLoadsFromSelection = () => {
      const loadsToGroup: { load: Load, localName: string, localZoneId: string }[] = [];
      state.locals.filter(l => wizardSelectedLocalIds.has(l.id)).forEach(local => {
          local.loads.forEach(load => {
              loadsToGroup.push({
                  load,
                  localName: local.name,
                  localZoneId: local.zoneId
              });
          });
      });
      return loadsToGroup;
  };

  const runWizardSuggestion = () => {
      const loadsToGroup = getLoadsFromSelection();
      const groupingMap = new Map<string, typeof loadsToGroup>();

      loadsToGroup.forEach(item => {
          const key = `${item.localZoneId}_${item.load.type}`;
          if (!groupingMap.has(key)) groupingMap.set(key, []);
          groupingMap.get(key)?.push(item);
      });

      const drafts: CircuitDraft[] = [];
      let counter = 1;

      groupingMap.forEach((items, key) => {
          const first = items[0];
          const type = first.load.type;
          const zone = state.zones.find(z => z.id === first.localZoneId);
          const totalPower = items.reduce((acc, curr) => acc + curr.load.powerVA, 0);

          let name = `Agrup. ${counter++}`;
          if (type === LoadType.LIGHTING) name = `Iluminação ${zone?.name || ''}`;
          else if (type === LoadType.TUG) name = `TUGs ${zone?.name || ''}`;
          else if (type === LoadType.TUE) name = `${first.load.name}`;

          drafts.push({
              id: generateId(),
              name: name,
              type: type === LoadType.LIGHTING ? CircuitType.ILUMINACAO : type === LoadType.TUE ? CircuitType.TUE : CircuitType.TUG,
              zoneId: first.localZoneId,
              voltage: first.load.voltage,
              loads: items,
              totalPower: totalPower,
              isMixedZone: false,
              isExisting: false
          });
      });

      setWizardDrafts(drafts);
      setWizardAvailableLoads([]); 
      setWizardStep(3); 
  };

  const startManualGrouping = () => {
      const loads = getLoadsFromSelection();
      setWizardAvailableLoads(loads);
      setWizardDrafts([]);
      setWizardStep(2); 
  };

  const handleDragStart = (e: React.DragEvent, item: DragItem) => {
      setDraggingItem(item);
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', JSON.stringify(item));
  };

  const handleDragOver = (e: React.DragEvent) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
  };

  const moveLoad = (targetId: 'POOL' | string) => {
      if (!draggingItem) return;
      const { loadItem, sourceId } = draggingItem;
      if (sourceId === targetId) return;

      if (sourceId === 'POOL') {
          setWizardAvailableLoads(prev => prev.filter(i => i.load.id !== loadItem.load.id));
      } else {
          setWizardDrafts(prev => prev.map(draft => {
              if (draft.id === sourceId) {
                  return recalculateDraft({
                      ...draft,
                      loads: draft.loads.filter(l => l.load.id !== loadItem.load.id)
                  });
              }
              return draft;
          }));
      }

      if (targetId === 'POOL') {
          setWizardAvailableLoads(prev => [...prev, loadItem]);
      } else {
          setWizardDrafts(prev => prev.map(draft => {
              if (draft.id === targetId) {
                  return recalculateDraft({
                      ...draft,
                      loads: [...draft.loads, loadItem]
                  });
              }
              return draft;
          }));
      }
      setDraggingItem(null);
  };

  const recalculateDraft = (draft: CircuitDraft): CircuitDraft => {
      const totalPower = draft.loads.reduce((acc, curr) => acc + curr.load.powerVA, 0);
      const uniqueZones = new Set(draft.loads.map(l => l.localZoneId));
      const isMixed = uniqueZones.size > 1;
      
      let newZoneId = draft.zoneId;
      if (draft.loads.length === 0) newZoneId = '';
      else if (isMixed) newZoneId = 'MIXED';
      else if (draft.loads.length > 0) newZoneId = draft.loads[0].localZoneId;

      return {
          ...draft,
          totalPower,
          isMixedZone: isMixed,
          zoneId: newZoneId
      };
  };

  const createEmptyDraft = () => {
      const newDraft: CircuitDraft = {
          id: generateId(),
          name: `Novo Agrupamento`,
          type: CircuitType.TUG,
          zoneId: '',
          voltage: 127,
          loads: [],
          totalPower: 0,
          isMixedZone: false,
          isExisting: false
      };
      setWizardDrafts([...wizardDrafts, newDraft]);
  };

  const deleteDraft = (id: string) => {
      const draft = wizardDrafts.find(d => d.id === id);
      if (!draft) return;
      const realLoads = draft.loads.filter(l => !l.load.id.startsWith('legacy-'));
      setWizardAvailableLoads(prev => [...prev, ...realLoads]);
      setWizardDrafts(prev => prev.filter(d => d.id !== id));
  };

  const commitWizard = () => {
      const newCircuits: Partial<Circuit>[] = [];
      let updateCount = 0;

      wizardDrafts.forEach((d, idx) => {
          const isUpdate = d.isExisting && state.circuits.some(c => c.id === d.id);
          const circuitData = {
              identificador: isUpdate ? d.identificador : `CIRC-${String(state.circuits.length + idx + 1 + Math.floor(Math.random()*100)).padStart(2, '0')}`,
              description: d.name,
              type: d.type,
              zoneId: d.isMixedZone ? state.zones[0].id : d.zoneId,
              voltageV: d.voltage,
              powerVA: d.totalPower,
              lengthMeters: 15,
              conductorMaterial: ConductorMaterial.COBRE,
              installationMethod: 'B1',
              insulationType: InsulationType.PVC,
              ambientTemp: 30,
              groupingCount: 1,
              criticality: Criticality.NORMAL,
              customJustification: d.isMixedZone ? 'ALERTA: Agrupamento com Zonas Mistas. Verificar compatibilidade.' : ''
          };

          if (isUpdate) {
              updateCircuit(d.id, circuitData);
              updateCount++;
          } else {
              newCircuits.push(circuitData);
          }
      });

      if (newCircuits.length > 0) addCircuitsBatch(newCircuits);
      resetAndCancel();
  };

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {view !== 'wizard' && (
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Circuitos</h2>
          <p className="text-slate-500 dark:text-slate-400 mt-2">
            Gerencie os circuitos do projeto individualmente ou em lote (planilhas).
          </p>
        </div>
        
        {/* ACTION BAR */}
        <div className="flex flex-wrap gap-2">
            <button 
                onClick={startWizard}
                className={`flex items-center space-x-2 px-4 py-2 rounded-md transition-colors border shadow-sm ${
                    validateWizardEntry().length > 0 
                    ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed dark:bg-slate-800 dark:border-slate-700 dark:text-slate-600'
                    : 'bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-900/30 dark:border-indigo-700 dark:text-indigo-300'
                }`}
                title={validateWizardEntry().length > 0 ? `Pré-requisitos pendentes: ${validateWizardEntry().join(', ')}` : "Assistente de Agrupamento"}
            >
                <Wand2 size={18} />
                <span className="hidden sm:inline font-bold">Agrupamento (Wizard)</span>
            </button>

           <button 
            onClick={openGrid}
            className={`flex items-center space-x-2 px-4 py-2 rounded-md transition-colors border ${view === 'grid' ? 'bg-brand-50 border-brand-500 text-brand-700' : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700'}`}
          >
            <Table size={18} />
            <span className="hidden sm:inline">Modo Tabela (Grid)</span>
          </button>
           <button 
            onClick={() => { setView('import'); setEditId(null); setShowBatchPreview(false); setBatchText(''); }}
            className={`flex items-center space-x-2 px-4 py-2 rounded-md transition-colors border ${view === 'import' ? 'bg-brand-50 border-brand-500 text-brand-700' : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700'}`}
          >
            <Copy size={18} />
            <span className="hidden sm:inline">Importar Excel</span>
          </button>
          <button 
            onClick={() => { setView('add'); setEditId(null); setFormData(initialFormState); }}
            className="flex items-center space-x-2 bg-brand-600 text-white px-4 py-2 rounded-md hover:bg-brand-700 transition-colors shadow-sm"
          >
            <Plus size={18} />
            <span>Novo</span>
          </button>
        </div>
      </div>
      )}

      {/* --- WIZARD VIEW --- */}
      {view === 'wizard' && (
          <div className="fixed inset-0 bg-slate-100 dark:bg-slate-950 z-50 overflow-y-auto">
             {/* ... Wizard Code Content same as previous, just reusing the logic ... */}
             <div className="max-w-[95vw] mx-auto p-6 h-full flex flex-col">
                  {/* WIZARD HEADER */}
                  <div className="flex justify-between items-center mb-4 border-b border-slate-200 dark:border-slate-800 pb-4">
                      <div>
                          <div className="flex items-center space-x-2 text-indigo-600 dark:text-indigo-400 mb-1">
                              <Wand2 size={24} />
                              <h2 className="text-2xl font-bold">Assistente de Agrupamento de Cargas</h2>
                          </div>
                      </div>
                      <div className="flex items-center space-x-4">
                          <button onClick={resetAndCancel} className="flex items-center px-4 py-2 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800 rounded">
                              <X size={20} className="mr-2"/> Sair
                          </button>
                      </div>
                  </div>
                  
                  {/* Reuse of logic from original file for Steps 1, 2, 3 */}
                   {/* STEP 1: SELECTION */}
                  {wizardStep === 1 && (
                      <div className="animate-fade-in flex-1 overflow-auto">
                          <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200 mb-4">1. Selecione os Locais para Agrupar</h3>
                          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-6">
                              {state.locals.map(local => {
                                  const zone = state.zones.find(z => z.id === local.zoneId);
                                  const isSelected = wizardSelectedLocalIds.has(local.id);
                                  return (
                                      <div 
                                        key={local.id} 
                                        onClick={() => toggleWizardLocal(local.id)}
                                        className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${isSelected ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20' : 'border-slate-200 dark:border-slate-700'}`}
                                      >
                                          <div className="flex justify-between items-start mb-2">
                                              <span className="font-bold text-slate-800 dark:text-slate-200">{local.name}</span>
                                              {isSelected && <CheckCircleIcon className="text-indigo-600" />}
                                          </div>
                                          <div className="text-xs text-slate-500">Cargas: {local.loads.length} | Zona: {zone?.name}</div>
                                      </div>
                                  );
                              })}
                          </div>
                          <div className="flex justify-end gap-4 p-4 border-t border-slate-200 dark:border-slate-800">
                              <button onClick={startManualGrouping} disabled={wizardSelectedLocalIds.size === 0} className="px-6 py-3 rounded-lg font-bold border-2 border-indigo-600 text-indigo-600">Manual</button>
                              <button onClick={runWizardSuggestion} disabled={wizardSelectedLocalIds.size === 0} className="bg-indigo-600 text-white px-8 py-3 rounded-lg font-bold shadow-lg">Sugestão Auto</button>
                          </div>
                      </div>
                  )}

                   {/* STEPS 2 & 3: BOARD */}
                  {(wizardStep === 2 || wizardStep === 3) && (
                      <div className="animate-fade-in flex flex-col h-full overflow-hidden">
                          <div className="flex justify-between items-center mb-4 px-1">
                               <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200">{wizardStep === 2 ? '2. Quadro Manual' : '3. Revisão'}</h3>
                               <div className="flex gap-2">
                                  <button onClick={() => setWizardStep(1)} className="px-4 py-2 border rounded">Voltar</button>
                                  <button onClick={createEmptyDraft} className="px-4 py-2 bg-indigo-100 text-indigo-700 rounded"><Plus size={16}/> Grupo</button>
                               </div>
                          </div>
                          <div className="flex-1 flex gap-6 overflow-hidden pb-2">
                              {/* POOL */}
                              <div className="w-72 flex-shrink-0 flex flex-col bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-300 dark:border-slate-700">
                                  <div className="p-3 border-b bg-slate-200 dark:bg-slate-800 rounded-t-lg font-bold text-sm">Pool ({wizardAvailableLoads.length})</div>
                                  <div className="flex-1 overflow-y-auto p-2 space-y-2" onDragOver={handleDragOver} onDrop={() => moveLoad('POOL')}>
                                      {wizardAvailableLoads.map((item) => (
                                          <LoadCard key={`pool-${item.load.id}`} item={item} sourceId="POOL" onDragStart={handleDragStart} zones={state.zones}/>
                                      ))}
                                  </div>
                              </div>
                              {/* DRAFTS */}
                              <div className="flex-1 overflow-x-auto bg-slate-50 dark:bg-slate-950/50 rounded-lg border-2 border-dashed p-4 flex gap-4">
                                  {wizardDrafts.map(draft => (
                                      <div key={draft.id} className="w-80 flex-shrink-0 flex flex-col bg-white dark:bg-slate-800 rounded-lg border shadow-sm" onDragOver={handleDragOver} onDrop={() => moveLoad(draft.id)}>
                                          <div className="p-3 border-b">
                                              <input className="font-bold bg-transparent w-full" value={draft.name} onChange={(e) => { const next = wizardDrafts.map(d => d.id === draft.id ? {...d, name: e.target.value} : d); setWizardDrafts(next); }}/>
                                              <div className="text-xs mt-1 text-slate-500">{draft.totalPower} VA</div>
                                          </div>
                                          <div className="flex-1 overflow-y-auto p-2 space-y-2 bg-slate-50/30">
                                              {draft.loads.map((item) => (
                                                  <LoadCard key={`draft-${draft.id}-${item.load.id}`} item={item} sourceId={draft.id} onDragStart={handleDragStart} zones={state.zones}/>
                                              ))}
                                          </div>
                                          <button onClick={() => deleteDraft(draft.id)} className="p-2 text-red-500 text-xs w-full border-t hover:bg-red-50">Remover</button>
                                      </div>
                                  ))}
                              </div>
                          </div>
                          <div className="mt-4 p-4 border-t flex justify-end gap-4">
                              {wizardStep === 2 ? (
                                  <button onClick={() => setWizardStep(3)} className="bg-indigo-600 text-white px-8 py-3 rounded-lg font-bold">Revisar</button>
                              ) : (
                                  <button onClick={commitWizard} className="bg-green-600 text-white px-8 py-3 rounded-lg font-bold animate-pulse">Confirmar</button>
                              )}
                          </div>
                      </div>
                  )}
             </div>
          </div>
      )}

      {/* --- GRID VIEW (TABLE EDIT) --- */}
      {view === 'grid' && (
          <div className="bg-white dark:bg-slate-800 rounded-lg shadow-md border border-brand-200 dark:border-brand-900 overflow-hidden flex flex-col h-[calc(100vh-250px)]">
              {/* Grid Header & Defaults */}
              <div className="bg-slate-50 dark:bg-slate-900/50 p-4 border-b border-slate-200 dark:border-slate-700">
                  <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                      <div>
                          <h3 className="font-bold text-slate-800 dark:text-slate-200 flex items-center">
                              <Table size={18} className="mr-2 text-brand-600"/> Tabela de Edição em Lote
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400">Edite todos os parâmetros técnicos. O que não estiver nesta tabela ao salvar, será excluído (se era existente).</p>
                      </div>
                      <div className="flex gap-2 text-xs items-center bg-white dark:bg-slate-800 p-2 rounded border border-slate-200 dark:border-slate-700 shadow-sm">
                          <span className="font-bold text-slate-500 uppercase mr-2">Padrões para novas linhas:</span>
                          <select 
                            className="border rounded p-1 dark:bg-slate-700 dark:text-white"
                            value={gridDefaults.zoneId}
                            onChange={(e) => setGridDefaults({...gridDefaults, zoneId: e.target.value})}
                          >
                              <option value="">Local Padrão...</option>
                              {state.zones.map(z => <option key={z.id} value={z.id}>{z.name}</option>)}
                          </select>
                          <select 
                             className="border rounded p-1 w-20 dark:bg-slate-700 dark:text-white"
                             value={gridDefaults.method}
                             onChange={(e) => setGridDefaults({...gridDefaults, method: e.target.value})}
                          >
                              {INSTALLATION_METHODS.map(m => <option key={m.id} value={m.id}>{m.id}</option>)}
                          </select>
                      </div>
                  </div>
              </div>

              {/* Grid Table Container */}
              <div className="flex-1 overflow-auto">
                  <table className="w-full text-left text-xs border-collapse min-w-[1200px]">
                      <thead className="bg-slate-100 dark:bg-slate-700/50 sticky top-0 z-10 shadow-sm">
                          <tr>
                              <th className="p-2 border-b dark:border-slate-600 font-semibold text-slate-600 dark:text-slate-300 w-16 text-center">#</th>
                              <th className="p-2 border-b dark:border-slate-600 font-semibold text-slate-600 dark:text-slate-300 w-24">ID*</th>
                              <th className="p-2 border-b dark:border-slate-600 font-semibold text-slate-600 dark:text-slate-300 w-48">Local (Zona)*</th>
                              <th className="p-2 border-b dark:border-slate-600 font-semibold text-slate-600 dark:text-slate-300 w-32">Tipo</th>
                              <th className="p-2 border-b dark:border-slate-600 font-semibold text-slate-600 dark:text-slate-300 w-24">VA</th>
                              <th className="p-2 border-b dark:border-slate-600 font-semibold text-slate-600 dark:text-slate-300 w-20">V</th>
                              <th className="p-2 border-b dark:border-slate-600 font-semibold text-slate-600 dark:text-slate-300 w-20" title="Comprimento (m)">Comp.</th>
                              <th className="p-2 border-b dark:border-slate-600 font-semibold text-slate-600 dark:text-slate-300 w-32" title="Método de Instalação">Método</th>
                              <th className="p-2 border-b dark:border-slate-600 font-semibold text-slate-600 dark:text-slate-300 w-24">Material</th>
                              <th className="p-2 border-b dark:border-slate-600 font-semibold text-slate-600 dark:text-slate-300 w-20" title="Temperatura Amb.">Temp</th>
                              <th className="p-2 border-b dark:border-slate-600 font-semibold text-slate-600 dark:text-slate-300 w-16" title="Agrupamento">Agr.</th>
                              <th className="p-2 border-b dark:border-slate-600 font-semibold text-slate-600 dark:text-slate-300 w-12 text-center"></th>
                          </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-700 bg-white dark:bg-slate-800">
                          {gridRows.map((row, idx) => (
                              <tr key={idx} className="hover:bg-blue-50 dark:hover:bg-slate-700/50 group transition-colors">
                                  <td className="p-2 text-center text-slate-400">{idx + 1}</td>
                                  <td className="p-2">
                                      <input 
                                          className="w-full border border-slate-300 dark:border-slate-600 rounded px-2 py-1 bg-transparent focus:ring-1 focus:ring-brand-500 font-bold"
                                          value={row.identificador}
                                          onChange={(e) => updateGridRow(idx, 'identificador', e.target.value)}
                                          placeholder="C..."
                                      />
                                  </td>
                                  <td className="p-2">
                                      <select 
                                          className={`w-full border rounded px-2 py-1 bg-transparent focus:ring-1 focus:ring-brand-500 ${!row.zoneId ? 'border-red-300 bg-red-50 dark:bg-red-900/20' : 'border-slate-300 dark:border-slate-600'}`}
                                          value={row.zoneId}
                                          onChange={(e) => updateGridRow(idx, 'zoneId', e.target.value)}
                                      >
                                          <option value="">Selecione...</option>
                                          {state.zones.map(z => <option key={z.id} value={z.id}>{z.name}</option>)}
                                      </select>
                                  </td>
                                  <td className="p-2">
                                      <select 
                                          className="w-full border border-slate-300 dark:border-slate-600 rounded px-2 py-1 bg-transparent"
                                          value={row.type}
                                          onChange={(e) => updateGridRow(idx, 'type', e.target.value)}
                                      >
                                          {Object.values(CircuitType).map(t => <option key={t} value={t}>{t}</option>)}
                                      </select>
                                  </td>
                                  <td className="p-2">
                                      <input 
                                          type="number"
                                          className="w-full border border-slate-300 dark:border-slate-600 rounded px-2 py-1 bg-transparent text-right"
                                          value={row.powerVA}
                                          onChange={(e) => updateGridRow(idx, 'powerVA', Number(e.target.value))}
                                          placeholder="0"
                                      />
                                  </td>
                                  <td className="p-2">
                                      <input 
                                          type="number"
                                          className="w-full border border-slate-300 dark:border-slate-600 rounded px-2 py-1 bg-transparent text-right"
                                          value={row.voltageV}
                                          onChange={(e) => updateGridRow(idx, 'voltageV', Number(e.target.value))}
                                      />
                                  </td>
                                  <td className="p-2">
                                      <input 
                                          type="number"
                                          className="w-full border border-slate-300 dark:border-slate-600 rounded px-2 py-1 bg-transparent text-right"
                                          value={row.lengthMeters}
                                          onChange={(e) => updateGridRow(idx, 'lengthMeters', Number(e.target.value))}
                                      />
                                  </td>
                                  <td className="p-2">
                                      <select 
                                          className="w-full border border-slate-300 dark:border-slate-600 rounded px-2 py-1 bg-transparent"
                                          value={row.installationMethod}
                                          onChange={(e) => updateGridRow(idx, 'installationMethod', e.target.value)}
                                          title={INSTALLATION_METHODS.find(m => m.id === row.installationMethod)?.label}
                                      >
                                          {INSTALLATION_METHODS.map(m => <option key={m.id} value={m.id}>{m.id}</option>)}
                                      </select>
                                  </td>
                                  <td className="p-2">
                                      <select 
                                          className="w-full border border-slate-300 dark:border-slate-600 rounded px-2 py-1 bg-transparent"
                                          value={row.conductorMaterial}
                                          onChange={(e) => updateGridRow(idx, 'conductorMaterial', e.target.value)}
                                      >
                                          {Object.values(ConductorMaterial).map(m => <option key={m} value={m}>{m}</option>)}
                                      </select>
                                  </td>
                                  <td className="p-2">
                                      <input 
                                          type="number"
                                          className="w-full border border-slate-300 dark:border-slate-600 rounded px-2 py-1 bg-transparent text-right"
                                          value={row.ambientTemp}
                                          onChange={(e) => updateGridRow(idx, 'ambientTemp', Number(e.target.value))}
                                      />
                                  </td>
                                  <td className="p-2">
                                      <input 
                                          type="number"
                                          className="w-full border border-slate-300 dark:border-slate-600 rounded px-2 py-1 bg-transparent text-right"
                                          value={row.groupingCount}
                                          onChange={(e) => updateGridRow(idx, 'groupingCount', Number(e.target.value))}
                                      />
                                  </td>
                                  <td className="p-2 text-center">
                                      <button onClick={() => removeGridRow(idx)} className="text-slate-400 hover:text-red-500 p-1 rounded hover:bg-red-50 dark:hover:bg-red-900/20">
                                          <X size={14} />
                                      </button>
                                  </td>
                              </tr>
                          ))}
                          
                          {/* Empty State */}
                          {gridRows.length === 0 && (
                              <tr>
                                  <td colSpan={12} className="p-8 text-center text-slate-400 italic">
                                      A tabela está vazia. Adicione linhas ou cole dados na aba de Importação.
                                  </td>
                              </tr>
                          )}
                      </tbody>
                  </table>
              </div>
              
              {/* Footer Actions */}
              <div className="bg-slate-50 dark:bg-slate-900/50 p-4 border-t border-slate-200 dark:border-slate-700 flex justify-between items-center">
                  <button 
                      onClick={addGridRow}
                      className="flex items-center space-x-2 text-brand-700 dark:text-brand-400 font-medium hover:bg-brand-50 dark:hover:bg-brand-900/20 px-3 py-2 rounded transition-colors"
                  >
                      <Plus size={18} />
                      <span>Adicionar Linha</span>
                  </button>
                  
                  <div className="flex space-x-3">
                      <button onClick={resetAndCancel} className="px-4 py-2 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded transition-colors">
                          Cancelar
                      </button>
                      <button 
                          onClick={saveGrid}
                          disabled={gridRows.length === 0}
                          className="flex items-center space-x-2 px-6 py-2 bg-brand-600 text-white rounded hover:bg-brand-700 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                      >
                          <Save size={18} />
                          <span>Salvar Alterações</span>
                      </button>
                  </div>
              </div>
          </div>
      )}

      {/* --- BATCH IMPORT VIEW (TEXT) --- */}
      {view === 'import' && (
        <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-md border border-slate-200 dark:border-slate-700">
          <h3 className="text-lg font-semibold mb-4 text-brand-800 dark:text-brand-400">Importação de Texto / Excel (Copiar e Colar)</h3>
          
          {!showBatchPreview ? (
            <>
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                    Copie as colunas do Excel e cole abaixo. A ordem esperada é: <br/>
                    <code className="bg-slate-100 dark:bg-slate-900 px-1 py-0.5 rounded">Identificador | Tipo | Potência (VA) | Tensão (V)</code>
                </p>
                <div className="mb-4">
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Local Padrão (Opcional)</label>
                    <select
                        className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                        value={batchDefaultZone}
                        onChange={(e) => setBatchDefaultZone(e.target.value)}
                    >
                    <option value="">Selecione para aplicar a todos...</option>
                    {state.zones.map(z => (
                        <option key={z.id} value={z.id}>{z.name}</option>
                    ))}
                    </select>
                </div>
                <textarea
                    className="w-full h-40 p-3 border border-slate-300 dark:border-slate-600 rounded-md font-mono text-sm mb-4 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 whitespace-pre"
                    value={batchText}
                    onChange={(e) => setBatchText(e.target.value)}
                    placeholder="C1\tILUMINACAO\t1000\t127"
                />
                <div className="flex justify-end space-x-3">
                    <button onClick={() => setView('list')} className="px-4 py-2 text-slate-600 dark:text-slate-400">Cancelar</button>
                    <button 
                    onClick={handleBatchParse} 
                    disabled={!batchText}
                    className="flex items-center space-x-2 px-4 py-2 bg-brand-600 text-white rounded-md hover:bg-brand-700 disabled:opacity-50"
                    >
                    <span>Processar Texto</span>
                    <ArrowRight size={16} />
                    </button>
                </div>
            </>
          ) : (
             <div className="animate-fade-in">
                 <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded mb-4 text-sm text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800 flex items-start">
                     <Info className="mr-2 flex-shrink-0" size={20}/>
                     <div>
                         <strong>Passo Intermediário:</strong> Estes circuitos serão enviados para a <u>Tabela (Grid)</u>. 
                         Lá você deverá definir os parâmetros técnicos (Método de Instalação, Zona de Influência, Material) antes de salvar no projeto.
                     </div>
                 </div>

                 <div className="flex items-center justify-between mb-4">
                     <p className="text-sm font-medium text-slate-700 dark:text-slate-300">Pré-visualização ({batchPreview.length} itens)</p>
                     <button onClick={() => setShowBatchPreview(false)} className="text-sm text-brand-600 hover:underline">Voltar</button>
                 </div>
                 <div className="border border-slate-200 dark:border-slate-700 rounded max-h-60 overflow-y-auto mb-4">
                     <table className="w-full text-sm text-left">
                         <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                             {batchPreview.map((c, idx) => (
                                 <tr key={idx} className="bg-white dark:bg-slate-800">
                                     <td className="px-4 py-2 font-mono">{c.identificador}</td>
                                     <td className="px-4 py-2">{c.type}</td>
                                     <td className="px-4 py-2 text-right">{c.powerVA} VA</td>
                                 </tr>
                             ))}
                         </tbody>
                     </table>
                 </div>
                 <div className="flex justify-end space-x-3">
                     <button onClick={() => { setView('list'); setShowBatchPreview(false); }} className="px-4 py-2 text-slate-600 dark:text-slate-400">Cancelar</button>
                     <button onClick={transferBatchToGrid} className="flex items-center space-x-2 px-6 py-2 bg-brand-600 text-white rounded-md hover:bg-brand-700">
                         <Table size={16} /><span>Enviar para Tabela de Edição</span>
                     </button>
                 </div>
             </div>
          )}
        </div>
      )}

      {/* --- ADD / EDIT FORM (Detailed) --- */}
      {view === 'add' && (
        <div className="bg-white dark:bg-slate-800 rounded-lg shadow-md border border-brand-200 dark:border-brand-900 overflow-hidden">
           {/* ... (Existing Form Code) ... */}
           <div className="bg-slate-50 dark:bg-slate-900/50 px-6 py-4 border-b border-slate-200 dark:border-slate-700">
               <h3 className="text-lg font-bold text-brand-800 dark:text-brand-400">{editId ? 'Editar Circuito' : 'Novo Circuito (Detalhado)'}</h3>
           </div>
           
           <form onSubmit={handleSingleSubmit} className="p-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* LEFT COLUMN: Basic & Electrical */}
                  <div className="space-y-6">
                      <h4 className="flex items-center text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                          <Zap size={16} className="mr-2" /> Dados Elétricos
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="col-span-1">
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Identificador</label>
                            <input
                              required type="text"
                              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-mono font-bold"
                              value={formData.identificador}
                              onChange={e => setFormData({...formData, identificador: e.target.value})}
                              placeholder="Ex: C1"
                            />
                          </div>
                          <div className="col-span-1">
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Tipo</label>
                            <select
                              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                              value={formData.type}
                              onChange={e => setFormData({...formData, type: e.target.value as any})}
                            >
                              {Object.values(CircuitType).map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                          </div>
                      </div>
                      <div className="bg-slate-50 dark:bg-slate-900/30 p-4 rounded-md border border-slate-200 dark:border-slate-700">
                          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">Definição de Carga</label>
                          <div className="flex items-center space-x-4 mb-4">
                              <label className="flex items-center space-x-2 cursor-pointer">
                                  <input type="radio" checked={powerMode === 'POWER'} onChange={() => setPowerMode('POWER')} className="text-brand-600" />
                                  <span className="text-sm dark:text-slate-300">Potência (VA/W)</span>
                              </label>
                              <label className="flex items-center space-x-2 cursor-pointer">
                                  <input type="radio" checked={powerMode === 'CURRENT'} onChange={() => setPowerMode('CURRENT')} className="text-brand-600" />
                                  <span className="text-sm dark:text-slate-300">Corrente (A)</span>
                              </label>
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                              {powerMode === 'POWER' ? (
                                  <div>
                                      <label className="block text-xs text-slate-500 mb-1">Potência (VA)</label>
                                      <input type="number" min="0" step="any" className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                                          value={formData.powerVA} onChange={e => setFormData({...formData, powerVA: Number(e.target.value)})} />
                                  </div>
                              ) : (
                                  <div>
                                      <label className="block text-xs text-slate-500 mb-1">Corrente (A)</label>
                                      <input type="number" min="0" step="any" className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                                          value={formData.currentA} onChange={e => setFormData({...formData, currentA: Number(e.target.value)})} />
                                  </div>
                              )}
                              <div>
                                  <label className="block text-xs text-slate-500 mb-1">Tensão (V)</label>
                                  <input type="number" className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                                      value={formData.voltageV} onChange={e => setFormData({...formData, voltageV: Number(e.target.value)})} />
                              </div>
                          </div>
                      </div>
                  </div>

                  {/* RIGHT COLUMN: Physical & Context */}
                  <div className="space-y-6">
                      <h4 className="flex items-center text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                          <Settings2 size={16} className="mr-2" /> Instalação e Contexto
                      </h4>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Local / Zona Associada</label>
                        <select required className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                          value={formData.zoneId} onChange={e => setFormData({...formData, zoneId: e.target.value})}>
                          <option value="">Selecione um local...</option>
                          {state.zones.map(z => (<option key={z.id} value={z.id}>{z.name}</option>))}
                        </select>
                      </div>
                      
                      {/* INHERITANCE / OVERRIDE BLOCK */}
                      {selectedZone && (
                          <div className={`p-4 rounded-md border text-sm transition-all ${formData.hasCustomInfluences ? 'bg-amber-50 border-amber-200' : 'bg-blue-50 border-blue-200'}`}>
                              <div className="flex justify-between items-start mb-2">
                                  <div className="font-semibold text-slate-800">{formData.hasCustomInfluences ? 'Exceção de Influências' : `Herança: ${selectedZone.name}`}</div>
                                  <label className="flex items-center space-x-2 text-xs cursor-pointer select-none">
                                      <input type="checkbox" checked={formData.hasCustomInfluences || false} onChange={e => setFormData({...formData, hasCustomInfluences: e.target.checked})} className="text-brand-600 rounded" />
                                      <span className="text-slate-600">Override</span>
                                  </label>
                              </div>
                              {!formData.hasCustomInfluences ? (
                                  <div className="flex flex-wrap gap-1">
                                      {selectedZone.influences.map((inf, i) => (
                                          <span key={i} className="bg-white px-1.5 rounded border border-slate-200 font-mono text-xs">{inf.code}{inf.class}</span>
                                      ))}
                                  </div>
                              ) : (
                                  <div className="space-y-3">
                                      <textarea placeholder="Justificativa obrigatória..." className="w-full p-2 text-xs border border-amber-300 rounded" value={formData.customJustification || ''} onChange={e => setFormData({...formData, customJustification: e.target.value})}/>
                                      <div className="flex gap-1 mb-2">
                                             <input className="w-12 p-1 text-xs border rounded" placeholder="COD" value={newInfluence.code} onChange={e => setNewInfluence({...newInfluence, code: e.target.value.toUpperCase()})} />
                                             <input className="w-10 p-1 text-xs border rounded" type="number" placeholder="#" value={newInfluence.class} onChange={e => setNewInfluence({...newInfluence, class: Number(e.target.value)})} />
                                             <button type="button" onClick={addManualOverride} className="bg-amber-600 text-white text-xs px-2 rounded">Add</button>
                                      </div>
                                      <div className="flex flex-wrap gap-1">
                                          {formData.customInfluences?.map((inf, i) => (
                                              <span key={i} className="bg-white px-1.5 py-0.5 rounded border border-amber-200 text-xs flex items-center">{inf.code}{inf.class}<X size={10} className="ml-1 cursor-pointer" onClick={() => removeManualOverride(i)} /></span>
                                          ))}
                                      </div>
                                  </div>
                              )}
                          </div>
                      )}

                      <div className="grid grid-cols-2 gap-4">
                          <div className="col-span-2">
                              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Método de Instalação</label>
                              <select className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm"
                                  value={formData.installationMethod} onChange={e => setFormData({...formData, installationMethod: e.target.value})}>
                                  {INSTALLATION_METHODS.map(m => (<option key={m.id} value={m.id}>{m.label}</option>))}
                              </select>
                          </div>
                          <div>
                              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Isolação</label>
                              <select className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                                  value={formData.insulationType} onChange={e => setFormData({...formData, insulationType: e.target.value as any})}>
                                  {Object.values(InsulationType).map(t => <option key={t} value={t}>{t}</option>)}
                              </select>
                          </div>
                          <div>
                              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Material</label>
                              <select className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                                  value={formData.conductorMaterial} onChange={e => setFormData({...formData, conductorMaterial: e.target.value as any})}>
                                  {Object.values(ConductorMaterial).map(m => <option key={m} value={m}>{m}</option>)}
                              </select>
                          </div>
                          <div>
                              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Temp. Ambiente</label>
                              <input type="number" className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                                  value={formData.ambientTemp} onChange={e => setFormData({...formData, ambientTemp: Number(e.target.value)})} />
                          </div>
                          <div>
                              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Agrupamento</label>
                              <input type="number" min="1" className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                                  value={formData.groupingCount} onChange={e => setFormData({...formData, groupingCount: Number(e.target.value)})} />
                          </div>
                          <div className="col-span-2">
                               <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Comprimento (m)</label>
                               <input type="number" className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                                  value={formData.lengthMeters} onChange={e => setFormData({...formData, lengthMeters: Number(e.target.value)})} />
                          </div>
                      </div>
                  </div>
              </div>
              <div className="col-span-full flex justify-end space-x-3 pt-6 mt-6 border-t border-slate-100 dark:border-slate-700">
                <button type="button" onClick={resetAndCancel} className="px-4 py-2 text-slate-600 dark:text-slate-400">Cancelar</button>
                <button type="submit" className="px-8 py-2 bg-brand-600 text-white rounded-md hover:bg-brand-700 shadow-sm font-medium">Salvar Circuito</button>
              </div>
           </form>
        </div>
      )}

      {/* --- LIST VIEW --- */}
      {view === 'list' && (
        <div className="bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="px-6 py-3 font-medium text-slate-700 dark:text-slate-300">ID</th>
                <th className="px-6 py-3 font-medium text-slate-700 dark:text-slate-300">Tipo</th>
                <th className="px-6 py-3 font-medium text-slate-700 dark:text-slate-300">Local (Zona)</th>
                <th className="px-6 py-3 font-medium text-slate-700 dark:text-slate-300 text-center">Carga</th>
                <th className="px-6 py-3 font-medium text-slate-700 dark:text-slate-300 text-right">Tensão</th>
                <th className="px-6 py-3 font-medium text-slate-700 dark:text-slate-300 text-center">Herança</th>
                <th className="px-6 py-3 font-medium text-slate-700 dark:text-slate-300 text-center">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {state.circuits.map(c => {
                const zoneName = state.zones.find(z => z.id === c.zoneId)?.name || 'Local não encontrado';
                return (
                  <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                    <td className="px-6 py-4 font-bold text-slate-800 dark:text-slate-100">{c.identificador}</td>
                    <td className="px-6 py-4 text-slate-600 dark:text-slate-400">{c.type}</td>
                    <td className="px-6 py-4 text-slate-600 dark:text-slate-400">
                       <span className="bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 px-2 py-1 rounded text-xs border border-slate-200 dark:border-slate-600">
                         {zoneName}
                       </span>
                    </td>
                    <td className="px-6 py-4 text-center text-slate-700 dark:text-slate-300 font-mono">
                        {c.powerVA ? `${c.powerVA} VA` : (c.currentA ? `${c.currentA} A` : '-')}
                    </td>
                    <td className="px-6 py-4 text-right text-slate-700 dark:text-slate-300 font-mono">{c.voltageV} V</td>
                    <td className="px-6 py-4 text-center">
                        {c.hasCustomInfluences ? (
                            <span title={c.customJustification} className="inline-flex items-center justify-center bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 text-xs px-2 py-1 rounded cursor-help">
                                <GitBranch size={12} className="mr-1"/> Override
                            </span>
                        ) : (
                            <span className="text-slate-400 dark:text-slate-600 text-xs">—</span>
                        )}
                    </td>
                    <td className="px-6 py-4 flex justify-center space-x-2">
                       <button onClick={() => startEdit(c)} className="text-slate-400 hover:text-brand-600 dark:hover:text-brand-400"><Edit2 size={16} /></button>
                       <button onClick={() => removeCircuit(c.id)} className="text-slate-400 hover:text-red-600 dark:hover:text-red-400"><Trash2 size={16} /></button>
                    </td>
                  </tr>
                );
              })}
              {state.circuits.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-500 dark:text-slate-400">
                    Nenhum circuito cadastrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

// --- DRAGGABLE LOAD CARD COMPONENT ---
interface LoadCardProps {
    item: { load: Load, localName: string, localZoneId: string };
    sourceId: string;
    onDragStart: (e: React.DragEvent, item: DragItem) => void;
    zones: any[];
}

const LoadCard: React.FC<LoadCardProps> = ({ item, sourceId, onDragStart, zones }) => {
    const zoneName = zones.find(z => z.id === item.localZoneId)?.name || '??';
    if (item.load.id.startsWith('legacy-')) {
        return (
            <div className="bg-slate-100 dark:bg-slate-900/50 p-2.5 rounded border-l-4 border-slate-400 shadow-sm border-y border-r border-slate-200 dark:border-slate-700 opacity-80">
                <div className="flex justify-between items-start">
                    <div className="flex-1 min-w-0">
                         <div className="font-bold text-xs text-slate-600 dark:text-slate-400 truncate flex items-center">
                             <Database size={10} className="mr-1"/> {item.load.name}
                         </div>
                         <div className="text-[10px] text-slate-400 dark:text-slate-500 truncate mt-0.5">{item.load.description}</div>
                    </div>
                    <div className="text-right ml-2 flex-shrink-0">
                        <span className="block font-mono font-bold text-xs text-slate-600 dark:text-slate-400">{item.load.powerVA}</span>
                        <span className="text-[10px] text-slate-400">VA</span>
                    </div>
                </div>
            </div>
        );
    }
    let typeColor = "border-slate-300";
    if (item.load.type === LoadType.LIGHTING) typeColor = "border-yellow-400";
    else if (item.load.type === LoadType.TUE) typeColor = "border-red-400";
    else if (item.load.type === LoadType.TUG) typeColor = "border-blue-400";

    return (
        <div draggable onDragStart={(e) => onDragStart(e, { loadItem: item, sourceId })} className={`bg-white dark:bg-slate-800 p-2.5 rounded border-l-4 ${typeColor} shadow-sm cursor-move hover:shadow-md transition-all group active:cursor-grabbing active:scale-95 border-y border-r border-slate-200 dark:border-slate-700`}>
            <div className="flex justify-between items-start">
                <div className="flex-1 min-w-0">
                    <div className="font-bold text-xs text-slate-800 dark:text-slate-200 truncate" title={item.load.name}>{item.load.name}</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate flex items-center mt-0.5"><MapPin size={10} className="mr-1"/>{item.localName}</div>
                </div>
                <div className="text-right ml-2 flex-shrink-0">
                    <span className="block font-mono font-bold text-xs text-brand-600 dark:text-brand-400">{item.load.powerVA}</span>
                    <span className="text-[10px] text-slate-400">VA</span>
                </div>
            </div>
            <div className="mt-2 flex items-center justify-between">
                <span className="text-[9px] uppercase tracking-wider font-bold bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-300 px-1.5 py-0.5 rounded truncate max-w-[80px]">{zoneName}</span>
                <GripVertical size={12} className="text-slate-300 opacity-0 group-hover:opacity-100"/>
            </div>
        </div>
    );
};

const CheckCircleIcon = ({ className }: { className?: string }) => (
    <svg className={`w-5 h-5 ${className}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
);