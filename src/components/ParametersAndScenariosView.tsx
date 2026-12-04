import { useState } from 'react';
import { BookmarkPlus, FolderOpen, RotateCcw, Trash2 } from 'lucide-react';
import { getDefaultTurnosForLoad } from '../data/defaultTeam';
import {
  DAYS_IN_MONTH,
  SHIFT_LABELS,
  WEEKDAY_FULL,
  WEEKDAY_SHORT,
  getWeekdayForDay,
} from '../engine/scheduleEngine';
import {
  RestAllocationMode,
  SavedScenario,
  ScheduleConfig,
  ShiftType,
  WeeklyLoadTarget,
} from '../types/schedule';

interface ParametersAndScenariosViewProps {
  config: ScheduleConfig;
  scenarios: SavedScenario[];
  onUpdateConfig: (next: ScheduleConfig) => void;
  onSaveScenario: (name: string) => void;
  onLoadScenario: (scenario: SavedScenario) => void;
  onDeleteScenario: (id: string) => void;
  onResetDefaults: () => void;
}

export function ParametersAndScenariosView({
  config,
  scenarios,
  onUpdateConfig,
  onSaveScenario,
  onLoadScenario,
  onDeleteScenario,
  onResetDefaults,
}: ParametersAndScenariosViewProps) {
  const [scenarioName, setScenarioName] = useState('');

  const handleLoadChange = (nextLoad: WeeklyLoadTarget) => {
    const defaults = getDefaultTurnosForLoad(nextLoad);
    onUpdateConfig({
      ...config,
      cargaSemanalAlvo: nextLoad,
      divisorHora: defaults.divisorHora,
      turnosSegSab: defaults.turnosSegSab,
      turnosDomingo: defaults.turnosDomingo,
      tituloMes: `Ciclo 30 Dias · Vigência ${nextLoad}h`,
    });
  };

  const toggleHoliday = (day: number) => {
    const exists = config.feriados.includes(day);
    const next = exists
      ? config.feriados.filter((d) => d !== day)
      : [...config.feriados, day].sort((a, b) => a - b);
    onUpdateConfig({ ...config, feriados: next });
  };

  const updateShiftWindow = (
    group: 'turnosSegSab' | 'turnosDomingo',
    shift: ShiftType,
    field: 'inicio' | 'fim' | 'intervaloMin' | 'almocoInicio',
    value: string | number
  ) => {
    onUpdateConfig({
      ...config,
      [group]: {
        ...config[group],
        [shift]: {
          ...config[group][shift],
          [field]: value,
        },
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Parâmetros Legais e Operacionais */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Parâmetros Legais e Regras Operacionais
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Ajuste o regime da EC nº 141/2026, limites da CLT, feriados do mês e janelas dos 3 turnos.
            </p>
          </div>
          <button
            type="button"
            onClick={onResetDefaults}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restaurar padrão (42h / 20 folgas)
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-700">Nome da Unidade / Operação</span>
            <input
              type="text"
              value={config.empresaNome}
              onChange={(e) => onUpdateConfig({ ...config, empresaNome: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-700">Identificação do Ciclo (30 dias)</span>
            <input
              type="text"
              value={config.tituloMes}
              onChange={(e) => onUpdateConfig({ ...config, tituloMes: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-700">Dia da Semana do Dia 01</span>
            <select
              value={config.diaSemanaInicial}
              onChange={(e) =>
                onUpdateConfig({ ...config, diaSemanaInicial: Number(e.target.value) })
              }
              className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {WEEKDAY_FULL.map((label, idx) => (
                <option key={label} value={idx}>
                  {label}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-700">
              Carga Semanal Alvo (EC 141/2026)
            </span>
            <select
              value={config.cargaSemanalAlvo}
              onChange={(e) =>
                handleLoadChange(Number(e.target.value) as WeeklyLoadTarget)
              }
              className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value={42}>42h semanais · Divisor 210 (Vigente dez/2026)</option>
              <option value={40}>40h semanais · Divisor 200 (Meta dez/2027)</option>
              <option value={44}>44h semanais · Divisor 220 (Regra anterior)</option>
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-700">Modelo de Alocação de Folgas</span>
            <select
              value={config.modoFolga}
              onChange={(e) =>
                onUpdateConfig({
                  ...config,
                  modoFolga: e.target.value as RestAllocationMode,
                })
              }
              className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="flexivel">
                Folgas flexíveis (média 2/semana · máx. 4 dias seguidos)
              </option>
              <option value="consecutivo">
                2 folgas consecutivas rotativas (máx. 6 dias seguidos)
              </option>
            </select>
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700">Máx. Folgas/Dia</span>
              <input
                type="number"
                min={1}
                max={59}
                value={config.maxFolgasDia}
                onChange={(e) =>
                  onUpdateConfig({
                    ...config,
                    maxFolgasDia: Math.max(1, Number(e.target.value)),
                  })
                }
                className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-700">Mín. por Turno</span>
              <input
                type="number"
                min={1}
                max={20}
                value={config.minimoPorTurno}
                onChange={(e) =>
                  onUpdateConfig({
                    ...config,
                    minimoPorTurno: Math.max(1, Number(e.target.value)),
                  })
                }
                className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </label>
          </div>
        </div>

        {/* Horários dos 3 Turnos */}
        <div className="pt-4 border-t border-slate-200 grid grid-cols-1 lg:grid-cols-2 gap-6">
          {(
            [
              {
                key: 'turnosSegSab',
                title: 'Horários Segunda a Sábado (Operação 08:00 – 22:50)',
              },
              {
                key: 'turnosDomingo',
                title: 'Horários Domingo (Operação 08:00 – 19:00)',
              },
            ] as const
          ).map((block) => (
            <div key={block.key} className="space-y-2.5">
              <h3 className="text-xs font-semibold text-slate-800">{block.title}</h3>
              <div className="border border-slate-200 rounded-md overflow-hidden">
                <table className="w-full text-xs text-left border-collapse">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="px-3 py-2">Turno</th>
                      <th className="px-2 py-2">Entrada</th>
                      <th className="px-2 py-2">Saída</th>
                      <th className="px-2 py-2">Intervalo (min)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {(['abertura', 'intermediario', 'fechamento'] as ShiftType[]).map((sh) => {
                      const win = config[block.key][sh];
                      return (
                        <tr key={sh}>
                          <td className="px-3 py-2 font-medium text-slate-800">
                            {SHIFT_LABELS[sh]}
                          </td>
                          <td className="px-2 py-1.5">
                            <input
                              type="time"
                              value={win.inicio}
                              onChange={(e) =>
                                updateShiftWindow(block.key, sh, 'inicio', e.target.value)
                              }
                              className="px-2 py-1 text-xs font-mono bg-white border border-slate-200 rounded text-slate-900"
                            />
                          </td>
                          <td className="px-2 py-1.5">
                            <input
                              type="time"
                              value={win.fim}
                              onChange={(e) =>
                                updateShiftWindow(block.key, sh, 'fim', e.target.value)
                              }
                              className="px-2 py-1 text-xs font-mono bg-white border border-slate-200 rounded text-slate-900"
                            />
                          </td>
                          <td className="px-2 py-1.5">
                            <input
                              type="number"
                              min={30}
                              max={120}
                              step={15}
                              value={win.intervaloMin}
                              onChange={(e) =>
                                updateShiftWindow(
                                  block.key,
                                  sh,
                                  'intervaloMin',
                                  Number(e.target.value)
                                )
                              }
                              className="w-20 px-2 py-1 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded text-slate-900"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>

        {/* Seleção de Feriados no Ciclo de 30 Dias */}
        <div className="pt-4 border-t border-slate-200 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-semibold text-slate-800">
                Feriados no Mês (Lei nº 605/1949)
              </h3>
              <p className="text-[11px] text-slate-500">
                Marque os dias de feriado nacional/local para monitoramento de folga compensatória ou pagamento em dobro.
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-600">
              {config.feriados.length} feriado(s) marcado(s)
            </span>
          </div>

          <div className="grid grid-cols-6 sm:grid-cols-10 lg:grid-cols-15 gap-1.5">
            {Array.from({ length: DAYS_IN_MONTH }, (_, i) => i + 1).map((d) => {
              const isHol = config.feriados.includes(d);
              const wd = WEEKDAY_SHORT[getWeekdayForDay(d, config.diaSemanaInicial)];
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => toggleHoliday(d)}
                  className={`py-1.5 px-2 rounded border text-center transition-colors cursor-pointer ${
                    isHol
                      ? 'bg-amber-100 border-amber-400 text-amber-900 font-semibold'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="text-xs font-mono tabular-nums">{String(d).padStart(2, '0')}</div>
                  <div className="text-[10px] text-slate-500">{wd}</div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Cenários Salvos no Navegador */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Cenários Salvos no Navegador
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Salve versões mensais ou simulações de escala localmente para comparar ou restaurar rapidamente.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!scenarioName.trim()) return;
            onSaveScenario(scenarioName.trim());
            setScenarioName('');
          }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <input
            type="text"
            value={scenarioName}
            onChange={(e) => setScenarioName(e.target.value)}
            placeholder="Nome do cenário (ex.: Dezembro 2026 - Revisado)"
            className="flex-1 px-3 py-2 text-xs bg-white border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <button
            type="submit"
            disabled={!scenarioName.trim()}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            Salvar cenário atual
          </button>
        </form>

        {scenarios.length === 0 ? (
          <div className="p-6 text-center border border-dashed border-slate-200 rounded-md text-xs text-slate-500">
            Nenhum cenário salvo ainda. O estado atual continua salvo automaticamente no navegador.
          </div>
        ) : (
          <div className="divide-y divide-slate-200 border border-slate-200 rounded-md">
            {scenarios.map((sc) => (
              <div
                key={sc.id}
                className="px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
              >
                <div>
                  <div className="text-xs font-semibold text-slate-900">{sc.nome}</div>
                  <div className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
                    Salvo em {new Date(sc.savedAt).toLocaleString('pt-BR')} ·{' '}
                    {sc.config.cargaSemanalAlvo}h/sem · {sc.employees.filter((e) => e.ativo).length}{' '}
                    colaboradores
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onLoadScenario(sc)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-blue-700 border border-blue-200 rounded-md hover:bg-blue-50 cursor-pointer"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    Carregar
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteScenario(sc.id)}
                    aria-label={`Excluir cenário ${sc.nome}`}
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded-md hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
