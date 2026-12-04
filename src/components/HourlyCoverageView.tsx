import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  DAYS_IN_MONTH,
  WEEKDAY_FULL,
  computeHourlyCoverage,
  getWeekdayForDay,
} from '../engine/scheduleEngine';
import {
  AuditReport,
  Employee,
  ScheduleConfig,
  ScheduleMatrix,
} from '../types/schedule';

interface HourlyCoverageViewProps {
  selectedDay: number;
  onSelectDay: (day: number) => void;
  employees: Employee[];
  matrix: ScheduleMatrix;
  config: ScheduleConfig;
  audit: AuditReport;
}

export function HourlyCoverageView({
  selectedDay,
  onSelectDay,
  employees,
  matrix,
  config,
  audit,
}: HourlyCoverageViewProps) {
  const weekday = getWeekdayForDay(selectedDay, config.diaSemanaInicial);
  const isSunday = weekday === 0;
  const isHoliday = config.feriados.includes(selectedDay);
  const dayStat = audit.dailyStats[selectedDay - 1];
  const slots = computeHourlyCoverage(selectedDay, employees, matrix, config);
  const maxPresent = Math.max(1, ...slots.map((s) => s.totalPresente + s.emIntervalo));

  return (
    <div className="space-y-6">
      {/* Seletor do Dia e Resumo Diário */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Cobertura Horária da Operação — Dia {String(selectedDay).padStart(2, '0')}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {WEEKDAY_FULL[weekday]} · Funcionamento:{' '}
              {isSunday ? '08:00 às 19:00 (Domingo)' : '08:00 às 22:50 (Segunda a Sábado)'}
              {isHoliday ? ' · Feriado assinalado (Lei 605/1949)' : ''}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={selectedDay <= 1}
              onClick={() => onSelectDay(Math.max(1, selectedDay - 1))}
              aria-label="Dia anterior"
              className="p-2 border border-slate-200 rounded-md text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <select
              value={selectedDay}
              onChange={(e) => onSelectDay(Number(e.target.value))}
              aria-label="Selecionar dia do mês"
              className="px-3 py-2 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {Array.from({ length: DAYS_IN_MONTH }, (_, i) => i + 1).map((d) => (
                <option key={d} value={d}>
                  Dia {String(d).padStart(2, '0')} ({audit.dailyStats[d - 1]?.weekdayLabel})
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={selectedDay >= DAYS_IN_MONTH}
              onClick={() => onSelectDay(Math.min(DAYS_IN_MONTH, selectedDay + 1))}
              aria-label="Próximo dia"
              className="p-2 border border-slate-200 rounded-md text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2 border-t border-slate-100">
          <div className="p-3 bg-slate-50 rounded-md border border-slate-200">
            <div className="text-[11px] text-slate-500">Total Ativos</div>
            <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-slate-900">
              {dayStat?.totalActive ?? 0}
            </div>
          </div>
          <div className="p-3 bg-slate-50 rounded-md border border-slate-200">
            <div className="text-[11px] text-slate-500">Em Folga (DSR)</div>
            <div
              className={`mt-1 text-lg font-semibold font-mono tabular-nums ${
                dayStat?.exceedsMaxOff ? 'text-red-700' : 'text-emerald-700'
              }`}
            >
              {dayStat?.totalOff ?? 0}/{config.maxFolgasDia}
            </div>
          </div>
          <div className="p-3 bg-slate-50 rounded-md border border-slate-200">
            <div className="text-[11px] text-slate-500">Abertura</div>
            <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-sky-900">
              {dayStat?.byShift.abertura ?? 0}
            </div>
          </div>
          <div className="p-3 bg-slate-50 rounded-md border border-slate-200">
            <div className="text-[11px] text-slate-500">Intermediário</div>
            <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-indigo-900">
              {dayStat?.byShift.intermediario ?? 0}
            </div>
          </div>
          <div className="p-3 bg-slate-50 rounded-md border border-slate-200">
            <div className="text-[11px] text-slate-500">Fechamento</div>
            <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-slate-900">
              {dayStat?.byShift.fechamento ?? 0}
            </div>
          </div>
        </div>
      </div>

      {/* Grade de Cobertura por Faixa Horária (08h às 22h) */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900">
            Distribuição por Faixa Horária (08:00 – 22:50)
          </h3>
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
            <span>Abertura (azul claro)</span>
            <span>·</span>
            <span>Intermediário (índigo)</span>
            <span>·</span>
            <span>Fechamento (ardósia)</span>
            <span>·</span>
            <span>Intervalo 1h (cinza)</span>
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {slots.map((slot) => {
            const totalWithBreak = slot.totalPresente + slot.emIntervalo;
            const abPct = (slot.abertura / maxPresent) * 100;
            const inPct = (slot.intermediario / maxPresent) * 100;
            const fePct = (slot.fechamento / maxPresent) * 100;
            const brkPct = (slot.emIntervalo / maxPresent) * 100;

            return (
              <div
                key={slot.hour}
                className={`px-5 py-2.5 flex flex-col sm:flex-row sm:items-center gap-3 ${
                  slot.isOpen ? 'bg-white' : 'bg-slate-50 text-slate-400'
                }`}
              >
                <div className="w-28 shrink-0 font-mono tabular-nums text-xs font-medium">
                  {slot.label}
                </div>

                <div className="flex-1">
                  {slot.isOpen ? (
                    <div className="h-6 w-full bg-slate-100 rounded overflow-hidden flex border border-slate-200">
                      {slot.abertura > 0 && (
                        <div
                          style={{ width: `${abPct}%` }}
                          title={`Abertura: ${slot.abertura}`}
                          className="bg-sky-500 h-full"
                        />
                      )}
                      {slot.intermediario > 0 && (
                        <div
                          style={{ width: `${inPct}%` }}
                          title={`Intermediário: ${slot.intermediario}`}
                          className="bg-indigo-600 h-full"
                        />
                      )}
                      {slot.fechamento > 0 && (
                        <div
                          style={{ width: `${fePct}%` }}
                          title={`Fechamento: ${slot.fechamento}`}
                          className="bg-slate-700 h-full"
                        />
                      )}
                      {slot.emIntervalo > 0 && (
                        <div
                          style={{ width: `${brkPct}%` }}
                          title={`Em intervalo intrajornada: ${slot.emIntervalo}`}
                          className="bg-slate-300 h-full"
                        />
                      )}
                    </div>
                  ) : (
                    <div className="h-6 flex items-center text-xs text-slate-400">
                      Unidade fechada (domingo encerra às 19:00)
                    </div>
                  )}
                </div>

                <div className="w-full sm:w-56 shrink-0 flex items-center justify-between sm:justify-end gap-3 text-xs font-mono tabular-nums">
                  {slot.isOpen ? (
                    <>
                      <span className="text-slate-500">
                        {slot.abertura}/{slot.intermediario}/{slot.fechamento}
                        {slot.emIntervalo > 0 ? ` · ${slot.emIntervalo} int.` : ''}
                      </span>
                      <span className="font-semibold text-slate-900">
                        {slot.totalPresente} em posto
                        {totalWithBreak !== slot.totalPresente ? '' : ''}
                      </span>
                    </>
                  ) : (
                    <span>—</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Panorama dos 30 dias (Folgas vs Teto de 20) */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Folgas Diárias nos 30 Dias (Limite Máximo: {config.maxFolgasDia})
            </h3>
            <p className="text-xs text-slate-500">
              Clique em qualquer barra para inspecionar a cobertura horária daquele dia.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-600">
            Pico: {audit.maxFolgasObserved} folgas · Média: {audit.avgFolgasPerDay.toFixed(1)} folgas/dia
          </span>
        </div>

        <div className="grid grid-cols-15 sm:grid-cols-30 gap-1 pt-2 items-end h-32">
          {audit.dailyStats.map((ds) => {
            const pct = Math.min(100, (ds.totalOff / Math.max(config.maxFolgasDia, 25)) * 100);
            const isSelected = ds.day === selectedDay;
            return (
              <button
                key={ds.day}
                type="button"
                onClick={() => onSelectDay(ds.day)}
                title={`Dia ${ds.day} (${ds.weekdayLabel}): ${ds.totalOff} folgas / ${ds.totalActive} ativos`}
                className="flex flex-col items-center justify-end h-full group cursor-pointer"
              >
                <span className="text-[10px] font-mono tabular-nums text-slate-500 mb-1">
                  {ds.totalOff}
                </span>
                <div className="w-full flex-1 flex items-end">
                  <div
                    style={{ height: `${Math.max(10, pct)}%` }}
                    className={`w-full rounded-t transition-colors ${
                      ds.exceedsMaxOff
                        ? 'bg-red-600'
                        : isSelected
                        ? 'bg-blue-700'
                        : ds.isSunday
                        ? 'bg-indigo-400 group-hover:bg-indigo-600'
                        : 'bg-emerald-500 group-hover:bg-emerald-600'
                    }`}
                  />
                </div>
                <span
                  className={`mt-1 text-[10px] font-mono tabular-nums ${
                    isSelected ? 'font-bold text-blue-700' : 'text-slate-500'
                  }`}
                >
                  {ds.day}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
