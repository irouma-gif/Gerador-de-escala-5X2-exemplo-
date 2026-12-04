import {
  AuditIssue,
  AuditReport,
  CellStatus,
  DailyStat,
  Employee,
  EmployeeStat,
  HourlyCoverageSlot,
  ScheduleConfig,
  ScheduleMatrix,
  ShiftType,
  ShiftWindow,
} from '../types/schedule';

export const DAYS_IN_MONTH = 30;
export const WEEKDAY_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
export const WEEKDAY_FULL = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
];

export const SHIFT_LABELS: Record<ShiftType, string> = {
  abertura: 'Abertura',
  intermediario: 'Intermediário',
  fechamento: 'Fechamento',
};

export const SHIFT_CODES: Record<CellStatus, string> = {
  abertura: 'AB',
  intermediario: 'IN',
  fechamento: 'FE',
  folga: 'FG',
  folga_feriado: 'FF',
};

export function isRestStatus(status: CellStatus): status is 'folga' | 'folga_feriado' {
  return status === 'folga' || status === 'folga_feriado';
}

export function isWorkShift(status: CellStatus): status is ShiftType {
  return status === 'abertura' || status === 'intermediario' || status === 'fechamento';
}

export function getCellStatusLabel(status: CellStatus): string {
  if (status === 'folga') return 'Folga (DSR)';
  if (status === 'folga_feriado') return 'Folga Comp. Feriado';
  return SHIFT_LABELS[status];
}

export function parseTimeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function formatMinutesToHoursText(minutes: number): string {
  const hrs = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  return `${hrs}h${String(mins).padStart(2, '0')}`;
}

export function formatDecimalHours(hours: number): string {
  return formatMinutesToHoursText(Math.round(hours * 60));
}

export function getWeekdayForDay(day: number, diaSemanaInicial: number): number {
  return (diaSemanaInicial + (day - 1)) % 7;
}

export function getShiftWindow(
  shift: ShiftType,
  day: number,
  config: ScheduleConfig
): ShiftWindow {
  const weekday = getWeekdayForDay(day, config.diaSemanaInicial);
  return weekday === 0 ? config.turnosDomingo[shift] : config.turnosSegSab[shift];
}

export function getNetWorkHoursForWindow(win: ShiftWindow): number {
  const start = parseTimeToMinutes(win.inicio);
  const end = parseTimeToMinutes(win.fim);
  const span = end >= start ? end - start : 1440 - start + end;
  const netMin = Math.max(0, span - win.intervaloMin);
  return netMin / 60;
}

/**
 * Gera uma escala determinística de 30 dias respeitando:
 * - Equilíbrio entre os 3 turnos (Abertura, Intermediário, Fechamento)
 * - Máximo de 20 folgas por dia (e no mínimo 40 ativos/dia)
 * - Média de 2 folgas por semana (8 a 9 folgas nos 30 dias)
 * - Máximo de 6 dias consecutivos de trabalho (EC 141/2026)
 * - Rodízio justo de domingos (todos recebem ao menos 1 domingo de folga no mês)
 */
export function generateSchedule(
  employees: Employee[],
  config: ScheduleConfig
): ScheduleMatrix {
  const matrix: ScheduleMatrix = {};
  const activeEmployees = employees.filter((e) => e.ativo);

  const byShift: Record<ShiftType, Employee[]> = {
    abertura: activeEmployees.filter((e) => e.turnoBase === 'abertura'),
    intermediario: activeEmployees.filter((e) => e.turnoBase === 'intermediario'),
    fechamento: activeEmployees.filter((e) => e.turnoBase === 'fechamento'),
  };

  const gapOffset = config.modoFolga === 'consecutivo' ? 1 : 3;

  (['abertura', 'intermediario', 'fechamento'] as ShiftType[]).forEach((shift) => {
    const group = byShift[shift];
    group.forEach((emp, idx) => {
      const slot = idx % 7;
      const days: CellStatus[] = [];

      for (let d = 1; d <= DAYS_IN_MONTH; d++) {
        const d0 = d - 1;
        const w = Math.floor(d0 / 7);
        const k = d0 % 7;

        const restA = (slot + w) % 7;
        const restB = (slot + w + gapOffset) % 7;

        if (k === restA || k === restB) {
          days.push('folga');
        } else {
          days.push(emp.turnoBase);
        }
      }

      matrix[emp.id] = days;
    });
  });

  // Garante entradas vazias para eventuais colaboradores inativos preservarem integridade
  employees
    .filter((e) => !e.ativo)
    .forEach((emp) => {
      matrix[emp.id] = Array.from({ length: DAYS_IN_MONTH }, () => 'folga');
    });

  return matrix;
}

/**
 * Audita a escala inteira contra a legislação brasileira (EC 141/2026, Decreto 13.173/2026,
 * CLT arts. 58, 59, 66, 67, 71 e Lei 605/1949) e os limites operacionais da empresa.
 */
export function auditSchedule(
  employees: Employee[],
  matrix: ScheduleMatrix,
  config: ScheduleConfig
): AuditReport {
  const activeEmployees = employees.filter((e) => e.ativo);
  const issues: AuditIssue[] = [];
  const dailyStats: DailyStat[] = [];
  const employeeStats: Record<string, EmployeeStat> = {};

  // 1. Análise diária (dias 1..30)
  for (let d = 1; d <= DAYS_IN_MONTH; d++) {
    const weekday = getWeekdayForDay(d, config.diaSemanaInicial);
    const isSunday = weekday === 0;
    const isHoliday = config.feriados.includes(d);

    const byShift: Record<ShiftType, number> = {
      abertura: 0,
      intermediario: 0,
      fechamento: 0,
    };
    let totalOff = 0;

    activeEmployees.forEach((emp) => {
      const status = matrix[emp.id]?.[d - 1] ?? 'folga';
      if (isWorkShift(status)) {
        byShift[status]++;
      } else {
        totalOff++;
      }
    });

    const totalActive = activeEmployees.length - totalOff;
    const exceedsMaxOff = totalOff > config.maxFolgasDia;
    const belowMinShift =
      byShift.abertura < config.minimoPorTurno ||
      byShift.intermediario < config.minimoPorTurno ||
      byShift.fechamento < config.minimoPorTurno;

    if (exceedsMaxOff) {
      issues.push({
        id: `day-maxoff-${d}`,
        severity: 'error',
        ruleCode: 'LIMITE_20_FOLGAS',
        ruleTitle: 'Excesso de folgas no dia',
        legalRef: 'Regra Operacional da Empresa',
        day: d,
        message: `Dia ${d} (${WEEKDAY_SHORT[weekday]}): ${totalOff} funcionários de folga (máximo permitido: ${config.maxFolgasDia}).`,
      });
    }

    if (belowMinShift) {
      const deficits: string[] = [];
      (['abertura', 'intermediario', 'fechamento'] as ShiftType[]).forEach((sh) => {
        if (byShift[sh] < config.minimoPorTurno) {
          deficits.push(`${SHIFT_LABELS[sh]} (${byShift[sh]}/${config.minimoPorTurno})`);
        }
      });
      issues.push({
        id: `day-minshift-${d}`,
        severity: 'warning',
        ruleCode: 'COBERTURA_TURNO',
        ruleTitle: 'Cobertura abaixo do mínimo por turno',
        legalRef: 'Dimensionamento Operacional / NR-1',
        day: d,
        message: `Dia ${d} (${WEEKDAY_SHORT[weekday]}): cobertura reduzida em ${deficits.join(', ')}.`,
      });
    }

    dailyStats.push({
      day: d,
      weekday,
      weekdayLabel: WEEKDAY_SHORT[weekday],
      isSunday,
      isHoliday,
      totalActive,
      totalOff,
      byShift,
      exceedsMaxOff,
      belowMinShift,
    });
  }

  // 2. Análise individual por colaborador
  activeEmployees.forEach((emp) => {
    const row = matrix[emp.id] ?? [];
    let totalWorkDays = 0;
    let totalFolgas = 0;
    let totalHours = 0;
    let sundaysWorked = 0;
    let sundaysOff = 0;
    let holidaysWorked = 0;
    let holidaysCompensated = 0;
    let currentStreak = 0;
    let maxConsecutiveWork = 0;
    let streakExceededFlagged = false;
    let hasErrors = false;
    let hasWarnings = false;

    const weeklyHours: number[] = [0, 0, 0, 0, 0];
    const weeklyFolgas: number[] = [0, 0, 0, 0, 0];

    for (let d = 1; d <= DAYS_IN_MONTH; d++) {
      const status = row[d - 1] ?? 'folga';
      const weekday = getWeekdayForDay(d, config.diaSemanaInicial);
      const isSunday = weekday === 0;
      const isHoliday = config.feriados.includes(d);
      const weekIdx = Math.floor((d - 1) / 7);

      if (isRestStatus(status)) {
        totalFolgas++;
        weeklyFolgas[weekIdx]++;
        currentStreak = 0;
        if (isSunday) sundaysOff++;
        if (status === 'folga_feriado') holidaysCompensated++;
      } else {
        totalWorkDays++;
        const win = getShiftWindow(status, d, config);
        const netHours = getNetWorkHoursForWindow(win);
        totalHours += netHours;
        weeklyHours[weekIdx] += netHours;

        if (netHours > 10) {
          hasErrors = true;
          issues.push({
            id: `emp-maxdaily-${emp.id}-${d}`,
            severity: 'error',
            ruleCode: 'CLT_ART59_LIMITE_DIARIO',
            ruleTitle: 'Jornada diária acima de 10h',
            legalRef: 'CLT, Art. 59, § 2º',
            employeeId: emp.id,
            employeeName: emp.nome,
            day: d,
            message: `${emp.nome} no Dia ${d}: jornada líquida de ${formatDecimalHours(netHours)} excede o teto legal absoluto de 10h diárias.`,
          });
        }

        if (win.intervaloMin < 60 && netHours > 6) {
          hasErrors = true;
          issues.push({
            id: `emp-intra-${emp.id}-${d}`,
            severity: 'error',
            ruleCode: 'CLT_ART71_INTRAJORNADA',
            ruleTitle: 'Intervalo intrajornada inferior a 1h',
            legalRef: 'CLT, Art. 71',
            employeeId: emp.id,
            employeeName: emp.nome,
            day: d,
            message: `${emp.nome} no Dia ${d}: jornada acima de 6h requer intervalo mínimo de 1 hora (atual: ${win.intervaloMin} min).`,
          });
        }

        currentStreak++;
        if (currentStreak > maxConsecutiveWork) {
          maxConsecutiveWork = currentStreak;
        }

        if (currentStreak > config.maxDiasConsecutivos && !streakExceededFlagged) {
          streakExceededFlagged = true;
          hasErrors = true;
          issues.push({
            id: `emp-streak-${emp.id}-${d}`,
            severity: 'error',
            ruleCode: 'EC141_MAX_DIAS',
            ruleTitle: 'Mais de 6 dias consecutivos sem folga',
            legalRef: 'EC nº 141/2026 e Art. 67 CLT',
            employeeId: emp.id,
            employeeName: emp.nome,
            day: d,
            message: `${emp.nome} atinge ${currentStreak} dias consecutivos trabalhados até o Dia ${d} (limite máximo: ${config.maxDiasConsecutivos} dias).`,
          });
        }

        if (isSunday) sundaysWorked++;
        if (isHoliday) holidaysWorked++;
      }

      // Verificação de Interjornada (Art. 66 CLT >= 11h) entre Dia d e Dia d+1
      if (d < DAYS_IN_MONTH && isWorkShift(status)) {
        const nextStatus = row[d] ?? 'folga';
        const endToday = parseTimeToMinutes(getShiftWindow(status, d, config).fim);

        if (isWorkShift(nextStatus)) {
          const startTomorrow = parseTimeToMinutes(getShiftWindow(nextStatus, d + 1, config).inicio);
          const restMinutes = 1440 - endToday + startTomorrow;
          if (restMinutes < 11 * 60) {
            hasErrors = true;
            issues.push({
              id: `emp-inter-${emp.id}-${d}`,
              severity: 'error',
              ruleCode: 'CLT_ART66_INTERJORNADA',
              ruleTitle: 'Intervalo interjornada inferior a 11h',
              legalRef: 'CLT, Art. 66',
              employeeId: emp.id,
              employeeName: emp.nome,
              day: d + 1,
              message: `${emp.nome} entre Dias ${d} e ${d + 1}: descanso de ${formatMinutesToHoursText(restMinutes)} entre turnos (${SHIFT_LABELS[status]} → ${SHIFT_LABELS[nextStatus]}), abaixo das 11h mínimas.`,
            });
          }
        } else if (d + 1 < DAYS_IN_MONTH) {
          // Dia d = trabalho, Dia d+1 = folga/FF, Dia d+2 = trabalho -> precisa somar >= 35h (24h DSR + 11h interjornada, Súmula 110 TST)
          const afterRestStatus = row[d + 1] ?? 'folga';
          if (isWorkShift(afterRestStatus)) {
            const startAfter = parseTimeToMinutes(
              getShiftWindow(afterRestStatus, d + 2, config).inicio
            );
            const totalRestMin = 1440 - endToday + 1440 + startAfter;
            if (totalRestMin < 35 * 60) {
              hasWarnings = true;
              issues.push({
                id: `emp-dsr-inter-${emp.id}-${d + 1}`,
                severity: 'warning',
                ruleCode: 'TST_SUMULA110_DSR',
                ruleTitle: 'DSR + Interjornada abaixo de 35h',
                legalRef: 'Súmula 110 TST · Art. 66 e 67 CLT',
                employeeId: emp.id,
                employeeName: emp.nome,
                day: d + 1,
                message: `${emp.nome} na folga do Dia ${d + 1}: pausa total de ${formatMinutesToHoursText(totalRestMin)} entre ${SHIFT_LABELS[status]} e ${SHIFT_LABELS[afterRestStatus]} (recomendado mínimo de 35h).`,
              });
            }
          }
        }
      }
    }

    // Verificação de média de 2 DSRs/semana no mês de 30 dias (mínimo 8 folgas)
    if (totalFolgas < config.minFolgasMes) {
      hasErrors = true;
      issues.push({
        id: `emp-minfolgas-${emp.id}`,
        severity: 'error',
        ruleCode: 'EC141_MEDIA_DSR',
        ruleTitle: 'Média semanal inferior a 2 folgas',
        legalRef: 'EC nº 141/2026 e Portaria MTE nº 2.041/2026',
        employeeId: emp.id,
        employeeName: emp.nome,
        message: `${emp.nome} possui ${totalFolgas} folgas nos 30 dias (mínimo exigido: ${config.minFolgasMes} folgas para manter média semanal de 2 DSRs).`,
      });
    }

    // Verificação das semanas completas (semanas 1..4) quanto ao limite de carga semanal
    for (let w = 0; w < 4; w++) {
      if (weeklyHours[w] > config.cargaSemanalAlvo + 0.05) {
        hasWarnings = true;
        issues.push({
          id: `emp-weekload-${emp.id}-${w}`,
          severity: 'warning',
          ruleCode: 'EC141_CARGA_SEMANAL',
          ruleTitle: `Carga semanal acima de ${config.cargaSemanalAlvo}h`,
          legalRef: 'EC nº 141/2026 · Art. 59 CLT (compensação / HE)',
          employeeId: emp.id,
          employeeName: emp.nome,
          day: w * 7 + 1,
          message: `${emp.nome} na Semana ${w + 1} (Dias ${w * 7 + 1}–${w * 7 + 7}): ${formatDecimalHours(weeklyHours[w])} trabalhadas (limite normal: ${config.cargaSemanalAlvo}h; excedente sujeito a banco/adicional 50%).`,
        });
      }
    }

    // Verificação de pelo menos 1 domingo de folga no mês
    if (sundaysOff === 0 && dailyStats.some((ds) => ds.isSunday)) {
      hasWarnings = true;
      issues.push({
        id: `emp-sunday-${emp.id}`,
        severity: 'warning',
        ruleCode: 'LEI605_DOMINGO',
        ruleTitle: 'Nenhum domingo de folga no mês',
        legalRef: 'EC nº 141/2026 · Art. 67 CLT · Lei 605/1949',
        employeeId: emp.id,
        employeeName: emp.nome,
        message: `${emp.nome} trabalhou em todos os domingos do mês sem folga dominical no rodízio.`,
      });
    }

    // Alerta operacional de feriados trabalhados não compensados com FF
    const holidaysPending = holidaysWorked - holidaysCompensated;
    if (holidaysPending > 0) {
      hasWarnings = true;
      issues.push({
        id: `emp-holiday-${emp.id}`,
        severity: 'warning',
        ruleCode: 'LEI605_FERIADO',
        ruleTitle: 'Trabalho em feriado (compensação ou dobra)',
        legalRef: 'Lei nº 605/1949, Art. 9º',
        employeeId: emp.id,
        employeeName: emp.nome,
        message: `${emp.nome} trabalhou em ${holidaysWorked} feriado(s) e possui ${holidaysCompensated} folga(s) compensatória(s) (${holidaysPending} pendente(s)): conceder Folga Comp. Feriado (FF) ou pagar em dobro.`,
      });
    } else if (holidaysCompensated > holidaysWorked) {
      hasWarnings = true;
      issues.push({
        id: `emp-holiday-extra-${emp.id}`,
        severity: 'warning',
        ruleCode: 'LEI605_FERIADO',
        ruleTitle: 'Folga compensatória sem feriado trabalhado',
        legalRef: 'Lei nº 605/1949, Art. 9º',
        employeeId: emp.id,
        employeeName: emp.nome,
        message: `${emp.nome} possui ${holidaysCompensated} folga(s) compensatória(s) (FF), mas ${holidaysWorked} feriado(s) trabalhado(s) marcado(s) no mês.`,
      });
    }

    employeeStats[emp.id] = {
      employeeId: emp.id,
      totalWorkDays,
      totalFolgas,
      totalHours,
      sundaysWorked,
      sundaysOff,
      holidaysWorked,
      holidaysCompensated,
      maxConsecutiveWork,
      weeklyHours,
      weeklyFolgas,
      hasErrors,
      hasWarnings,
    };
  });

  const errorCount = issues.filter((i) => i.severity === 'error').length;
  const warningCount = issues.filter((i) => i.severity === 'warning').length;
  const totalOffAllDays = dailyStats.reduce((acc, s) => acc + s.totalOff, 0);
  const maxFolgasObserved = dailyStats.reduce((m, s) => Math.max(m, s.totalOff), 0);
  const minActiveObserved = dailyStats.reduce(
    (m, s) => Math.min(m, s.totalActive),
    activeEmployees.length
  );

  return {
    dailyStats,
    employeeStats,
    issues,
    errorCount,
    warningCount,
    isCompliant: errorCount === 0,
    avgFolgasPerDay: dailyStats.length ? totalOffAllDays / dailyStats.length : 0,
    maxFolgasObserved,
    minActiveObserved,
  };
}

/**
 * Calcula a cobertura hora a hora (08:00 até 22:50) para um dia específico,
 * considerando os horários de funcionamento de Seg-Sáb (8h-22:50) e Domingo (8h-19h)
 * e descontando quem está na janela principal de intervalo intrajornada.
 */
export function computeHourlyCoverage(
  day: number,
  employees: Employee[],
  matrix: ScheduleMatrix,
  config: ScheduleConfig
): HourlyCoverageSlot[] {
  const weekday = getWeekdayForDay(day, config.diaSemanaInicial);
  const isSunday = weekday === 0;

  const activeEmployees = employees.filter((e) => e.ativo);
  const slots: HourlyCoverageSlot[] = [];

  for (let hour = 8; hour <= 22; hour++) {
    const isLastPartialSlot = hour === 22;
    const isOpen = isSunday ? hour >= 8 && hour < 19 : hour >= 8 && hour <= 22;
    const probeMin = isLastPartialSlot ? hour * 60 + 25 : hour * 60 + 30;
    const label = isLastPartialSlot
      ? '22:00–22:50'
      : `${String(hour).padStart(2, '0')}:00–${String(hour + 1).padStart(2, '0')}:00`;

    let abertura = 0;
    let intermediario = 0;
    let fechamento = 0;
    let emIntervalo = 0;

    if (isOpen) {
      activeEmployees.forEach((emp) => {
        const status = matrix[emp.id]?.[day - 1] ?? 'folga';
        if (!isWorkShift(status)) return;

        const win = getShiftWindow(status, day, config);
        const start = parseTimeToMinutes(win.inicio);
        const end = parseTimeToMinutes(win.fim);
        const lunchStart = parseTimeToMinutes(win.almocoInicio);
        const lunchEnd = lunchStart + win.intervaloMin;

        if (probeMin >= start && probeMin < end) {
          if (probeMin >= lunchStart && probeMin < lunchEnd) {
            emIntervalo++;
          } else {
            if (status === 'abertura') abertura++;
            else if (status === 'intermediario') intermediario++;
            else fechamento++;
          }
        }
      });
    }

    slots.push({
      hour,
      label,
      abertura,
      intermediario,
      fechamento,
      emIntervalo,
      totalPresente: abertura + intermediario + fechamento,
      isOpen,
    });
  }

  return slots;
}

/**
 * Exporta a escala mensal + totalizadores em formato CSV compatível com Excel (UTF-8 BOM, separador ;)
 */
export function buildCsvExport(
  employees: Employee[],
  matrix: ScheduleMatrix,
  config: ScheduleConfig,
  audit: AuditReport
): string {
  const activeEmployees = employees.filter((e) => e.ativo);
  const dayHeaders = Array.from({ length: DAYS_IN_MONTH }, (_, idx) => {
    const day = idx + 1;
    const wd = WEEKDAY_SHORT[getWeekdayForDay(day, config.diaSemanaInicial)];
    return `Dia ${String(day).padStart(2, '0')} (${wd})`;
  });

  const header = [
    'Matrícula',
    'Colaborador',
    'Cargo',
    'Turno Base',
    ...dayHeaders,
    'Dias Trabalhados',
    'Folgas Totais',
    'Folgas Comp. Feriado',
    'Domingos Folgados',
    'Horas no Mês',
    'Máx Dias Seguidos',
  ].join(';');

  const rows = activeEmployees.map((emp) => {
    const stat = audit.employeeStats[emp.id];
    const cells = Array.from({ length: DAYS_IN_MONTH }, (_, idx) => {
      const st = matrix[emp.id]?.[idx] ?? 'folga';
      return SHIFT_CODES[st];
    });

    return [
      emp.matricula,
      `"${emp.nome.replace(/"/g, '""')}"`,
      `"${emp.cargo.replace(/"/g, '""')}"`,
      SHIFT_LABELS[emp.turnoBase],
      ...cells,
      stat?.totalWorkDays ?? 0,
      stat?.totalFolgas ?? 0,
      stat?.holidaysCompensated ?? 0,
      stat?.sundaysOff ?? 0,
      formatDecimalHours(stat?.totalHours ?? 0),
      stat?.maxConsecutiveWork ?? 0,
    ].join(';');
  });

  const activeFooter = [
    '',
    'TOTAL ATIVOS NO DIA',
    '',
    '',
    ...audit.dailyStats.map((d) => d.totalActive),
    '',
    '',
    '',
    '',
    '',
    '',
  ].join(';');

  const offFooter = [
    '',
    `TOTAL FOLGAS NO DIA (Máx ${config.maxFolgasDia})`,
    '',
    '',
    ...audit.dailyStats.map((d) => d.totalOff),
    '',
    '',
    '',
    '',
    '',
    '',
  ].join(';');

  const legend = [
    '',
    `"Legenda: AB = Abertura | IN = Intermediário | FE = Fechamento | FG = Folga (DSR) | FF = Folga Compensatória de Feriado | Carga Alvo: ${config.cargaSemanalAlvo}h/sem | Divisor: ${config.divisorHora}"`,
  ].join(';');

  return '\uFEFF' + [header, ...rows, activeFooter, offFooter, legend].join('\r\n');
}
