import React, { useState, useEffect, useMemo } from 'react';
import { useProject } from '../../context/ProjectContext';
import { Local, RoomType, Load, LoadType, Zone, Influence } from '../../types';
import { calculateNormativeLighting, calculateNormativeTUGs, generateId } from '../../services/normativeLoadService';
import { Trash2, Edit2, Plus, Home, MapPin, Zap, Lightbulb, Plug, Info, AlertCircle, ArrowRight, Save, RotateCcw, X, Calculator, ShieldAlert, List, Droplets } from 'lucide-react';

type TueInputMode = 'VA' | 'W_FP' | 'CURRENT';

interface LoadFormState {
  id?: string;
  name: string;
  type: LoadType;
  mode: TueInputMode;
  powerVA: number;
  powerW: number;
  powerFactor: number;
  currentA: number;
  voltage: number;
  phaseSystem: 'MONO' | 'BIFASICO' | 'TRIFASICO';
}

export const LocalsStep: React.FC = () => {
  const { state, addLocal, updateLocal, removeLocal } = useProject();
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'GENERAL' | 'LOADS'>('GENERAL');

  // Form State for Local
  const initialForm: Partial<Local> = {
    name: '',
    roomType: RoomType.SALA_DORMITORIO,
    zoneId: '',
    area: 0,
    perimeter: 0,
    loads: []
  };
  const [formData, setFormData] = useState<Partial<Local>>(initialForm);
  
  // Generic Load Entry State (For TUGs, Lamps, TUEs in the new tab)
  const initialLoadState: LoadFormState = {
      name: '',
      type: LoadType.TUG,
      mode: 'VA',
      powerVA: 100,
      powerW: 0,
      powerFactor: 0.92,
      currentA: 0,
      voltage: 127,
      phaseSystem: 'MONO'
  };
  const [loadForm, setLoadForm] = useState<LoadFormState>(initialLoadState);
  const [isEditingLoad, setIsEditingLoad] = useState(false);
  const [showLoadModal, setShowLoadModal] = useState(false);

  // Validation State
  const [validationError, setValidationError] = useState<string | null>(null);

  // Reset form
  const resetForm = () => {
    setFormData(initialForm);
    setEditingId(null);
    setIsAdding(false);
    setActiveTab('GENERAL');
    setValidationError(null);
    setLoadForm(initialLoadState);
  };

  const projectVoltage = parseInt(state.settings.voltage) || 127;
  const availableVoltages = state.settings.voltage.split('/').map(v => parseInt(v.replace(/\D/g, '')));

  // --- ENGINE: AUTO-CALCULATE NORMATIVE LOADS ---
  // Only runs when physical dimensions change, preserving MANUAL loads
  useEffect(() => {
    if (!formData.roomType || !formData.zoneId) return;

    // We only auto-calc if user is inputting dimensions in GENERAL tab or initializing
    // If we are just editing names/loads, we shouldn't wipe normative loads unless dimensions changed.
    // For simplicity, we re-calc normative parts whenever area/perim changes.

    const manualLoads = formData.loads?.filter(l => l.origin === 'MANUAL') || [];
    
    // Calculate Normative Baseline (Returns Arrays of Loads now)
    const lightingLoads = calculateNormativeLighting(formData.area || 0, projectVoltage);
    const tugLoads = calculateNormativeTUGs(formData.perimeter || 0, formData.roomType as RoomType, projectVoltage);

    // Merge: New Normative Arrays + Existing Manual
    setFormData(prev => ({
        ...prev,
        loads: [...lightingLoads, ...tugLoads, ...manualLoads]
    }));
  }, [formData.area, formData.perimeter, formData.roomType, projectVoltage]);

  // --- VALIDATION LOGIC ---
  const validateCompatibility = (roomType: RoomType, zoneId: string): string | null => {
      const zone = state.zones.find(z => z.id === zoneId);
      if (!zone) return null;

      const isWetRoom = [RoomType.BANHEIRO, RoomType.COZINHA_SERVICO, RoomType.VARANDA].includes(roomType);
      
      // Check for Water Influence (Category A, Code AD)
      // AD1 = Negligible (Dry)
      // AD2+ = Wet capable
      const waterInfluence = zone.influences.find(i => i.category === 'A' && i.code === 'AD');
      const isDryZone = !waterInfluence || waterInfluence.class === 1;

      if (isWetRoom && isDryZone) {
          return `Incompatibilidade Normativa: O ambiente '${roomType}' é considerado úmido/molhado, mas a Zona '${zone.name}' está definida como Seca (AD1). Selecione uma Zona com classificação AD2 ou superior, ou ajuste as influências da Zona.`;
      }

      return null;
  };

  // Check validation whenever Type or Zone changes
  useEffect(() => {
      if (formData.roomType && formData.zoneId) {
          const error = validateCompatibility(formData.roomType as RoomType, formData.zoneId);
          setValidationError(error);
      } else {
          setValidationError(null);
      }
  }, [formData.roomType, formData.zoneId, state.zones]);

  // --- HANDLERS ---

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.zoneId) return;
    if (validationError) return; // Block submit on error

    if (editingId) {
      updateLocal(editingId, formData);
    } else {
      addLocal(formData as Local);
    }
    resetForm();
  };

  const startEdit = (local: Local) => {
    setFormData(local);
    setEditingId(local.id);
    setIsAdding(true);
    setActiveTab('GENERAL');
  };

  // --- INDIVIDUAL LOAD MANAGEMENT ---

  const calculateLoadVA = (form: LoadFormState): number => {
      if (form.mode === 'VA') return form.powerVA;
      if (form.mode === 'W_FP') {
          return (form.powerW && form.powerFactor) ? form.powerW / form.powerFactor : 0;
      }
      if (form.mode === 'CURRENT') {
          const factor = form.phaseSystem === 'TRIFASICO' ? 1.73205 : 1;
          return (form.currentA && form.voltage) ? form.currentA * form.voltage * factor : 0;
      }
      return 0;
  };

  const openAddLoadModal = () => {
      // Defaulting to TUG as it's common
      setLoadForm({
          ...initialLoadState,
          type: LoadType.TUG,
          name: 'Nova Carga',
          voltage: availableVoltages[0] || 127
      });
      setIsEditingLoad(false);
      setShowLoadModal(true);
  };

  const openEditLoadModal = (load: Load) => {
      setLoadForm({
          id: load.id,
          name: load.name,
          type: load.type,
          mode: load.inputMode || 'VA',
          powerVA: load.powerVA,
          powerW: load.powerW || 0,
          powerFactor: load.powerFactor || 0.92,
          currentA: load.currentA || 0,
          voltage: load.voltage,
          phaseSystem: load.phaseSystem || 'MONO'
      });
      setIsEditingLoad(true);
      setShowLoadModal(true);
  };

  const saveLoad = () => {
      const va = calculateLoadVA(loadForm);
      if (!loadForm.name || va <= 0) return;

      const newLoad: Load = {
          id: loadForm.id || generateId(),
          name: loadForm.name,
          type: loadForm.type,
          powerVA: Math.round(va),
          voltage: loadForm.voltage,
          origin: 'MANUAL',
          description: loadForm.type === LoadType.TUE ? `TUE (${loadForm.phaseSystem})` : 'Carga Adicional Manual',
          inputMode: loadForm.mode,
          powerW: loadForm.mode === 'W_FP' ? loadForm.powerW : undefined,
          powerFactor: loadForm.mode === 'W_FP' ? loadForm.powerFactor : undefined,
          currentA: loadForm.mode === 'CURRENT' ? loadForm.currentA : undefined,
          phaseSystem: loadForm.phaseSystem
      };

      if (isEditingLoad && loadForm.id) {
           setFormData(prev => ({
              ...prev,
              loads: prev.loads?.map(l => l.id === loadForm.id ? newLoad : l)
          }));
      } else {
          setFormData(prev => ({
              ...prev,
              loads: [...(prev.loads || []), newLoad]
          }));
      }
      setShowLoadModal(false);
  };

  const removeLoad = (loadId: string) => {
      setFormData(prev => ({
          ...prev,
          loads: prev.loads?.filter(l => l.id !== loadId)
      }));
  };

  const getZone = (id: string) => state.zones.find(z => z.id === id);

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Locais e Ambientes</h2>
          <p className="text-slate-500 dark:text-slate-400 mt-2">
            Defina os ambientes físicos, associe-os a uma Zona e gerencie as cargas.
          </p>
        </div>
        
        {!isAdding && (
          <button 
            onClick={() => setIsAdding(true)}
            className="flex items-center space-x-2 bg-brand-600 text-white px-4 py-2 rounded-md hover:bg-brand-700 transition-colors shadow-sm"
          >
            <Plus size={18} />
            <span>Novo Local</span>
          </button>
        )}
      </div>

      {/* --- VALIDATION GATE --- */}
      {state.zones.length === 0 && (
          <div className="bg-amber-50 dark:bg-amber-900/20 border-l-4 border-amber-500 p-4 mb-6 rounded-r">
              <div className="flex">
                  <AlertCircle className="h-5 w-5 text-amber-500" />
                  <div className="ml-3">
                      <p className="text-sm text-amber-700 dark:text-amber-400 font-bold">Atenção</p>
                      <p className="text-sm text-amber-600 dark:text-amber-300">
                          Você precisa criar pelo menos uma <strong>Zona de Influência</strong> antes de definir Locais. 
                          O Local herda as regras normativas da Zona.
                      </p>
                  </div>
              </div>
          </div>
      )}

      {/* --- ADD / EDIT FORM --- */}
      {isAdding && (
        <div className="bg-white dark:bg-slate-800 rounded-lg shadow-xl border border-brand-200 dark:border-brand-900 overflow-hidden mb-8 ring-1 ring-slate-900/5">
            
            {/* Header with Tabs */}
            <div className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-700">
               <div className="px-6 py-4 flex justify-between items-center">
                   <h3 className="text-lg font-bold text-brand-800 dark:text-brand-400">
                       {editingId ? 'Editar Local' : 'Novo Ambiente Físico'}
                   </h3>
                   {validationError && (
                       <div className="text-xs text-red-600 bg-red-100 dark:bg-red-900/30 dark:text-red-300 px-3 py-1 rounded-full border border-red-200 font-bold flex items-center animate-pulse">
                           <ShieldAlert size={14} className="mr-2"/> Erro de Compatibilidade
                       </div>
                   )}
               </div>
               
               {/* TABS */}
               <div className="flex px-6 space-x-1">
                   <button 
                       onClick={() => setActiveTab('GENERAL')}
                       className={`px-4 py-2 text-sm font-medium rounded-t-lg border-t border-x ${
                           activeTab === 'GENERAL' 
                           ? 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-brand-600 dark:text-brand-400 -mb-px' 
                           : 'bg-slate-100 dark:bg-slate-900/50 border-transparent text-slate-500 hover:text-slate-700'
                       }`}
                   >
                       <Home size={16} className="inline mr-2 mb-0.5"/>
                       Geral & Definições
                   </button>
                   <button 
                       onClick={() => setActiveTab('LOADS')}
                       className={`px-4 py-2 text-sm font-medium rounded-t-lg border-t border-x ${
                           activeTab === 'LOADS' 
                           ? 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-brand-600 dark:text-brand-400 -mb-px' 
                           : 'bg-slate-100 dark:bg-slate-900/50 border-transparent text-slate-500 hover:text-slate-700'
                       }`}
                   >
                       <List size={16} className="inline mr-2 mb-0.5"/>
                       Cargas & TUEs ({formData.loads?.length || 0})
                   </button>
               </div>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6">
                
                {/* --- TAB: GENERAL --- */}
                {activeTab === 'GENERAL' && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-fade-in">
                        
                        {/* INPUTS */}
                        <div className="space-y-5">
                            <h4 className="font-bold text-slate-700 dark:text-slate-300 text-sm uppercase tracking-wider mb-2 flex items-center">
                                <Home size={16} className="mr-2"/> Dados do Ambiente
                            </h4>
                            
                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Nome do Local</label>
                                <input
                                    required autoFocus
                                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-brand-500"
                                    placeholder="Ex: Sala de Estar, Cozinha..."
                                    value={formData.name}
                                    onChange={e => setFormData({...formData, name: e.target.value})}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Zona de Influência (Pai)</label>
                                <select
                                    required
                                    className={`w-full px-3 py-2 border rounded bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-brand-500 ${
                                        validationError ? 'border-red-500 ring-1 ring-red-500' : 'border-slate-300 dark:border-slate-600'
                                    }`}
                                    value={formData.zoneId}
                                    onChange={e => setFormData({...formData, zoneId: e.target.value})}
                                >
                                    <option value="">Selecione a Zona...</option>
                                    {state.zones.map(z => <option key={z.id} value={z.id}>{z.name}</option>)}
                                </select>
                                {validationError ? (
                                    <div className="mt-2 text-xs p-2 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 rounded border border-red-200 dark:border-red-800 flex items-start">
                                        <AlertCircle size={14} className="mr-1.5 mt-0.5 flex-shrink-0"/>
                                        {validationError}
                                    </div>
                                ) : formData.zoneId && (
                                    <div className="mt-2 text-xs p-2 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 rounded border border-blue-100 dark:border-blue-800">
                                        <strong>Herança:</strong> {getZone(formData.zoneId || '')?.influences.map(i => i.code + i.class).join(', ')}
                                    </div>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Tipo de Ambiente (Uso)</label>
                                <select
                                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                                    value={formData.roomType}
                                    onChange={e => setFormData({...formData, roomType: e.target.value as RoomType})}
                                >
                                    <option value={RoomType.SALA_DORMITORIO}>Sala / Dormitório</option>
                                    <option value={RoomType.COZINHA_SERVICO}>Cozinha / Área de Serviço</option>
                                    <option value={RoomType.BANHEIRO}>Banheiro</option>
                                    <option value={RoomType.HALL_CORREDOR}>Hall / Corredor</option>
                                    <option value={RoomType.VARANDA}>Varanda</option>
                                    <option value={RoomType.OUTROS}>Outros</option>
                                </select>
                                <p className="text-[10px] text-slate-500 mt-1">Define regra de cálculo de TUGs e validação de umidade.</p>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Área (m²)</label>
                                    <input
                                        type="number" step="0.01" min="0" required
                                        className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                                        value={formData.area || ''}
                                        onChange={e => setFormData({...formData, area: Number(e.target.value)})}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Perímetro (m)</label>
                                    <input
                                        type="number" step="0.01" min="0" required
                                        className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                                        value={formData.perimeter || ''}
                                        onChange={e => setFormData({...formData, perimeter: Number(e.target.value)})}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* SUMMARY CARDS (Read-Only Preview) */}
                        <div className="space-y-4">
                            <h4 className="font-bold text-slate-700 dark:text-slate-300 text-sm uppercase tracking-wider mb-2 flex items-center">
                                <Calculator size={16} className="mr-2"/> Previsão Normativa (Automática)
                            </h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                                Baseado na área e perímetro, a NBR 5410 exige o seguinte mínimo (estes valores já foram adicionados como cargas):
                            </p>

                            <div className="bg-yellow-50 dark:bg-yellow-900/10 p-4 rounded-lg border border-yellow-200 dark:border-yellow-800 flex items-start">
                                <Lightbulb size={24} className="text-yellow-600 dark:text-yellow-400 mr-3 mt-1"/>
                                <div>
                                    <div className="font-bold text-slate-800 dark:text-slate-200">Iluminação</div>
                                    <div className="text-2xl font-mono text-yellow-700 dark:text-yellow-400 font-bold">
                                        {formData.loads?.filter(l => l.type === LoadType.LIGHTING && l.origin === 'NORMATIVE').reduce((acc,l)=>acc+l.powerVA,0)} VA
                                    </div>
                                    <div className="text-xs text-slate-500 mt-1">
                                        {formData.loads?.filter(l => l.type === LoadType.LIGHTING && l.origin === 'NORMATIVE').length} ponto(s) definido(s)
                                    </div>
                                </div>
                            </div>

                            <div className="bg-blue-50 dark:bg-blue-900/10 p-4 rounded-lg border border-blue-200 dark:border-blue-800 flex items-start">
                                <Plug size={24} className="text-blue-600 dark:text-blue-400 mr-3 mt-1"/>
                                <div>
                                    <div className="font-bold text-slate-800 dark:text-slate-200">Tomadas (TUGs)</div>
                                    <div className="text-2xl font-mono text-blue-700 dark:text-blue-400 font-bold">
                                        {formData.loads?.filter(l => l.type === LoadType.TUG && l.origin === 'NORMATIVE').reduce((acc,l)=>acc+l.powerVA,0)} VA
                                    </div>
                                    <div className="text-xs text-slate-500 mt-1">
                                        {formData.loads?.filter(l => l.type === LoadType.TUG && l.origin === 'NORMATIVE').length} ponto(s) definido(s)
                                    </div>
                                </div>
                            </div>

                            <div className="text-center mt-6">
                                <button type="button" onClick={() => setActiveTab('LOADS')} className="text-brand-600 hover:underline text-sm flex items-center justify-center w-full">
                                    Ver e Editar Cargas Individuais <ArrowRight size={14} className="ml-1"/>
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* --- TAB: LOADS (Detailed Management) --- */}
                {activeTab === 'LOADS' && (
                    <div className="animate-fade-in space-y-4">
                         
                         {/* Toolbar */}
                         <div className="flex justify-end mb-4 border-b border-slate-100 dark:border-slate-700 pb-4">
                             <button 
                                type="button" 
                                onClick={openAddLoadModal} 
                                className="flex items-center px-4 py-2 bg-brand-600 text-white rounded hover:bg-brand-700 text-sm font-bold shadow-sm"
                             >
                                 <Plus size={16} className="mr-1"/> Nova Carga
                             </button>
                         </div>

                         {/* Loads List */}
                         <div className="space-y-2 max-h-[400px] overflow-y-auto">
                            {(formData.loads || []).length === 0 ? (
                                <div className="text-center py-8 text-slate-400 italic">
                                    Nenhuma carga definida. Volte para a aba "Geral" para gerar cargas normativas ou adicione manualmente acima.
                                </div>
                            ) : (
                                formData.loads!.map((load, idx) => (
                                    <div key={idx} className={`flex items-center justify-between p-3 rounded border ${
                                        load.type === LoadType.LIGHTING ? 'bg-yellow-50 border-yellow-200 dark:bg-yellow-900/10 dark:border-yellow-800' :
                                        load.type === LoadType.TUE ? 'bg-red-50 border-red-200 dark:bg-red-900/10 dark:border-red-800' :
                                        'bg-white border-slate-200 dark:bg-slate-800 dark:border-slate-700'
                                    }`}>
                                        <div className="flex items-center gap-3">
                                            <div className={`p-2 rounded-full ${
                                                load.type === LoadType.LIGHTING ? 'bg-yellow-100 text-yellow-600' :
                                                load.type === LoadType.TUE ? 'bg-red-100 text-red-600' : 'bg-slate-100 text-slate-600'
                                            }`}>
                                                {load.type === LoadType.LIGHTING ? <Lightbulb size={18}/> : <Plug size={18}/>}
                                            </div>
                                            <div>
                                                <div className="font-bold text-sm text-slate-800 dark:text-slate-200 flex items-center">
                                                    {load.name}
                                                    {load.origin === 'NORMATIVE' && <span className="ml-2 text-[10px] bg-slate-200 text-slate-600 px-1 rounded uppercase">Norma</span>}
                                                </div>
                                                <div className="text-xs text-slate-500">{load.description || 'Carga manual'}</div>
                                            </div>
                                        </div>
                                        
                                        <div className="flex items-center gap-4">
                                            <div className="text-right">
                                                <div className="font-mono font-bold text-slate-700 dark:text-slate-300">{load.powerVA} VA</div>
                                                <div className="text-[10px] text-slate-400">{load.voltage} V</div>
                                            </div>
                                            <div className="flex gap-1">
                                                <button type="button" onClick={() => openEditLoadModal(load)} className="p-1.5 text-slate-400 hover:text-brand-600 rounded hover:bg-slate-100"><Edit2 size={16}/></button>
                                                {/* Allow deleting any load, including normative (user might want to override logic completely) */}
                                                <button type="button" onClick={() => removeLoad(load.id)} className="p-1.5 text-slate-400 hover:text-red-600 rounded hover:bg-slate-100"><Trash2 size={16}/></button>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                         </div>
                    </div>
                )}

                {/* --- FOOTER ACTIONS --- */}
                <div className="flex justify-end gap-3 pt-6 mt-6 border-t border-slate-100 dark:border-slate-700">
                    <button type="button" onClick={resetForm} className="px-4 py-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded">Cancelar</button>
                    <button type="submit" disabled={!!validationError} className="px-6 py-2 bg-brand-600 text-white font-bold rounded shadow-sm hover:bg-brand-700 flex items-center disabled:opacity-50 disabled:cursor-not-allowed">
                        <Save size={18} className="mr-2"/>
                        {editingId ? 'Salvar Alterações' : 'Criar Local'}
                    </button>
                </div>
            </form>
        </div>
      )}

      {/* --- ADD/EDIT LOAD MODAL --- */}
      {showLoadModal && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
              <div className="bg-white dark:bg-slate-800 rounded-lg shadow-xl w-full max-w-md overflow-hidden animate-fade-in">
                  <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-900">
                      <h4 className="font-bold text-slate-800 dark:text-slate-200">
                          {isEditingLoad ? 'Editar Carga' : 'Adicionar Carga'}
                      </h4>
                      <button onClick={() => setShowLoadModal(false)}><X size={20} className="text-slate-400 hover:text-slate-600"/></button>
                  </div>
                  <div className="p-4 space-y-4">
                      <div className="grid grid-cols-1 gap-4">
                          <div>
                              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Tipo de Carga</label>
                              <select 
                                   className="w-full border p-2 rounded text-sm dark:bg-slate-900 dark:border-slate-600"
                                   value={loadForm.type}
                                   onChange={e => setLoadForm({...loadForm, type: e.target.value as LoadType})}
                                   disabled={isEditingLoad} // Prevent changing type during edit for simplicity
                               >
                                   <option value={LoadType.TUG}>Tomada de Uso Geral (TUG)</option>
                                   <option value={LoadType.LIGHTING}>Iluminação</option>
                                   <option value={LoadType.TUE}>Equipamento Específico (TUE)</option>
                               </select>
                          </div>
                      
                          <div>
                              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Nome da Carga</label>
                              <input 
                                  autoFocus
                                  className="w-full border p-2 rounded text-sm dark:bg-slate-900 dark:border-slate-600"
                                  value={loadForm.name}
                                  onChange={e => setLoadForm({...loadForm, name: e.target.value})}
                                  placeholder={loadForm.type === LoadType.LIGHTING ? "Ex: Ponto Central" : "Ex: TUG 01"}
                              />
                          </div>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
                          <div>
                               <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Modo de Entrada</label>
                               <select 
                                   className="w-full border p-2 rounded text-sm dark:bg-slate-900 dark:border-slate-600"
                                   value={loadForm.mode}
                                   onChange={e => setLoadForm({...loadForm, mode: e.target.value as TueInputMode})}
                               >
                                   <option value="VA">Potência (VA)</option>
                                   <option value="W_FP">Watts + FP</option>
                                   <option value="CURRENT">Corrente (A)</option>
                               </select>
                          </div>
                          <div>
                              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Tensão</label>
                              <select 
                                  className="w-full border p-2 rounded text-sm dark:bg-slate-900 dark:border-slate-600"
                                  value={loadForm.voltage}
                                  onChange={e => setLoadForm({...loadForm, voltage: Number(e.target.value)})}
                              >
                                  {availableVoltages.map(v => <option key={v} value={v}>{v}V</option>)}
                              </select>
                          </div>
                      </div>

                      <div className="bg-slate-50 dark:bg-slate-900/50 p-3 rounded border border-slate-200 dark:border-slate-700">
                          {loadForm.mode === 'VA' && (
                              <div>
                                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Potência (VA)</label>
                                  <input type="number" className="w-full border p-2 rounded text-sm dark:bg-slate-900 dark:border-slate-600"
                                      value={loadForm.powerVA} onChange={e => setLoadForm({...loadForm, powerVA: Number(e.target.value)})}
                                  />
                              </div>
                          )}
                          {loadForm.mode === 'W_FP' && (
                              <div className="flex gap-2">
                                  <div className="flex-1">
                                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Watts (W)</label>
                                      <input type="number" className="w-full border p-2 rounded text-sm dark:bg-slate-900 dark:border-slate-600"
                                          value={loadForm.powerW} onChange={e => setLoadForm({...loadForm, powerW: Number(e.target.value)})}
                                      />
                                  </div>
                                  <div className="w-24">
                                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1">FP</label>
                                      <input type="number" step="0.01" max="1" className="w-full border p-2 rounded text-sm dark:bg-slate-900 dark:border-slate-600"
                                          value={loadForm.powerFactor} onChange={e => setLoadForm({...loadForm, powerFactor: Number(e.target.value)})}
                                      />
                                  </div>
                              </div>
                          )}
                          {loadForm.mode === 'CURRENT' && (
                              <div>
                                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Corrente (A)</label>
                                  <input type="number" step="0.1" className="w-full border p-2 rounded text-sm dark:bg-slate-900 dark:border-slate-600"
                                      value={loadForm.currentA} onChange={e => setLoadForm({...loadForm, currentA: Number(e.target.value)})}
                                  />
                              </div>
                          )}
                          
                          <div className="text-right mt-2 text-xs font-mono text-brand-600 font-bold">
                              Resultante: {Math.round(calculateLoadVA(loadForm))} VA
                          </div>
                      </div>

                      {loadForm.type === LoadType.TUE && (
                           <div>
                               <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Sistema de Fases</label>
                               <select className="w-full border p-2 rounded text-sm dark:bg-slate-900 dark:border-slate-600"
                                   value={loadForm.phaseSystem} onChange={e => setLoadForm({...loadForm, phaseSystem: e.target.value as any})}
                               >
                                   <option value="MONO">Monofásico (F+N)</option>
                                   <option value="BIFASICO">Bifásico (F+F)</option>
                                   <option value="TRIFASICO">Trifásico (3F)</option>
                               </select>
                           </div>
                      )}

                      <button onClick={saveLoad} className="w-full bg-brand-600 text-white py-2 rounded font-bold hover:bg-brand-700">
                          Confirmar
                      </button>
                  </div>
              </div>
          </div>
      )}

      {/* --- LIST --- */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {state.locals.map(local => {
              const zone = getZone(local.zoneId);
              const totalPower = local.loads.reduce((acc, l) => acc + l.powerVA, 0);
              const lightingCount = local.loads.filter(l => l.type === LoadType.LIGHTING).length;
              const tugCount = local.loads.filter(l => l.type === LoadType.TUG).length;
              const tueCount = local.loads.filter(l => l.type === LoadType.TUE).length;
              const hasAdjustments = local.loads.some(l => l.isAdjusted || l.origin === 'MANUAL');

              return (
                  <div key={local.id} className="bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 hover:border-brand-400 transition-all group flex flex-col">
                      <div className="p-5 flex-1">
                          <div className="flex justify-between items-start mb-2">
                              <div>
                                <h3 className="font-bold text-lg text-slate-800 dark:text-slate-100">{local.name}</h3>
                                <div className="flex items-center text-xs text-slate-500 mt-0.5">
                                    <MapPin size={12} className="mr-1"/>
                                    Zona: {zone?.name || '??'}
                                </div>
                              </div>
                              <div className="text-right">
                                  <span className="block font-mono font-bold text-lg text-brand-600 dark:text-brand-400">{totalPower} VA</span>
                              </div>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-2 mt-4 text-xs text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/50 p-2 rounded">
                              <div>Área: <strong>{local.area} m²</strong></div>
                              <div>Perímetro: <strong>{local.perimeter} m</strong></div>
                          </div>

                          <div className="mt-4 space-y-1">
                              <div className="text-xs font-semibold uppercase text-slate-400 mb-1 flex justify-between">
                                  <span>Cargas</span>
                                  {hasAdjustments && <span className="text-brand-600 flex items-center"><Info size={10} className="mr-1"/> Editado</span>}
                              </div>
                              <div className="flex justify-between text-sm border-b border-slate-100 dark:border-slate-700 pb-1">
                                  <span className="flex items-center"><Lightbulb size={12} className="mr-1"/> Iluminação</span>
                                  <span className="font-mono">{lightingCount} pts</span>
                              </div>
                              <div className="flex justify-between text-sm border-b border-slate-100 dark:border-slate-700 pb-1">
                                  <span className="flex items-center"><Plug size={12} className="mr-1"/> TUGs</span>
                                  <span className="font-mono">{tugCount} pts</span>
                              </div>
                              <div className="flex justify-between text-sm">
                                  <span className="flex items-center text-red-600 dark:text-red-400"><Zap size={12} className="mr-1"/> TUEs</span>
                                  <span className="font-mono font-bold">{tueCount} pts</span>
                              </div>
                          </div>
                      </div>
                      
                      <div className="bg-slate-50 dark:bg-slate-900/50 p-3 flex justify-end space-x-2 border-t border-slate-100 dark:border-slate-700 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => startEdit(local)} className="p-1.5 text-slate-500 hover:text-brand-600" title="Editar Local"><Edit2 size={16} /></button>
                        <button onClick={() => removeLocal(local.id)} className="p-1.5 text-slate-500 hover:text-red-600" title="Excluir Local"><Trash2 size={16} /></button>
                      </div>
                  </div>
              );
          })}
          
          {state.locals.length === 0 && !isAdding && (
              <div className="col-span-full py-12 text-center border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-lg">
                  <p className="text-slate-500 mb-4">Nenhum local cadastrado.</p>
                  <button onClick={() => setIsAdding(true)} className="text-brand-600 hover:underline">Cadastrar Primeiro Local</button>
              </div>
          )}
      </div>
    </div>
  );
};