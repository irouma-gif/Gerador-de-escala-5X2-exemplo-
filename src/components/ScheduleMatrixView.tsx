import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  MousePointerClick,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import {
  DAYS_IN_MONTH,
  SHIFT_CODES,
  SHIFT_LABELS,
  formatDecimalHours,
  getCellStatusLabel,
  getShiftWindow,
  getWeekdayForDay,
  isRestStatus,
} from '../engine/scheduleEngine';
import {
  AuditReport,
  CellStatus,
  Employee,
  ScheduleConfig,
  ScheduleMatrix,
  ShiftType,
} from '../types/schedule';

interface ScheduleMatrixViewProps {
  employees: Employee[];
  matrix: ScheduleMatrix;
  config: ScheduleConfig;
  audit: AuditReport;
  highlightedTarget: { employeeId?: string; day?: number } | null;
  onClearHighlight: () => void;
  onUpdateCell: (employeeId: string, dayIndex: number, nextStatus: CellStatus) => void;
  onSelectDayForCoverage: (day: number) => void;
}

type ShiftFilter = 'all' | ShiftType | 'issues';

const CELL_STYLES: Record<CellStatus, string> = {
  abertura: 'bg-sky-50 text-sky-900 border-sky-200 hover:bg-sky-100',
  intermediario: 'bg-indigo-50 text-indigo-900 border-indigo-200 hover:bg-indigo-100',
  fechamento: 'bg-slate-100 text-slate-900 border-slate-300 hover:bg-slate-200',
  folga: 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100',
  folga_feriado: 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100',
};

export function ScheduleMatrixView({
  employees,
  matrix,
  config,
  audit,
  highlightedTarget,
  onClearHighlight,
  onUpdateCell,
  onSelectDayForCoverage,
}: ScheduleMatrixViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [shiftFilter, setShiftFilter] = useState<ShiftFilter>('all');
  const [quickToggleMode, setQuickToggleMode] = useState(false);
  const [editingCell, setEditingCell] = useState<{
    employee: Employee;
    day: number;
  } | null>(null);

  const activeEmployees = useMemo(
    () => employees.filter((e) => e.ativo),
    [employees]
  );

  const filteredEmployees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeEmployees.filter((emp) => {
      if (shiftFilter === 'issues') {
        const st = audit.employeeStats[emp.id];
        if (!st?.hasErrors && !st?.hasWarnings) return false;
      } else if (shiftFilter !== 'all' && emp.turnoBase !== shiftFilter) {
        return false;
      }

      if (!q) return true;
      return (
        emp.nome.toLowerCase().includes(q) ||
        emp.matricula.toLowerCase().includes(q) ||
        emp.cargo.toLowerCase().includes(q)
      );
    });
  }, [activeEmployees, shiftFilter, searchQuery, audit.employeeStats]);

  const handleCellClick = (emp: Employee, day: number) => {
    if (highlightedTarget) onClearHighlight();

    if (quickToggleMode) {
      const current = matrix[emp.id]?.[day - 1] ?? 'folga';
      const next: CellStatus = isRestStatus(current) ? emp.turnoBase : 'folga';
      onUpdateCell(emp.id, day - 1, next);
      return;
    }

    setEditingCell({ employee: emp, day });
  };

  const editingCurrentStatus: CellStatus | null = editingCell
    ? matrix[editingCell.employee.id]?.[editingCell.day - 1] ?? 'folga'
    : null;

  const editingEmployeeIssues = editingCell
    ? audit.issues.filter(
        (iss) =>
          iss.employeeId === editingCell.employee.id &&
          (iss.day === undefined || iss.day === editingCell.day)
      )
    : [];

  return (
    <div className="space-y-4">
      {/* Barra de Ferramentas e Legenda */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3 no-print">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar colaborador ou matrícula..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
            </div>

            <div
              role="group"
              aria-label="Filtrar por turno ou status"
              className="inline-flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200"
            >
              {(
                [
                  { id: 'all', label: `Todos (${activeEmployees.length})` },
                  { id: 'abertura', label: 'Abertura' },
                  { id: 'intermediario', label: 'Intermediário' },
                  { id: 'fechamento', label: 'Fechamento' },
                  { id: 'issues', label: 'Com Alertas' },
                ] as { id: ShiftFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setShiftFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    shiftFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setQuickToggleMode((v) => !v);
                setEditingCell(null);
              }}
              className={`inline-flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                quickToggleMode
                  ? 'bg-blue-700 text-white border-blue-700'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <MousePointerClick className="w-3.5 h-3.5" />
              {quickToggleMode ? 'Alternância Rápida: Ativa' : 'Alternância Rápida: Desligada'}
            </button>
          </div>
        </div>

        {/* Legenda limpa sem pílulas */}
        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-flex items-center justify-center w-6 h-5 rounded border border-sky-200 bg-sky-50 text-sky-900 font-mono text-[11px] font-semibold">
                AB
              </span>
              <span>
                Abertura ({config.turnosSegSab.abertura.inicio}–{config.turnosSegSab.abertura.fim})
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-flex items-center justify-center w-6 h-5 rounded border border-indigo-200 bg-indigo-50 text-indigo-900 font-mono text-[11px] font-semibold">
                IN
              </span>
              <span>
                Intermediário ({config.turnosSegSab.intermediario.inicio}–
                {config.turnosSegSab.intermediario.fim})
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-flex items-center justify-center w-6 h-5 rounded border border-slate-300 bg-slate-100 text-slate-900 font-mono text-[11px] font-semibold">
                FE
              </span>
              <span>
                Fechamento ({config.turnosSegSab.fechamento.inicio}–
                {config.turnosSegSab.fechamento.fim})
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-flex items-center justify-center w-6 h-5 rounded border border-emerald-200 bg-emerald-50 text-emerald-800 font-mono text-[11px] font-semibold">
                FG
              </span>
              <span>Folga (DSR 24h)</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-flex items-center justify-center w-6 h-5 rounded border border-amber-300 bg-amber-50 text-amber-900 font-mono text-[11px] font-semibold">
                FF
              </span>
              <span>Folga Comp. Feriado</span>
            </span>
          </div>
          <span className="text-slate-500">
            Domingo: 08:00–19:00 · Clique em qualquer célula para editar ou no dia para ver cobertura
          </span>
        </div>
      </div>

      {/* Cabeçalho exclusivo para impressão */}
      <div className="hidden print-only mb-3">
        <h2 className="text-base font-semibold text-slate-900">
          {config.empresaNome} — {config.tituloMes}
        </h2>
        <p className="text-xs text-slate-600">
          Escala 5x2 (30 dias) · Carga semanal: {config.cargaSemanalAlvo}h (Divisor{' '}
          {config.divisorHora}) · Máx. {config.maxFolgasDia} folgas/dia · AB: Abertura | IN:
          Intermediário | FE: Fechamento | FG: Folga DSR | FF: Folga Comp. Feriado
        </p>
      </div>

      {/* Tabela da Matriz 60 x 30 */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden print-full">
        {filteredEmployees.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-medium text-slate-900">
              Nenhum colaborador encontrado para os filtros aplicados.
            </p>
            <p className="text-xs text-slate-500">
              Limpe a busca ou selecione o filtro Todos para visualizar a equipe completa.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setShiftFilter('all');
              }}
              className="mt-2 px-3 py-1.5 text-xs font-medium text-blue-700 border border-blue-200 rounded-md hover:bg-blue-50 cursor-pointer"
            >
              Limpar filtros
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[620px] print:max-h-none">
            <table className="w-full border-collapse text-xs">
              <thead className="sticky top-0 z-20 bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="sticky left-0 z-30 bg-slate-50 border-r border-slate-200 px-3 py-2 text-left font-semibold text-slate-700 min-w-[220px]">
                    Colaborador · Turno Base
                  </th>
                  {audit.dailyStats.map((dayStat) => {
                    const isHighlightedDay = highlightedTarget?.day === dayStat.day;
                    return (
                      <th
                        key={dayStat.day}
                        className={`px-1 py-1.5 text-center border-r border-slate-200 min-w-[38px] ${
                          dayStat.isHoliday
                            ? 'bg-amber-50'
                            : dayStat.isSunday
                            ? 'bg-slate-100'
                            : 'bg-slate-50'
                        } ${isHighlightedDay ? 'ring-2 ring-inset ring-blue-600' : ''}`}
                      >
                        <button
                          type="button"
                          onClick={() => onSelectDayForCoverage(dayStat.day)}
                          title={`Ver cobertura horária do Dia ${dayStat.day} (${dayStat.weekdayLabel})`}
                          className="w-full flex flex-col items-center cursor-pointer hover:text-blue-700"
                        >
                          <span className="font-mono tabular-nums font-semibold text-slate-900">
                            {String(dayStat.day).padStart(2, '0')}
                          </span>
                          <span
                            className={`text-[10px] font-medium ${
                              dayStat.isHoliday
                                ? 'text-amber-700'
                                : dayStat.isSunday
                                ? 'text-blue-700'
                                : 'text-slate-500'
                            }`}
                          >
                            {dayStat.isHoliday ? 'Fer' : dayStat.weekdayLabel}
                          </span>
                        </button>
                      </th>
                    );
                  })}
                  <th className="px-2 py-2 text-right font-semibold text-slate-700 border-r border-slate-200 min-w-[54px]">
                    Trab
                  </th>
                  <th className="px-2 py-2 text-right font-semibold text-slate-700 border-r border-slate-200 min-w-[54px]">
                    Folga
                  </th>
                  <th className="px-2 py-2 text-right font-semibold text-slate-700 border-r border-slate-200 min-w-[52px]">
                    Dom.F
                  </th>
                  <th className="px-2 py-2 text-right font-semibold text-slate-700 min-w-[64px]">
                    Horas
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-200">
                {filteredEmployees.map((emp) => {
                  const row = matrix[emp.id] ?? [];
                  const stat = audit.employeeStats[emp.id];
                  const isHighlightedEmp = highlightedTarget?.employeeId === emp.id;

                  return (
                    <tr
                      key={emp.id}
                      className={`h-[38px] transition-colors ${
                        isHighlightedEmp ? 'bg-blue-50/60' : 'hover:bg-slate-50/70'
                      }`}
                    >
                      <td className="sticky left-0 z-10 bg-white border-r border-slate-200 px-3 py-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-medium text-slate-900 truncate max-w-[165px]">
                              {emp.nome}
                            </div>
                            <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                              {emp.matricula} · {SHIFT_LABELS[emp.turnoBase]}
                            </div>
                          </div>
                          {stat?.hasErrors ? (
                            <span
                              title="Possui infração trabalhista ou operacional"
                              className="text-red-600 shrink-0"
                            >
                              <ShieldAlert className="w-3.5 h-3.5" />
                            </span>
                          ) : stat?.hasWarnings ? (
                            <span
                              title="Possui alerta de atenção"
                              className="text-amber-600 shrink-0"
                            >
                              <AlertTriangle className="w-3.5 h-3.5" />
                            </span>
                          ) : (
                            <span
                              title="Conforme"
                              className="text-emerald-600 shrink-0"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            </span>
                          )}
                        </div>
                      </td>

                      {Array.from({ length: DAYS_IN_MONTH }, (_, idx) => {
                        const day = idx + 1;
                        const cell = row[idx] ?? 'folga';
                        const weekday = getWeekdayForDay(day, config.diaSemanaInicial);
                        const isSunday = weekday === 0;
                        const isTarget =
                          highlightedTarget?.employeeId === emp.id &&
                          highlightedTarget?.day === day;
                        const isSelected =
                          editingCell?.employee.id === emp.id && editingCell?.day === day;

                        return (
                          <td
                            key={day}
                            className={`p-0.5 border-r border-slate-200 text-center ${
                              isSunday ? 'bg-slate-50/80' : ''
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => handleCellClick(emp, day)}
                              title={`${emp.nome} · Dia ${day} (${getCellStatusLabel(cell)})`}
                              className={`w-full h-7 rounded border font-mono text-[11px] font-semibold tabular-nums transition-colors cursor-pointer ${
                                CELL_STYLES[cell]
                              } ${
                                isTarget || isSelected
                                  ? 'ring-2 ring-blue-600 ring-offset-1'
                                  : ''
                              }`}
                            >
                              {SHIFT_CODES[cell]}
                            </button>
                          </td>
                        );
                      })}

                      <td className="px-2 py-1 text-right font-mono tabular-nums text-slate-700 border-r border-slate-200">
                        {stat?.totalWorkDays ?? 0}
                      </td>
                      <td
                        title={
                          stat?.holidaysCompensated
                            ? `${stat.totalFolgas - stat.holidaysCompensated} DSR + ${stat.holidaysCompensated} Comp. Feriado`
                            : undefined
                        }
                        className={`px-2 py-1 text-right font-mono tabular-nums border-r border-slate-200 ${
                          (stat?.totalFolgas ?? 0) < config.minFolgasMes
                            ? 'text-red-700 font-semibold'
                            : 'text-slate-700'
                        }`}
                      >
                        {stat?.totalFolgas ?? 0}
                        {(stat?.holidaysCompensated ?? 0) > 0 && (
                          <span className="ml-0.5 text-[10px] text-amber-700">
                            ({stat?.holidaysCompensated}F)
                          </span>
                        )}
                      </td>
                      <td
                        className={`px-2 py-1 text-right font-mono tabular-nums border-r border-slate-200 ${
                          (stat?.sundaysOff ?? 0) === 0
                            ? 'text-amber-700 font-semibold'
                            : 'text-slate-700'
                        }`}
                      >
                        {stat?.sundaysOff ?? 0}
                      </td>
                      <td className="px-2 py-1 text-right font-mono tabular-nums text-slate-900 font-medium">
                        {formatDecimalHours(stat?.totalHours ?? 0)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>

              {/* Rodapé com contadores diários */}
              <tfoot className="sticky bottom-0 z-20 bg-slate-50 border-t-2 border-slate-300">
                <tr>
                  <td className="sticky left-0 z-30 bg-slate-50 border-r border-slate-200 px-3 py-1.5 font-semibold text-slate-800">
                    Folgas no dia (Máx. {config.maxFolgasDia})
                  </td>
                  {audit.dailyStats.map((ds) => (
                    <td
                      key={`off-${ds.day}`}
                      className={`px-1 py-1.5 text-center font-mono tabular-nums font-semibold border-r border-slate-200 ${
                        ds.exceedsMaxOff
                          ? 'bg-red-100 text-red-800'
                          : 'text-emerald-800 bg-emerald-50/60'
                      }`}
                    >
                      {ds.totalOff}
                    </td>
                  ))}
                  <td colSpan={4} className="px-2 py-1.5 text-right text-slate-500 font-mono tabular-nums">
                    Pico: {audit.maxFolgasObserved}/{config.maxFolgasDia}
                  </td>
                </tr>
                <tr className="border-t border-slate-200">
                  <td className="sticky left-0 z-30 bg-slate-50 border-r border-slate-200 px-3 py-1.5 font-medium text-slate-700">
                    Ativos no dia (AB / IN / FE)
                  </td>
                  {audit.dailyStats.map((ds) => (
                    <td
                      key={`act-${ds.day}`}
                      title={`Dia ${ds.day}: ${ds.byShift.abertura} Abertura · ${ds.byShift.intermediario} Intermediário · ${ds.byShift.fechamento} Fechamento`}
                      className={`px-1 py-1.5 text-center font-mono tabular-nums border-r border-slate-200 ${
                        ds.belowMinShift ? 'bg-amber-50 text-amber-800 font-semibold' : 'text-slate-700'
                      }`}
                    >
                      {ds.totalActive}
                    </td>
                  ))}
                  <td colSpan={4} className="px-2 py-1.5 text-right text-slate-500 font-mono tabular-nums">
                    Mín: {audit.minActiveObserved} ativos
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      {/* Painel Lateral / Modal de Edição de Célula */}
      {editingCell && editingCurrentStatus && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-4 no-print"
          onClick={() => setEditingCell(null)}
        >
          <div
            className="bg-white border border-slate-200 rounded-lg w-full max-w-md p-5 space-y-4 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  {editingCell.employee.nome}
                </h3>
                <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                  {editingCell.employee.matricula} · Dia {String(editingCell.day).padStart(2, '0')} · Turno base:{' '}
                  {SHIFT_LABELS[editingCell.employee.turnoBase]}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingCell(null)}
                aria-label="Fechar edição"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-700">
                  Selecionar alocação para o Dia {editingCell.day}
                </span>
                {(audit.employeeStats[editingCell.employee.id]?.holidaysWorked > 0 ||
                  audit.employeeStats[editingCell.employee.id]?.holidaysCompensated > 0) && (
                  <span className="text-[11px] font-mono tabular-nums text-amber-800">
                    Feriados trab.:{' '}
                    {audit.employeeStats[editingCell.employee.id]?.holidaysWorked ?? 0} · Comp. (FF):{' '}
                    {audit.employeeStats[editingCell.employee.id]?.holidaysCompensated ?? 0}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    'abertura',
                    'intermediario',
                    'fechamento',
                    'folga',
                    'folga_feriado',
                  ] as CellStatus[]
                ).map((option) => {
                  const isCurrent = editingCurrentStatus === option;
                  const win = isRestStatus(option)
                    ? null
                    : getShiftWindow(option as ShiftType, editingCell.day, config);
                  const subtitle =
                    option === 'folga'
                      ? 'Descanso semanal 24h'
                      : option === 'folga_feriado'
                      ? 'Compensação Lei nº 605/49'
                      : win
                      ? `${win.inicio} – ${win.fim}`
                      : '';

                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => {
                        onUpdateCell(editingCell.employee.id, editingCell.day - 1, option);
                        setEditingCell(null);
                      }}
                      className={`p-3 rounded-md border text-left transition-colors cursor-pointer ${
                        option === 'folga_feriado' ? 'col-span-2' : ''
                      } ${
                        isCurrent
                          ? option === 'folga_feriado'
                            ? 'border-amber-600 bg-amber-50 text-amber-950'
                            : 'border-blue-600 bg-blue-50 text-blue-900'
                          : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold">
                          {getCellStatusLabel(option)}
                        </span>
                        <span className="font-mono text-[11px] font-semibold">
                          {SHIFT_CODES[option]}
                        </span>
                      </div>
                      <div className="mt-1 text-[11px] text-slate-500 font-mono tabular-nums">
                        {subtitle}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {editingEmployeeIssues.length > 0 && (
              <div className="border-t border-slate-200 pt-3 space-y-2">
                <div className="text-xs font-semibold text-slate-700">
                  Observações de Auditoria para este colaborador
                </div>
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {editingEmployeeIssues.map((iss) => (
                    <div
                      key={iss.id}
                      className={`p-2 rounded border text-xs ${
                        iss.severity === 'error'
                          ? 'bg-red-50 border-red-200 text-red-900'
                          : 'bg-amber-50 border-amber-200 text-amber-900'
                      }`}
                    >
                      <div className="font-medium">{iss.ruleTitle}</div>
                      <div className="mt-0.5 text-[11px] opacity-90">{iss.message}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
