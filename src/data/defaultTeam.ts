import { Employee, ScheduleConfig, ShiftType, WeeklyLoadTarget } from '../types/schedule';

const FIRST_NAMES = [
  'Ana', 'Bruno', 'Camila', 'Daniel', 'Eduarda', 'Felipe', 'Gabriela', 'Henrique',
  'Isabela', 'João', 'Karina', 'Lucas', 'Mariana', 'Natália', 'Otávio', 'Patrícia',
  'Rafael', 'Sabrina', 'Thiago', 'Vanessa', 'André', 'Beatriz', 'Caio', 'Débora',
  'Eduardo', 'Fernanda', 'Gustavo', 'Helena', 'Igor', 'Juliana', 'Leonardo', 'Larissa',
  'Marcelo', 'Nicole', 'Pedro', 'Priscila', 'Renato', 'Sofia', 'Vitor', 'Yasmin',
];

const LAST_NAMES = [
  'Silva', 'Santos', 'Oliveira', 'Souza', 'Rodrigues', 'Ferreira', 'Alves', 'Pereira',
  'Lima', 'Gomes', 'Costa', 'Ribeiro', 'Martins', 'Carvalho', 'Almeida', 'Lopes',
  'Soares', 'Fernandes', 'Vieira', 'Barbosa', 'Rocha', 'Dias', 'Nascimento', 'Mendes',
];

const ROLES_BY_INDEX = [
  'Líder de Turno',
  'Operador de Caixa',
  'Atendente Pleno',
  'Consultor de Atendimento',
  'Auxiliar de Operações',
  'Atendente Júnior',
  'Operador de Caixa',
  'Consultor de Atendimento',
  'Auxiliar de Operações',
  'Atendente Pleno',
];

export function createDefaultEmployees(): Employee[] {
  const shifts: ShiftType[] = ['abertura', 'intermediario', 'fechamento'];
  const employees: Employee[] = [];

  for (let s = 0; s < shifts.length; s++) {
    const shift = shifts[s];
    for (let i = 0; i < 20; i++) {
      const globalIdx = s * 20 + i;
      const firstName = FIRST_NAMES[globalIdx % FIRST_NAMES.length];
      const lastName1 = LAST_NAMES[(globalIdx * 3 + 1) % LAST_NAMES.length];
      const lastName2 = LAST_NAMES[(globalIdx * 5 + 7) % LAST_NAMES.length];
      const num = String(globalIdx + 1).padStart(3, '0');

      employees.push({
        id: `emp-${num}`,
        matricula: `COL-${num}`,
        nome: `${firstName} ${lastName1}${lastName1 !== lastName2 ? ` ${lastName2}` : ''}`,
        cargo: ROLES_BY_INDEX[i % ROLES_BY_INDEX.length],
        turnoBase: shift,
        ativo: true,
      });
    }
  }

  return employees;
}

export function getDefaultTurnosForLoad(load: WeeklyLoadTarget): Pick<ScheduleConfig, 'turnosSegSab' | 'turnosDomingo' | 'divisorHora'> {
  if (load === 40) {
    return {
      divisorHora: 200,
      turnosSegSab: {
        abertura: { inicio: '08:00', fim: '17:00', intervaloMin: 60, almocoInicio: '12:00' },
        intermediario: { inicio: '10:55', fim: '19:55', intervaloMin: 60, almocoInicio: '14:30' },
        fechamento: { inicio: '13:50', fim: '22:50', intervaloMin: 60, almocoInicio: '17:30' },
      },
      turnosDomingo: {
        abertura: { inicio: '08:00', fim: '17:00', intervaloMin: 60, almocoInicio: '12:00' },
        intermediario: { inicio: '09:00', fim: '18:00', intervaloMin: 60, almocoInicio: '13:00' },
        fechamento: { inicio: '10:00', fim: '19:00', intervaloMin: 60, almocoInicio: '14:00' },
      },
    };
  }

  if (load === 44) {
    return {
      divisorHora: 220,
      turnosSegSab: {
        abertura: { inicio: '08:00', fim: '17:48', intervaloMin: 60, almocoInicio: '12:00' },
        intermediario: { inicio: '10:31', fim: '20:19', intervaloMin: 60, almocoInicio: '14:30' },
        fechamento: { inicio: '13:02', fim: '22:50', intervaloMin: 60, almocoInicio: '17:30' },
      },
      turnosDomingo: {
        abertura: { inicio: '08:00', fim: '17:48', intervaloMin: 60, almocoInicio: '12:00' },
        intermediario: { inicio: '09:00', fim: '18:48', intervaloMin: 60, almocoInicio: '13:00' },
        fechamento: { inicio: '10:00', fim: '19:00', intervaloMin: 60, almocoInicio: '14:00' },
      },
    };
  }

  // Padrão 42h semanais (regra de transição EC nº 141/2026 vigente a partir de 16/12/2026)
  // Fechamento domingo às 10:00-19:00 garante 11h10 de interjornada após encerramento de sábado às 22:50 (Art. 66 CLT)
  return {
    divisorHora: 210,
    turnosSegSab: {
      abertura: { inicio: '08:00', fim: '17:24', intervaloMin: 60, almocoInicio: '12:00' },
      intermediario: { inicio: '10:43', fim: '20:07', intervaloMin: 60, almocoInicio: '14:30' },
      fechamento: { inicio: '13:26', fim: '22:50', intervaloMin: 60, almocoInicio: '17:30' },
    },
    turnosDomingo: {
      abertura: { inicio: '08:00', fim: '17:24', intervaloMin: 60, almocoInicio: '12:00' },
      intermediario: { inicio: '09:00', fim: '18:24', intervaloMin: 60, almocoInicio: '13:00' },
      fechamento: { inicio: '10:00', fim: '19:00', intervaloMin: 60, almocoInicio: '14:00' },
    },
  };
}

export function createDefaultConfig(): ScheduleConfig {
  const load: WeeklyLoadTarget = 42;
  const loadDefaults = getDefaultTurnosForLoad(load);

  return {
    empresaNome: 'Operação Unidade Central',
    tituloMes: 'Ciclo 30 Dias · Vigência 42h (EC 141/2026)',
    diaSemanaInicial: 1, // Segunda-feira
    cargaSemanalAlvo: load,
    divisorHora: loadDefaults.divisorHora,
    modoFolga: 'flexivel',
    maxFolgasDia: 20,
    minimoPorTurno: 12,
    maxDiasConsecutivos: 6,
    minFolgasMes: 8,
    feriados: [],
    turnosSegSab: loadDefaults.turnosSegSab,
    turnosDomingo: loadDefaults.turnosDomingo,
  };
}
