import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarDays,
  ChevronDown,
  Clock,
  Download,
  FileText,
  Menu,
  Printer,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  X,
} from 'lucide-react';
import { AuditPanelView } from './components/AuditPanelView';
import { HourlyCoverageView } from './components/HourlyCoverageView';
import { ParametersAndScenariosView } from './components/ParametersAndScenariosView';
import { ScheduleMatrixView } from './components/ScheduleMatrixView';
import { SummaryMetricsBar } from './components/SummaryMetricsBar';
import { TeamManagerView } from './components/TeamManagerView';
import { createDefaultConfig, createDefaultEmployees, getDefaultTurnosForLoad } from './data/defaultTeam';
import {
  auditSchedule,
  buildCsvExport,
  generateSchedule,
} from './engine/scheduleEngine';
import {
  CellStatus,
  Employee,
  SavedScenario,
  ScheduleConfig,
  ScheduleMatrix,
  ShiftType,
} from './types/schedule';

type NavTab = 'matrix' | 'coverage' | 'audit' | 'team' | 'settings';

const STORAGE_KEYS = {
  STATE: 'escala5x2_current_state_v1',
  SCENARIOS: 'escala5x2_saved_scenarios_v1',
};

interface PersistedState {
  config: ScheduleConfig;
  employees: Employee[];
  matrix: ScheduleMatrix;
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.STATE);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      if (parsed?.config && Array.isArray(parsed?.employees) && parsed?.matrix) {
        // Migra automaticamente horários padrão antigos (22:00 / 18:00) para 22:50 / 19:00
        if (
          parsed.config.turnosSegSab?.fechamento?.fim === '22:00' &&
          parsed.config.turnosDomingo?.fechamento?.fim === '18:00'
        ) {
          const updatedTurnos = getDefaultTurnosForLoad(parsed.config.cargaSemanalAlvo);
          parsed.config = {
            ...parsed.config,
            turnosSegSab: updatedTurnos.turnosSegSab,
            turnosDomingo: updatedTurnos.turnosDomingo,
          };
        }
        return parsed;
      }
    }
  } catch {
    // fallback seguro abaixo
  }

  const config = createDefaultConfig();
  const employees = createDefaultEmployees();
  const matrix = generateSchedule(employees, config);
  return { config, employees, matrix };
}

function loadSavedScenarios(): SavedScenario[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SCENARIOS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // fallback vazio
  }
  return [];
}

export default function App() {
  const initialRef = useRef<PersistedState | null>(null);
  if (!initialRef.current) {
    initialRef.current = loadInitialState();
  }

  const [config, setConfig] = useState<ScheduleConfig>(initialRef.current.config);
  const [employees, setEmployees] = useState<Employee[]>(initialRef.current.employees);
  const [matrix, setMatrix] = useState<ScheduleMatrix>(initialRef.current.matrix);
  const [scenarios, setScenarios] = useState<SavedScenario[]>(loadSavedScenarios);

  const [activeTab, setActiveTab] = useState<NavTab>('matrix');
  const [selectedCoverageDay, setSelectedCoverageDay] = useState<number>(1);
  const [highlightedTarget, setHighlightedTarget] = useState<{
    employeeId?: string;
    day?: number;
  } | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const exportMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const payload: PersistedState = { config, employees, matrix };
      localStorage.setItem(STORAGE_KEYS.STATE, JSON.stringify(payload));
    } catch {
      // ignora erro de cota do navegador
    }
  }, [config, employees, matrix]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SCENARIOS, JSON.stringify(scenarios));
    } catch {
      // ignora erro de cota do navegador
    }
  }, [scenarios]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        exportMenuRef.current &&
        !exportMenuRef.current.contains(e.target as Node)
      ) {
        setExportMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const audit = useMemo(
    () => auditSchedule(employees, matrix, config),
    [employees, matrix, config]
  );

  const activeEmployeeCount = useMemo(
    () => employees.filter((e) => e.ativo).length,
    [employees]
  );

  const handleRegenerate = () => {
    const nextMatrix = generateSchedule(employees, config);
    setMatrix(nextMatrix);
    setHighlightedTarget(null);
    setNotice('Escala de 30 dias gerada com equilíbrio de turnos e conformidade legal.');
  };

  const handleUpdateCell = (
    employeeId: string,
    dayIndex: number,
    nextStatus: CellStatus
  ) => {
    setMatrix((prev) => {
      const currentRow = prev[employeeId]
        ? [...prev[employeeId]]
        : Array.from({ length: 30 }, () => 'folga' as CellStatus);
      currentRow[dayIndex] = nextStatus;
      return {
        ...prev,
        [employeeId]: currentRow,
      };
    });
  };

  const handleUpdateEmployee = (id: string, patch: Partial<Employee>) => {
    setEmployees((prev) =>
      prev.map((emp) => (emp.id === id ? { ...emp, ...patch } : emp))
    );
  };

  const handleRebalanceEqual = () => {
    const shifts: ShiftType[] = ['abertura', 'intermediario', 'fechamento'];
    let activeIdx = 0;
    const updated = employees.map((emp) => {
      if (!emp.ativo) return emp;
      const turnoBase = shifts[Math.floor(activeIdx / 20) % 3];
      activeIdx++;
      return { ...emp, turnoBase };
    });
    setEmployees(updated);
    setMatrix(generateSchedule(updated, config));
    setNotice('Equipe redistribuída igualmente entre os 3 turnos e escala regerada.');
  };

  const handleResetDefaultTeam = () => {
    const freshTeam = createDefaultEmployees();
    setEmployees(freshTeam);
    setMatrix(generateSchedule(freshTeam, config));
    setNotice('Equipe padrão de 60 colaboradores restaurada.');
  };

  const handleResetDefaults = () => {
    const freshConfig = createDefaultConfig();
    setConfig(freshConfig);
    setMatrix(generateSchedule(employees, freshConfig));
    setNotice('Parâmetros legais padrão (42h/sem · EC 141/2026) restaurados.');
  };

  const handleExportCsv = () => {
    const csv = buildCsvExport(employees, matrix, config, audit);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `escala-5x2-${config.cargaSemanalAlvo}h-30dias.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setExportMenuOpen(false);
    setNotice('Arquivo CSV exportado com totalizadores diários e individuais.');
  };

  const handlePrint = () => {
    setExportMenuOpen(false);
    setActiveTab('matrix');
    window.setTimeout(() => window.print(), 120);
  };

  const handleDownloadPresentation = async () => {
    setExportMenuOpen(false);
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}apresentacao-escala-5x2-ia.pptx`);
      if (!response.ok) {
        throw new Error('Falha ao localizar o arquivo PowerPoint.');
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'apresentacao-escala-5x2-ia.pptx';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setNotice('Download da apresentação PowerPoint (.pptx) iniciado.');
    } catch {
      setNotice('Não foi possível baixar a apresentação (.pptx). Tente novamente.');
    }
  };

  const handleSaveScenario = (nome: string) => {
    const entry: SavedScenario = {
      id: `sc-${Date.now()}`,
      nome,
      savedAt: new Date().toISOString(),
      config,
      employees,
      matrix,
    };
    setScenarios((prev) => [entry, ...prev]);
    setNotice(`Cenário "${nome}" salvo no navegador.`);
  };

  const handleLoadScenario = (scenario: SavedScenario) => {
    setConfig(scenario.config);
    setEmployees(scenario.employees);
    setMatrix(scenario.matrix);
    setActiveTab('matrix');
    setNotice(`Cenário "${scenario.nome}" carregado.`);
  };

  const handleDeleteScenario = (id: string) => {
    setScenarios((prev) => prev.filter((s) => s.id !== id));
    setNotice('Cenário removido.');
  };

  const navItems: {
    id: NavTab;
    label: string;
    icon: typeof CalendarDays;
    badge?: string;
  }[] = [
    { id: 'matrix', label: 'Escala Mensal', icon: CalendarDays },
    { id: 'coverage', label: 'Cobertura Horária', icon: Clock },
    {
      id: 'audit',
      label: 'Auditoria Legal',
      icon: ShieldCheck,
      badge:
        audit.errorCount > 0
          ? `${audit.errorCount}`
          : audit.warningCount > 0
          ? `${audit.warningCount}`
          : undefined,
    },
    { id: 'team', label: `Equipe (${activeEmployeeCount})`, icon: Users },
    { id: 'settings', label: 'Regras e Cenários', icon: SlidersHorizontal },
  ];

  const activeTabTitle: Record<NavTab, string> = {
    matrix: 'Escala Mensal (30 Dias)',
    coverage: 'Cobertura por Faixa Horária',
    audit: 'Auditoria Trabalhista',
    team: 'Gestão da Equipe',
    settings: 'Parâmetros Legais e Cenários',
  };

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white border-r border-slate-200 no-print">
        <div className="h-16 px-5 flex items-center border-b border-slate-200">
          <span className="text-base font-semibold tracking-tight text-slate-900 whitespace-nowrap">
            Escala 5x2
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-blue-50 text-blue-800'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge && (
                  <span
                    className={`font-mono tabular-nums text-[11px] font-semibold ${
                      audit.errorCount > 0 ? 'text-red-700' : 'text-amber-700'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 text-xs text-slate-500 space-y-1.5">
          <div className="font-medium text-slate-700 truncate">{config.empresaNome}</div>
          <div className="font-mono tabular-nums">
            {config.cargaSemanalAlvo}h/sem · Divisor {config.divisorHora}
          </div>
          <div>EC nº 141/2026 · CLT</div>
          <button
            type="button"
            onClick={handleDownloadPresentation}
            className="mt-2 pt-2 border-t border-slate-100 w-full flex items-center gap-1.5 text-left text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 shrink-0" />
            <span>Apresentação (.pptx)</span>
          </button>
        </div>
      </aside>

      {/* Drawer Mobile */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-slate-900/40 no-print"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="w-64 h-full bg-white border-r border-slate-200 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
              <span className="text-base font-semibold text-slate-900">Escala 5x2</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Fechar menu"
                className="p-1.5 text-slate-500 hover:text-slate-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-md text-xs font-medium cursor-pointer ${
                      active
                        ? 'bg-blue-50 text-blue-800'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {item.badge && (
                      <span className="font-mono tabular-nums text-[11px] font-semibold">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Área Principal */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contrato: Breadcrumb/Título à esquerda + até 2 ações à direita */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir navegação"
              className="lg:hidden p-2 text-slate-600 hover:text-slate-900 rounded-md hover:bg-slate-100 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0 flex items-center gap-2 text-sm truncate">
              <span className="hidden sm:inline text-slate-400 truncate">
                {config.empresaNome}
              </span>
              <span className="hidden sm:inline text-slate-300">/</span>
              <h1 className="font-semibold text-slate-900 truncate">
                {activeTabTitle[activeTab]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="relative" ref={exportMenuRef}>
              <button
                type="button"
                onClick={() => setExportMenuOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Exportar</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {exportMenuOpen && (
                <div className="absolute right-0 mt-1.5 w-48 bg-white border border-slate-200 rounded-md shadow-md py-1 z-40">
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="w-full px-3.5 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-slate-500" />
                    <span>Baixar Planilha CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={handlePrint}
                    className="w-full px-3.5 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5 text-slate-500" />
                    <span>Imprimir / Salvar PDF</span>
                  </button>
                  <div className="my-1 border-t border-slate-100" />
                  <button
                    type="button"
                    onClick={handleDownloadPresentation}
                    className="w-full px-3.5 py-2 text-left text-xs text-blue-700 hover:bg-blue-50 flex items-center gap-2 cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5 text-blue-600" />
                    <span>Apresentação (.pptx)</span>
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleRegenerate}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Gerar Escala</span>
            </button>
          </div>
        </header>

        {/* Conteúdo Principal */}
        <main className="flex-1 p-4 sm:p-6 space-y-5 max-w-[1600px] w-full mx-auto print-full">
          {notice && (
            <div className="bg-slate-900 text-white text-xs px-4 py-2.5 rounded-md flex items-center justify-between gap-4 no-print">
              <span>{notice}</span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                aria-label="Fechar aviso"
                className="text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="no-print">
            <SummaryMetricsBar
              activeEmployeeCount={activeEmployeeCount}
              config={config}
              audit={audit}
              onNavigateToAudit={() => setActiveTab('audit')}
            />
          </div>

          {activeTab === 'matrix' && (
            <ScheduleMatrixView
              employees={employees}
              matrix={matrix}
              config={config}
              audit={audit}
              highlightedTarget={highlightedTarget}
              onClearHighlight={() => setHighlightedTarget(null)}
              onUpdateCell={handleUpdateCell}
              onSelectDayForCoverage={(day) => {
                setSelectedCoverageDay(day);
                setActiveTab('coverage');
              }}
            />
          )}

          {activeTab === 'coverage' && (
            <HourlyCoverageView
              selectedDay={selectedCoverageDay}
              onSelectDay={setSelectedCoverageDay}
              employees={employees}
              matrix={matrix}
              config={config}
              audit={audit}
            />
          )}

          {activeTab === 'audit' && (
            <AuditPanelView
              audit={audit}
              config={config}
              onInspectIssue={(employeeId, day) => {
                setHighlightedTarget({ employeeId, day });
                setActiveTab('matrix');
              }}
            />
          )}

          {activeTab === 'team' && (
            <TeamManagerView
              employees={employees}
              audit={audit}
              onUpdateEmployee={handleUpdateEmployee}
              onRebalanceEqual={handleRebalanceEqual}
              onResetDefaultTeam={handleResetDefaultTeam}
            />
          )}

          {activeTab === 'settings' && (
            <ParametersAndScenariosView
              config={config}
              scenarios={scenarios}
              onUpdateConfig={setConfig}
              onSaveScenario={handleSaveScenario}
              onLoadScenario={handleLoadScenario}
              onDeleteScenario={handleDeleteScenario}
              onResetDefaults={handleResetDefaults}
            />
          )}
        </main>
      </div>
    </div>
  );
}
