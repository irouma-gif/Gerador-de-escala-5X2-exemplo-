export type ShiftType = 'abertura' | 'intermediario' | 'fechamento';
export type CellStatus = ShiftType | 'folga' | 'folga_feriado';
export type WeeklyLoadTarget = 42 | 40 | 44;
export type RestAllocationMode = 'flexivel' | 'consecutivo';

export interface ShiftWindow {
  inicio: string; // HH:mm
  fim: string; // HH:mm
  intervaloMin: number;
  almocoInicio: string; // HH:mm (início da janela principal de refeição para cálculo de cobertura)
}

export interface ScheduleConfig {
  empresaNome: string;
  tituloMes: string;
  diaSemanaInicial: number; // 0 = Dom, 1 = Seg, ..., 6 = Sab
  cargaSemanalAlvo: WeeklyLoadTarget;
  divisorHora: number;
  modoFolga: RestAllocationMode;
  maxFolgasDia: number;
  minimoPorTurno: number;
  maxDiasConsecutivos: number;
  minFolgasMes: number;
  feriados: number[]; // dias do mês (1..30)
  turnosSegSab: Record<ShiftType, ShiftWindow>;
  turnosDomingo: Record<ShiftType, ShiftWindow>;
}

export interface Employee {
  id: string;
  matricula: string;
  nome: string;
  cargo: string;
  turnoBase: ShiftType;
  ativo: boolean;
}

export type ScheduleMatrix = Record<string, CellStatus[]>; // employeeId -> array[30]

export interface DailyStat {
  day: number;
  weekday: number;
  weekdayLabel: string;
  isSunday: boolean;
  isHoliday: boolean;
  totalActive: number;
  totalOff: number;
  byShift: Record<ShiftType, number>;
  exceedsMaxOff: boolean;
  belowMinShift: boolean;
}

export interface EmployeeStat {
  employeeId: string;
  totalWorkDays: number;
  totalFolgas: number;
  totalHours: number;
  sundaysWorked: number;
  sundaysOff: number;
  holidaysWorked: number;
  holidaysCompensated: number;
  maxConsecutiveWork: number;
  weeklyHours: number[];
  weeklyFolgas: number[];
  hasErrors: boolean;
  hasWarnings: boolean;
}

export type AuditSeverity = 'error' | 'warning';

export interface AuditIssue {
  id: string;
  severity: AuditSeverity;
  ruleCode: string;
  ruleTitle: string;
  legalRef: string;
  employeeId?: string;
  employeeName?: string;
  day?: number;
  message: string;
}

export interface AuditReport {
  dailyStats: DailyStat[];
  employeeStats: Record<string, EmployeeStat>;
  issues: AuditIssue[];
  errorCount: number;
  warningCount: number;
  isCompliant: boolean;
  avgFolgasPerDay: number;
  maxFolgasObserved: number;
  minActiveObserved: number;
}

export interface HourlyCoverageSlot {
  hour: number;
  label: string;
  abertura: number;
  intermediario: number;
  fechamento: number;
  emIntervalo: number;
  totalPresente: number;
  isOpen: boolean;
}

export interface SavedScenario {
  id: string;
  nome: string;
  savedAt: string;
  config: ScheduleConfig;
  employees: Employee[];
  matrix: ScheduleMatrix;
}
