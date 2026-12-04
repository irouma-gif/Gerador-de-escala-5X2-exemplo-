import { useMemo, useState } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import { SHIFT_LABELS, formatDecimalHours } from '../engine/scheduleEngine';
import { AuditReport, Employee, ShiftType } from '../types/schedule';

interface TeamManagerViewProps {
  employees: Employee[];
  audit: AuditReport;
  onUpdateEmployee: (id: string, patch: Partial<Employee>) => void;
  onRebalanceEqual: () => void;
  onResetDefaultTeam: () => void;
}

export function TeamManagerView({
  employees,
  audit,
  onUpdateEmployee,
  onRebalanceEqual,
  onResetDefaultTeam,
}: TeamManagerViewProps) {
  const [search, setSearch] = useState('');
  const [shiftFilter, setShiftFilter] = useState<'all' | ShiftType>('all');

  const counts = useMemo(() => {
    const active = employees.filter((e) => e.ativo);
    return {
      total: employees.length,
      active: active.length,
      abertura: active.filter((e) => e.turnoBase === 'abertura').length,
      intermediario: active.filter((e) => e.turnoBase === 'intermediario').length,
      fechamento: active.filter((e) => e.turnoBase === 'fechamento').length,
    };
  }, [employees]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter((e) => {
      if (shiftFilter !== 'all' && e.turnoBase !== shiftFilter) return false;
      if (!q) return true;
      return (
        e.nome.toLowerCase().includes(q) ||
        e.matricula.toLowerCase().includes(q) ||
        e.cargo.toLowerCase().includes(q)
      );
    });
  }, [employees, search, shiftFilter]);

  return (
    <div className="space-y-5">
      {/* Resumo de Distribuição por Turno */}
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Cadastro e Distribuição da Equipe ({counts.active} ativos de {counts.total})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
              Abertura: {counts.abertura} · Intermediário: {counts.intermediario} · Fechamento: {counts.fechamento}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onRebalanceEqual}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Equilibrar 20/20/20 e regerar
            </button>
            <button
              type="button"
              onClick={onResetDefaultTeam}
              className="px-3 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Restaurar 60 colaboradores padrão
            </button>
          </div>
        </div>
      </div>

      {/* Filtros e Tabela */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nome, matrícula ou cargo..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div
            role="group"
            aria-label="Filtrar equipe por turno"
            className="inline-flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200"
          >
            {(
              [
                { id: 'all', label: 'Todos' },
                { id: 'abertura', label: 'Abertura' },
                { id: 'intermediario', label: 'Intermediário' },
                { id: 'fechamento', label: 'Fechamento' },
              ] as { id: 'all' | ShiftType; label: string }[]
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

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
              <tr>
                <th className="px-4 py-2.5">Matrícula</th>
                <th className="px-4 py-2.5">Nome do Colaborador</th>
                <th className="px-4 py-2.5">Cargo / Função</th>
                <th className="px-4 py-2.5">Turno Base</th>
                <th className="px-4 py-2.5 text-right">Horas Mês</th>
                <th className="px-4 py-2.5 text-right">Folgas (Dom)</th>
                <th className="px-4 py-2.5 text-center">Ativo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filtered.map((emp) => {
                const stat = audit.employeeStats[emp.id];
                return (
                  <tr key={emp.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2 font-mono tabular-nums text-slate-600">
                      {emp.matricula}
                    </td>
                    <td className="px-4 py-2">
                      <input
                        type="text"
                        value={emp.nome}
                        onChange={(e) => onUpdateEmployee(emp.id, { nome: e.target.value })}
                        className="w-full min-w-[180px] px-2 py-1 text-xs text-slate-900 bg-transparent border border-transparent hover:border-slate-200 focus:border-blue-600 focus:bg-white rounded focus:outline-none"
                      />
                    </td>
                    <td className="px-4 py-2">
                      <input
                        type="text"
                        value={emp.cargo}
                        onChange={(e) => onUpdateEmployee(emp.id, { cargo: e.target.value })}
                        className="w-full min-w-[150px] px-2 py-1 text-xs text-slate-700 bg-transparent border border-transparent hover:border-slate-200 focus:border-blue-600 focus:bg-white rounded focus:outline-none"
                      />
                    </td>
                    <td className="px-4 py-2">
                      <select
                        value={emp.turnoBase}
                        onChange={(e) =>
                          onUpdateEmployee(emp.id, {
                            turnoBase: e.target.value as ShiftType,
                          })
                        }
                        aria-label={`Turno base de ${emp.nome}`}
                        className="px-2 py-1 text-xs bg-white border border-slate-200 rounded text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      >
                        {(['abertura', 'intermediario', 'fechamento'] as ShiftType[]).map(
                          (sh) => (
                            <option key={sh} value={sh}>
                              {SHIFT_LABELS[sh]}
                            </option>
                          )
                        )}
                      </select>
                    </td>
                    <td className="px-4 py-2 text-right font-mono tabular-nums text-slate-800">
                      {emp.ativo ? formatDecimalHours(stat?.totalHours ?? 0) : '—'}
                    </td>
                    <td className="px-4 py-2 text-right font-mono tabular-nums text-slate-600">
                      {emp.ativo
                        ? `${stat?.totalFolgas ?? 0} (${stat?.sundaysOff ?? 0} dom)`
                        : '—'}
                    </td>
                    <td className="px-4 py-2 text-center">
                      <input
                        type="checkbox"
                        checked={emp.ativo}
                        onChange={(e) =>
                          onUpdateEmployee(emp.id, { ativo: e.target.checked })
                        }
                        aria-label={`Ativar ${emp.nome}`}
                        className="w-4 h-4 accent-blue-700 cursor-pointer"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
