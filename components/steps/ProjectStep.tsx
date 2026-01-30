import React from 'react';
import { useProject } from '../../context/ProjectContext';
import { ProjectType, ElectricalSystem, EarthingScheme } from '../../types';
import { VOLTAGE_OPTIONS } from '../../constants';

export const ProjectStep: React.FC = () => {
  const { state, updateSettings } = useProject();
  const { settings } = state;

  const handleChange = (field: string, value: any) => {
    updateSettings({ [field]: value });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Definição do Projeto</h2>
        <p className="text-slate-500 dark:text-slate-400 mt-2">
          Defina o contexto global da instalação. Essas decisões afetam todas as etapas seguintes, 
          incluindo esquemas de proteção e fatores de correção.
        </p>
      </div>

      <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 transition-colors">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          <div className="col-span-2">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Nome do Projeto</label>
            <input
              type="text"
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400"
              value={settings.name}
              onChange={(e) => handleChange('name', e.target.value)}
              placeholder="Ex: Residência Família Silva"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Tipo de Instalação</label>
            <select
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              value={settings.type}
              onChange={(e) => handleChange('type', e.target.value)}
            >
              {Object.values(ProjectType).map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Sistema Elétrico</label>
            <select
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              value={settings.system}
              onChange={(e) => handleChange('system', e.target.value)}
            >
              {Object.values(ElectricalSystem).map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Tensão Nominal</label>
            <select
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              value={settings.voltage}
              onChange={(e) => handleChange('voltage', e.target.value)}
            >
              {VOLTAGE_OPTIONS.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Esquema de Aterramento</label>
            <select
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              value={settings.earthing}
              onChange={(e) => handleChange('earthing', e.target.value)}
            >
              {Object.values(EarthingScheme).map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Conforme NBR 5410 item 4.2.2.2</p>
          </div>

          <div className="col-span-2">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Descrição do Aterramento (Opcional)</label>
            <textarea
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              rows={3}
              value={settings.description || ''}
              onChange={(e) => handleChange('description', e.target.value)}
              placeholder="Descreva detalhes do eletrodo de aterramento..."
            />
          </div>

        </div>
      </div>

      <div className="bg-blue-50 dark:bg-blue-900/20 border-l-4 border-blue-500 p-4 rounded-r-md">
        <div className="flex">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3">
            <p className="text-sm text-blue-700 dark:text-blue-200">
              O PROJEL utiliza essas definições para validar a compatibilidade dos circuitos e calcular correntes de curto-circuito (futuro). 
              A alteração desses dados pode invalidar cálculos já realizados.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};