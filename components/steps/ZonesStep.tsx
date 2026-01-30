import React, { useState, useMemo } from 'react';
import { useProject } from '../../context/ProjectContext';
import { ZONE_PRESETS } from '../../constants';
import { Zone, ZoneOrigin, Influence } from '../../types';
import { Trash2, Edit2, Plus, Info, X, AlertCircle, HelpCircle, Wand2, BookOpen, Check, Eye, EyeOff } from 'lucide-react';

// --- WIZARD CONFIGURATION (Knowledge Base) ---
// Maps human questions to NBR 5410 codes and impacts
const WIZARD_STEPS = [
  {
    id: 'water',
    category: 'A',
    title: 'Presença de Água (Ambiente)',
    description: 'A zona está sujeita a qual nível de umidade ou contato com água?',
    options: [
      { id: 'AD1', label: 'Seco / Desprezível', code: 'AD', class: 1, desc: 'Probabilidade de presença de água é desprezível.', impact: 'IPX0 aceitável (sem proteção especial).' },
      { id: 'AD2', label: 'Gotejamento (Vertical)', code: 'AD', class: 2, desc: 'Gotas de água caindo verticalmente (ex: condensação).', impact: 'Exige invólucros IPX1 ou IPX2.' },
      { id: 'AD3', label: 'Chuva / Aspersão Leve', code: 'AD', class: 3, desc: 'Água caindo obliquamente (chuva e vento).', impact: 'Exige invólucros IPX3.' },
      { id: 'AD4', label: 'Lavagem / Chuveiro', code: 'AD', class: 4, desc: 'Água em todas as direções (banho, lavagem simples).', impact: 'Exige IPX4 no mínimo. Zonas de banho possuem volumes de proibição.' },
      { id: 'AD5', label: 'Jatos de Água (Pressão)', code: 'AD', class: 5, desc: 'Jatos sob pressão (mangueira de jardim/lavagem).', impact: 'Exige IPX5.' },
    ]
  },
  {
    id: 'solids',
    category: 'A',
    title: 'Poeira e Sólidos (Ambiente)',
    description: 'Existe presença significativa de poeira ou objetos estranhos neste contexto?',
    options: [
      { id: 'AE1', label: 'Desprezível (Limpo)', code: 'AE', class: 1, desc: 'Ambiente doméstico ou escritório padrão.', impact: 'IP2X ou IP4X (padrão).' },
      { id: 'AE2', label: 'Poeira Leve (Depósitos)', code: 'AE', class: 2, desc: 'Pequenos objetos ou poeira não condutiva.', impact: 'Exige invólucros IP4X ou superior.' },
      { id: 'AE3', label: 'Poeira Intensa (Industrial)', code: 'AE', class: 3, desc: 'Poeira em suspensão significativa.', impact: 'Exige invólucros IP5X (protegido contra poeira).' },
    ]
  },
  {
    id: 'people',
    category: 'B',
    title: 'Utilização (Pessoas)',
    description: 'Quem frequenta ou utiliza esta zona predominantemente?',
    options: [
      { id: 'BA1', label: 'Pessoas Comuns (Leigos)', code: 'BA', class: 1, desc: 'Pessoas não advertidas nem qualificadas.', impact: 'Proteção básica contra choques obrigatória (DR recomendado em áreas úmidas).' },
      { id: 'BA2', label: 'Crianças (Creches/Escolas)', code: 'BA', class: 2, desc: 'Crianças em locais projetados para elas.', impact: 'Tomadas com obturador, dificuldade de acesso a partes vivas.' },
      { id: 'BA3', label: 'Pessoas com Deficiência', code: 'BA', class: 3, desc: 'Pessoas com capacidade física ou mental reduzida.', impact: 'Acessibilidade de comandos e tomadas em alturas específicas.' },
      { id: 'BA4', label: 'Pessoas Advertidas (Indústria)', code: 'BA', class: 4, desc: 'Manutenção ou operação supervisionada.', impact: 'Permite certas flexibilizações de acesso por profissionais.' },
    ]
  },
  {
    id: 'construction',
    category: 'C',
    title: 'Construção (Prédio)',
    description: 'Qual a característica predominante da estrutura e materiais nesta zona?',
    options: [
      { id: 'CA1', label: 'Não Combustível (Alvenaria)', code: 'CA', class: 1, desc: 'Materiais que não propagam fogo (tijolo, concreto).', impact: 'Instalação padrão.' },
      { id: 'CA2', label: 'Combustível (Madeira)', code: 'CA', class: 2, desc: 'Materiais combustíveis (madeira, dry-wall combustível).', impact: 'Cuidados contra ignição. Eletrodutos não propagantes de chama obrigatórios.' },
    ]
  }
];

export const ZonesStep: React.FC = () => {
  const { state, addZone, removeZone, updateZone } = useProject();
  
  // UI States
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [creationMode, setCreationMode] = useState<'PRESET' | 'WIZARD' | 'MANUAL'>('PRESET');
  const [showTechnical, setShowTechnical] = useState(false); // Toggle for technical justification
  const [error, setError] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState<Partial<Zone>>({
    name: '',
    type: '',
    origin: ZoneOrigin.PRESET,
    influences: []
  });

  // Manual Influence State
  const [newManualInfluence, setNewManualInfluence] = useState<Influence>({
    category: 'A',
    code: 'AA',
    class: 1,
    description: ''
  });

  // Wizard State
  const [wizardSelections, setWizardSelections] = useState<Record<string, string>>({});

  // --- Handlers ---

  const resetForm = () => {
    setFormData({ name: '', type: '', origin: ZoneOrigin.PRESET, influences: [] });
    setWizardSelections({});
    setCreationMode('PRESET');
    setIsAdding(false);
    setEditingId(null);
    setError(null);
  };

  const handlePresetSelect = (key: string) => {
    const preset = ZONE_PRESETS[key];
    setFormData({
      ...preset,
      name: preset.name || '',
      origin: ZoneOrigin.PRESET
    });
    setError(null);
  };

  const handleWizardSelect = (stepId: string, optionId: string) => {
    setWizardSelections(prev => ({ ...prev, [stepId]: optionId }));
  };

  // Convert Wizard answers to Influence objects
  const applyWizardToForm = () => {
    const influences: Influence[] = [];
    
    WIZARD_STEPS.forEach(step => {
      const selectedId = wizardSelections[step.id];
      const option = step.options.find(opt => opt.id === selectedId);
      if (option) {
        influences.push({
          category: step.category as any,
          code: option.code,
          class: option.class,
          description: option.desc
        });
      }
    });

    setFormData(prev => ({
      ...prev,
      type: 'Definido pelo Assistente',
      origin: ZoneOrigin.CUSTOM,
      influences: influences
    }));
  };

  // Add manual influence
  const addManualInfluence = () => {
    if (!newManualInfluence.code) return;
    setFormData(prev => ({
        ...prev,
        origin: ZoneOrigin.CUSTOM, // Force custom if editing manually
        influences: [...(prev.influences || []), { ...newManualInfluence }]
    }));
    setNewManualInfluence({ category: 'A', code: '', class: 1, description: '' });
  };

  const removeInfluence = (index: number) => {
    setFormData(prev => ({
        ...prev,
        origin: ZoneOrigin.CUSTOM,
        influences: prev.influences?.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // If in Wizard mode, ensure we applied the wizard selection
    let finalData = { ...formData };
    if (creationMode === 'WIZARD') {
        const influences: Influence[] = [];
        WIZARD_STEPS.forEach(step => {
            const selectedId = wizardSelections[step.id];
            const option = step.options.find(opt => opt.id === selectedId);
            if (option) {
                influences.push({
                    category: step.category as any,
                    code: option.code,
                    class: option.class,
                    description: option.desc
                });
            }
        });
        if (influences.length > 0) {
            finalData.influences = influences;
            finalData.origin = ZoneOrigin.CUSTOM;
            finalData.type = 'Definido pelo Assistente';
        }
    }

    if (!finalData.name) {
        setError("O nome da Zona de Influência é obrigatório.");
        return;
    }

    if (!finalData.influences || finalData.influences.length === 0) {
        setError("A zona deve possuir pelo menos uma influência definida.");
        return;
    }

    if (editingId) {
      updateZone(editingId, finalData);
    } else {
      addZone(finalData as Zone);
    }
    
    resetForm();
  };

  const startEdit = (zone: Zone) => {
    setFormData(zone);
    setEditingId(zone.id);
    setCreationMode('MANUAL'); // Editing usually implies manual control or showing existing state
    setIsAdding(true);
    setError(null);
  };

  // Helper to find impact text from knowledge base
  const getImpactText = (inf: Influence) => {
      // Try to find in wizard steps first
      for (const step of WIZARD_STEPS) {
          const opt = step.options.find(o => o.code === inf.code && o.class === inf.class);
          if (opt) return opt.impact;
      }
      return "Impacto específico definido por norma.";
  };

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Zonas de Influência</h2>
          <p className="text-slate-500 dark:text-slate-400 mt-2">
            Defina os contextos normativos do projeto (ex: Área Seca, Área Molhada). As influências definidas aqui serão herdadas pelos Locais físicos.
          </p>
        </div>
        
        <div className="flex items-center gap-3">
            <button
                onClick={() => setShowTechnical(!showTechnical)}
                className={`flex items-center space-x-2 px-3 py-2 rounded-md text-sm border transition-colors ${
                    showTechnical 
                    ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800' 
                    : 'bg-white text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                }`}
                title={showTechnical ? "Ocultar detalhes técnicos normativos" : "Mostrar justificativa normativa"}
            >
                {showTechnical ? <EyeOff size={16} /> : <Eye size={16} />}
                <span className="hidden sm:inline">{showTechnical ? 'Ocultar Justificativa' : 'Mostrar Justificativa Normativa'}</span>
            </button>

            {!isAdding && (
            <button 
                onClick={() => { setIsAdding(true); setCreationMode('PRESET'); }}
                className="flex items-center space-x-2 bg-brand-600 text-white px-4 py-2 rounded-md hover:bg-brand-700 transition-colors shadow-sm"
            >
                <Plus size={18} />
                <span>Nova Zona</span>
            </button>
            )}
        </div>
      </div>

      {/* --- ADD / EDIT FORM --- */}
      {isAdding && (
        <div className="bg-white dark:bg-slate-800 rounded-lg shadow-xl border border-brand-100 dark:border-brand-900 overflow-hidden mb-10 ring-1 ring-slate-900/5">
            
            {/* Form Header / Tabs */}
            <div className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-700 px-6 py-4">
                <div className="flex justify-between items-center mb-4">
                     <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">
                        {editingId ? 'Editar Zona' : 'Nova Zona de Influência'}
                     </h3>
                     {error && (
                        <div className="flex items-center text-red-600 dark:text-red-400 text-xs font-bold bg-red-50 dark:bg-red-900/30 px-3 py-1 rounded-full border border-red-200 dark:border-red-800 animate-pulse">
                            <AlertCircle size={14} className="mr-2" />
                            {error}
                        </div>
                    )}
                </div>

                {/* Name Input */}
                <div className="mb-6">
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Nome da Zona (Contexto)</label>
                    <input
                        autoFocus
                        type="text"
                        className="w-full px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400"
                        placeholder="Ex: Zona Seca, Zona Molhada, Área Externa, Casa de Máquinas..."
                        value={formData.name}
                        onChange={e => setFormData({...formData, name: e.target.value})}
                    />
                </div>

                {/* Mode Tabs */}
                <div className="flex space-x-1 bg-slate-200 dark:bg-slate-700 p-1 rounded-lg w-full md:w-fit">
                    <button
                        onClick={() => setCreationMode('PRESET')}
                        className={`flex-1 md:flex-none px-4 py-2 rounded-md text-sm font-medium transition-all ${
                            creationMode === 'PRESET' ? 'bg-white dark:bg-slate-600 text-brand-600 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                    >
                        Modelos Prontos
                    </button>
                    <button
                        onClick={() => setCreationMode('WIZARD')}
                        className={`flex-1 md:flex-none px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center justify-center space-x-2 ${
                            creationMode === 'WIZARD' ? 'bg-white dark:bg-slate-600 text-brand-600 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                    >
                        <Wand2 size={16} />
                        <span>Assistente (Wizard)</span>
                    </button>
                    <button
                        onClick={() => setCreationMode('MANUAL')}
                        className={`flex-1 md:flex-none px-4 py-2 rounded-md text-sm font-medium transition-all ${
                            creationMode === 'MANUAL' ? 'bg-white dark:bg-slate-600 text-brand-600 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                    >
                        Manual (Avançado)
                    </button>
                </div>
            </div>

            <div className="p-6">
                {/* --- MODE: PRESETS --- */}
                {creationMode === 'PRESET' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-in">
                        {Object.entries(ZONE_PRESETS).map(([key, preset]) => (
                            <button
                                key={key}
                                onClick={() => handlePresetSelect(key)}
                                className={`text-left p-4 rounded-lg border-2 transition-all hover:scale-[1.02] ${
                                    formData.name === preset.name && formData.origin === ZoneOrigin.PRESET
                                    ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/30' 
                                    : 'border-slate-100 dark:border-slate-700 hover:border-brand-200 dark:hover:border-brand-700'
                                }`}
                            >
                                <div className="font-bold text-slate-800 dark:text-slate-200 mb-1">{preset.name}</div>
                                <div className="text-xs text-slate-500 dark:text-slate-400">{preset.type}</div>
                                <div className="mt-3 flex flex-wrap gap-1">
                                    {preset.influences?.map((inf, i) => (
                                        <span key={i} className="text-[10px] font-mono bg-slate-200 dark:bg-slate-700 px-1 rounded text-slate-600 dark:text-slate-300">
                                            {inf.code}{inf.class}
                                        </span>
                                    ))}
                                </div>
                            </button>
                        ))}
                    </div>
                )}

                {/* --- MODE: WIZARD --- */}
                {creationMode === 'WIZARD' && (
                    <div className="space-y-8 animate-fade-in">
                        <div className="bg-blue-50 dark:bg-blue-900/20 border-l-4 border-blue-500 p-4 rounded-r-md mb-6">
                            <p className="text-sm text-blue-800 dark:text-blue-200">
                                Responda às perguntas abaixo sobre o contexto. O sistema traduzirá suas respostas para os códigos da NBR 5410 automaticamente.
                            </p>
                        </div>
                        
                        {WIZARD_STEPS.map((step) => (
                            <div key={step.id} className="border-b border-slate-100 dark:border-slate-700 pb-6 last:border-0 last:pb-0">
                                <h4 className="font-bold text-slate-800 dark:text-slate-200 flex items-center mb-1">
                                    <span className="bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 w-6 h-6 rounded-full flex items-center justify-center text-xs mr-2">{step.category}</span>
                                    {step.title}
                                </h4>
                                <p className="text-sm text-slate-500 dark:text-slate-400 mb-4 ml-8">{step.description}</p>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 ml-8">
                                    {step.options.map((option) => {
                                        const isSelected = wizardSelections[step.id] === option.id;
                                        return (
                                            <button
                                                key={option.id}
                                                onClick={() => handleWizardSelect(step.id, option.id)}
                                                className={`relative text-left p-3 rounded-md border transition-all ${
                                                    isSelected
                                                    ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/40 ring-1 ring-brand-500'
                                                    : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                                                }`}
                                            >
                                                {isSelected && <div className="absolute top-2 right-2 text-brand-600"><Check size={16} /></div>}
                                                <div className={`font-semibold text-sm ${isSelected ? 'text-brand-800 dark:text-brand-300' : 'text-slate-700 dark:text-slate-300'}`}>
                                                    {option.label}
                                                </div>
                                                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                                                    {option.desc}
                                                </div>
                                                {showTechnical && (
                                                    <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-600/50 text-[10px] text-slate-400 dark:text-slate-500 font-mono">
                                                        Norma: {option.code}{option.class}
                                                    </div>
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* --- MODE: MANUAL --- */}
                {creationMode === 'MANUAL' && (
                    <div className="animate-fade-in">
                         <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-md border border-slate-200 dark:border-slate-700 flex flex-col mb-4">
                            <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300 mb-3 flex items-center justify-between">
                                <span className="flex items-center"><Info size={16} className="mr-2"/> Influências Definidas Atuais</span>
                                <span className="text-xs font-normal text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-800 px-2 py-1 rounded border dark:border-slate-700">
                                    {formData.influences?.length || 0}
                                </span>
                            </h4>
                            
                            <div className="space-y-2 mb-4">
                                {formData.influences && formData.influences.length > 0 ? (
                                    <ul className="space-y-2">
                                    {formData.influences.map((inf, idx) => (
                                        <li key={idx} className="bg-white dark:bg-slate-800 p-2 rounded border border-slate-200 dark:border-slate-700 flex justify-between items-center group">
                                        <div className="flex items-center space-x-3">
                                            <span className="font-mono font-bold bg-slate-100 dark:bg-slate-700 px-2 py-1 rounded text-slate-700 dark:text-slate-200 text-sm">
                                                {inf.code}{inf.class}
                                            </span>
                                            <span className="text-sm text-slate-800 dark:text-slate-200">{inf.description || 'Sem descrição'}</span>
                                        </div>
                                        <button onClick={() => removeInfluence(idx)} className="text-slate-400 hover:text-red-500 p-1">
                                            <X size={16} />
                                        </button>
                                        </li>
                                    ))}
                                    </ul>
                                ) : (
                                    <div className="text-center py-4 text-slate-400 text-sm italic">
                                        Nenhuma influência adicionada.
                                    </div>
                                )}
                            </div>

                            <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
                                <div className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-2">Adicionar Manualmente</div>
                                <div className="grid grid-cols-6 gap-2">
                                    <select 
                                        className="col-span-1 border dark:border-slate-600 rounded px-2 py-1 text-sm bg-white dark:bg-slate-800 dark:text-slate-200"
                                        value={newManualInfluence.category}
                                        onChange={e => setNewManualInfluence({...newManualInfluence, category: e.target.value as any})}
                                    >
                                        <option value="A">A</option>
                                        <option value="B">B</option>
                                        <option value="C">C</option>
                                    </select>
                                    <input 
                                        placeholder="Cód (AA)" 
                                        className="col-span-1 border dark:border-slate-600 rounded px-2 py-1 text-sm uppercase bg-white dark:bg-slate-800 dark:text-slate-200"
                                        value={newManualInfluence.code}
                                        onChange={e => setNewManualInfluence({...newManualInfluence, code: e.target.value.toUpperCase()})}
                                        maxLength={2}
                                    />
                                    <input 
                                        type="number" 
                                        placeholder="Cl" 
                                        className="col-span-1 border dark:border-slate-600 rounded px-2 py-1 text-sm bg-white dark:bg-slate-800 dark:text-slate-200"
                                        value={newManualInfluence.class}
                                        onChange={e => setNewManualInfluence({...newManualInfluence, class: Number(e.target.value)})}
                                        min={1}
                                    />
                                    <input 
                                        placeholder="Descrição" 
                                        className="col-span-2 border dark:border-slate-600 rounded px-2 py-1 text-sm bg-white dark:bg-slate-800 dark:text-slate-200"
                                        value={newManualInfluence.description}
                                        onChange={e => setNewManualInfluence({...newManualInfluence, description: e.target.value})}
                                    />
                                    <button 
                                        type="button"
                                        onClick={addManualInfluence}
                                        disabled={!newManualInfluence.code}
                                        className="col-span-1 bg-brand-600 text-white rounded hover:bg-brand-700 text-sm font-medium disabled:opacity-50"
                                    >
                                        Adicionar
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Actions Footer */}
            <div className="bg-slate-50 dark:bg-slate-900/50 px-6 py-4 flex justify-end space-x-3 border-t border-slate-200 dark:border-slate-700">
                <button
                    onClick={resetForm}
                    className="px-4 py-2 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-md font-medium"
                >
                    Cancelar
                </button>
                <button
                    onClick={handleSubmit}
                    className="px-8 py-2 bg-brand-600 text-white rounded-md hover:bg-brand-700 font-bold shadow-sm"
                >
                    {editingId ? 'Salvar Alterações' : 'Criar Zona'}
                </button>
            </div>
        </div>
      )}

      {/* --- LIST OF ZONES --- */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {state.zones.map(zone => (
          <div key={zone.id} className="bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 hover:border-brand-300 dark:hover:border-brand-700 transition-colors group flex flex-col">
            <div className="p-5 flex-1">
              <div className="flex justify-between items-start mb-2">
                <h3 className="font-bold text-lg text-slate-800 dark:text-slate-100">{zone.name}</h3>
                <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${
                  zone.origin === ZoneOrigin.PRESET ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300' : 'bg-brand-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300'
                }`}>
                  {zone.origin === ZoneOrigin.PRESET ? 'Modelo' : 'Personalizado'}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 italic">{zone.type}</p>
              
              <div className="space-y-2">
                {zone.influences.map((inf, i) => (
                  <div key={i} className="text-sm border-l-2 border-slate-200 dark:border-slate-600 pl-2 py-0.5">
                    <div className="flex items-center justify-between">
                        <span className="text-slate-700 dark:text-slate-300">{inf.description}</span>
                        {showTechnical && (
                            <span className="font-mono font-bold text-xs bg-slate-100 dark:bg-slate-700 px-1 rounded text-slate-600 dark:text-slate-400 ml-2 whitespace-nowrap">
                                {inf.code}{inf.class}
                            </span>
                        )}
                    </div>
                    {/* Technical Justification / Impact - Only visible when toggled */}
                    {showTechnical && (
                        <div className="text-[11px] text-brand-600 dark:text-brand-400 mt-1 font-medium bg-brand-50 dark:bg-brand-900/10 p-1.5 rounded">
                            <span className="font-bold mr-1">Impacto:</span>
                            {getImpactText(inf)}
                        </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
            
            <div className="bg-slate-50 dark:bg-slate-900/50 p-3 flex justify-end space-x-2 border-t border-slate-100 dark:border-slate-700 opacity-0 group-hover:opacity-100 transition-opacity">
                 <button 
                  onClick={() => startEdit(zone)}
                  className="p-1.5 text-slate-500 hover:text-brand-600 hover:bg-brand-100 dark:hover:bg-brand-900/30 rounded transition-colors"
                  title="Editar Zona"
                >
                  <Edit2 size={16} />
                </button>
                <button 
                  onClick={() => removeZone(zone.id)}
                  className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-100 dark:hover:bg-red-900/30 rounded transition-colors"
                  title="Excluir Zona"
                >
                  <Trash2 size={16} />
                </button>
            </div>
          </div>
        ))}
        
        {state.zones.length === 0 && !isAdding && (
          <div className="col-span-full text-center py-16 bg-slate-50 dark:bg-slate-800/30 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-lg">
            <BookOpen className="mx-auto h-12 w-12 text-slate-300 dark:text-slate-600 mb-4" />
            <p className="text-slate-500 dark:text-slate-400 text-lg">Nenhuma zona definida ainda.</p>
            <p className="text-slate-400 dark:text-slate-500 text-sm mb-6">Crie zonas (contextos) para agrupar locais e definir as regras normativas.</p>
            <button onClick={() => { setIsAdding(true); setCreationMode('WIZARD'); }} className="bg-brand-600 text-white px-6 py-3 rounded-md font-medium hover:bg-brand-700 shadow-lg hover:shadow-xl transition-all">
              Usar Assistente de Criação
            </button>
          </div>
        )}
      </div>
    </div>
  );
};