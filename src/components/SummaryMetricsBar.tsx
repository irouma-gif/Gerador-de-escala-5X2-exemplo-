import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import { AuditReport, ScheduleConfig } from '../types/schedule';

interface SummaryMetricsBarProps {
  activeEmployeeCount: number;
  config: ScheduleConfig;
  audit: AuditReport;
  onNavigateToAudit: () => void;
}

export function SummaryMetricsBar({
  activeEmployeeCount,
  config,
  audit,
  onNavigateToAudit,
}: SummaryMetricsBarProps) {
  const maxOffOk = audit.maxFolgasObserved <= config.maxFolgasDia;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <div className="bg-white border border-slate-200 rounded-lg p-4">
        <div className="text-xs font-medium text-slate-500">Equipe Escalonada</div>
        <div className="mt-1.5 flex items-baseline justify-between gap-2">
          <span className="text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {activeEmployeeCount}
          </span>
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            Mín. {audit.minActiveObserved} ativos/dia
          </span>
        </div>
        <div className="mt-2 text-xs text-slate-500">
          3 turnos · Seg–Sáb 08h–22h50 · Dom 08h–19h
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg p-4">
        <div className="text-xs font-medium text-slate-500">Pico Diário de Folgas</div>
        <div className="mt-1.5 flex items-baseline justify-between gap-2">
          <span
            className={`text-2xl font-semibold font-mono tabular-nums ${
              maxOffOk ? 'text-slate-900' : 'text-red-700'
            }`}
          >
            {audit.maxFolgasObserved}
            <span className="text-sm font-normal text-slate-400">/{config.maxFolgasDia}</span>
          </span>
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            Média {audit.avgFolgasPerDay.toFixed(1)}/dia
          </span>
        </div>
        <div className="mt-2 flex items-center gap-1.5 text-xs">
          {maxOffOk ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span className="text-emerald-700 font-medium">Dentro do teto operacional</span>
            </>
          ) : (
            <>
              <ShieldAlert className="w-3.5 h-3.5 text-red-600 shrink-0" />
              <span className="text-red-700 font-medium">Excede limite de {config.maxFolgasDia} folgas</span>
            </>
          )}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg p-4">
        <div className="text-xs font-medium text-slate-500">Regime Legal Aplicado</div>
        <div className="mt-1.5 flex items-baseline justify-between gap-2">
          <span className="text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {config.cargaSemanalAlvo}h/sem
          </span>
          <span className="text-xs text-slate-600 font-mono tabular-nums">
            Divisor {config.divisorHora}
          </span>
        </div>
        <div className="mt-2 text-xs text-slate-500">
          EC 141/2026 · Máx. {config.maxDiasConsecutivos} dias seguidos · 1h intervalo
        </div>
      </div>

      <button
        type="button"
        onClick={onNavigateToAudit}
        className="text-left bg-white border border-slate-200 rounded-lg p-4 hover:border-slate-300 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
      >
        <div className="text-xs font-medium text-slate-500">Auditoria Trabalhista</div>
        <div className="mt-1.5 flex items-baseline justify-between gap-2">
          {audit.errorCount > 0 ? (
            <span className="text-2xl font-semibold text-red-700 font-mono tabular-nums">
              {audit.errorCount} {audit.errorCount === 1 ? 'infração' : 'infrações'}
            </span>
          ) : (
            <span className="text-2xl font-semibold text-emerald-700 font-mono tabular-nums">
              Conforme
            </span>
          )}
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            {audit.warningCount} {audit.warningCount === 1 ? 'alerta' : 'alertas'}
          </span>
        </div>
        <div className="mt-2 flex items-center gap-1.5 text-xs">
          {audit.errorCount > 0 ? (
            <>
              <ShieldAlert className="w-3.5 h-3.5 text-red-600 shrink-0" />
              <span className="text-red-700 font-medium">Clique para inspecionar violações</span>
            </>
          ) : audit.warningCount > 0 ? (
            <>
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span className="text-amber-700 font-medium">Ver observações de folga/feriado</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span className="text-emerald-700 font-medium">CLT e EC 141/2026 atendidas</span>
            </>
          )}
        </div>
      </button>
    </div>
  );
}
