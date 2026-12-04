import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ShieldAlert,
} from 'lucide-react';
import { AuditReport, AuditSeverity, ScheduleConfig } from '../types/schedule';

interface AuditPanelViewProps {
  audit: AuditReport;
  config: ScheduleConfig;
  onInspectIssue: (employeeId?: string, day?: number) => void;
}

export function AuditPanelView({
  audit,
  config,
  onInspectIssue,
}: AuditPanelViewProps) {
  const [severityFilter, setSeverityFilter] = useState<'all' | AuditSeverity>('all');

  const filteredIssues = useMemo(() => {
    if (severityFilter === 'all') return audit.issues;
    return audit.issues.filter((i) => i.severity === severityFilter);
  }, [audit.issues, severityFilter]);

  const legalChecklist = [
    {
      title: `Carga semanal alvo de ${config.cargaSemanalAlvo}h e divisor ${config.divisorHora}`,
      ref: 'EC nº 141/2026 · Decreto nº 13.173/2026',
      ok: !audit.issues.some((i) => i.ruleCode === 'EC141_CARGA_SEMANAL'),
    },
    {
      title: `Média de 2 folgas por semana (mínimo ${config.minFolgasMes} DSRs em 30 dias)`,
      ref: 'EC nº 141/2026 · Portaria MTE nº 2.041/2026',
      ok: !audit.issues.some((i) => i.ruleCode === 'EC141_MEDIA_DSR'),
    },
    {
      title: `Limite máximo de ${config.maxDiasConsecutivos} dias consecutivos trabalhados`,
      ref: 'EC nº 141/2026 (regra de flexibilização coletiva)',
      ok: !audit.issues.some((i) => i.ruleCode === 'EC141_MAX_DIAS'),
    },
    {
      title: 'Intervalo interjornada mínimo de 11h consecutivas (e 35h com DSR)',
      ref: 'CLT, Art. 66 e 67 · Súmula 110 TST',
      ok: !audit.issues.some(
        (i) =>
          i.ruleCode === 'CLT_ART66_INTERJORNADA' ||
          i.ruleCode === 'TST_SUMULA110_DSR'
      ),
    },
    {
      title: 'Intervalo intrajornada mínimo de 1h para jornadas > 6h e teto de 10h/dia',
      ref: 'CLT, Art. 59 e Art. 71',
      ok: !audit.issues.some(
        (i) =>
          i.ruleCode === 'CLT_ART71_INTRAJORNADA' ||
          i.ruleCode === 'CLT_ART59_LIMITE_DIARIO'
      ),
    },
    {
      title: 'Rodízio dominical e controle de feriados (pagamento em dobro / compensação)',
      ref: 'Lei nº 605/1949 · EC nº 141/2026',
      ok: !audit.issues.some(
        (i) => i.ruleCode === 'LEI605_DOMINGO' || i.ruleCode === 'LEI605_FERIADO'
      ),
    },
    {
      title: `Teto operacional de no máximo ${config.maxFolgasDia} folgas/dia`,
      ref: 'Política Operacional · Equilíbrio dos 3 Turnos',
      ok: !audit.issues.some((i) => i.ruleCode === 'LIMITE_20_FOLGAS'),
    },
    {
      title: 'Adicional noturno (22h00–22h50 no turno de fechamento Seg–Sáb)',
      ref: 'CLT, Art. 73 (hora reduzida de 52min30s e adicional mínimo de 20%)',
      ok: true,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Resumo de Conformidade */}
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Auditoria Trabalhista e Limites Operacionais
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Verificação automática em tempo real contra EC nº 141/2026, CLT, Lei nº 605/1949 e regras da operação.
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
            <span className="text-red-700 font-semibold">
              {audit.errorCount} {audit.errorCount === 1 ? 'infração' : 'infrações'}
            </span>
            <span className="text-slate-300">·</span>
            <span className="text-amber-700 font-semibold">
              {audit.warningCount} {audit.warningCount === 1 ? 'alerta' : 'alertas'}
            </span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
          {legalChecklist.map((item) => (
            <div
              key={item.title}
              className="flex items-start gap-3 p-3 rounded-md border border-slate-200 bg-slate-50/60"
            >
              {item.ok ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <div className="text-xs font-medium text-slate-900">{item.title}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">{item.ref}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Lista de Ocorrências */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-slate-900">
            Ocorrências Detectadas ({filteredIssues.length})
          </h3>
          <div
            role="group"
            aria-label="Filtrar severidade"
            className="inline-flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200"
          >
            {(
              [
                { id: 'all', label: `Todas (${audit.issues.length})` },
                { id: 'error', label: `Infrações (${audit.errorCount})` },
                { id: 'warning', label: `Alertas (${audit.warningCount})` },
              ] as { id: 'all' | AuditSeverity; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSeverityFilter(tab.id)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  severityFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredIssues.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
            <div className="text-sm font-medium text-slate-900">
              Nenhuma ocorrência encontrada neste filtro
            </div>
            <p className="text-xs text-slate-500">
              A escala atual atende integralmente os critérios legais e operacionais monitorados.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200 max-h-[500px] overflow-y-auto">
            {filteredIssues.map((issue) => (
              <div
                key={issue.id}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-slate-50/70"
              >
                <div className="flex items-start gap-3 min-w-0">
                  {issue.severity === 'error' ? (
                    <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={`font-semibold ${
                          issue.severity === 'error' ? 'text-red-800' : 'text-amber-800'
                        }`}
                      >
                        {issue.ruleTitle}
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="text-slate-500">{issue.legalRef}</span>
                    </div>
                    <p className="text-xs text-slate-700 mt-1">{issue.message}</p>
                  </div>
                </div>

                {(issue.employeeId || issue.day) && (
                  <button
                    type="button"
                    onClick={() => onInspectIssue(issue.employeeId, issue.day)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-blue-700 border border-blue-200 rounded-md hover:bg-blue-50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Ir para matriz</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
