import fs from 'fs';
import path from 'path';
import PptxGenJS from 'pptxgenjs';

const COLORS = {
  bg: 'F8FAFC',
  white: 'FFFFFF',
  surfaceMuted: 'F1F5F9',
  border: 'E2E8F0',
  borderStrong: 'CBD5E1',
  ink: '0F172A',
  inkMuted: '475569',
  inkLight: '64748B',
  cobalt: '1D4ED8',
  cobaltLight: 'EFF6FF',
  cobaltBorder: 'BFDBFE',
  greenText: '166534',
  greenBg: 'ECFDF5',
  greenBorder: 'A7F3D0',
  amberText: '92400E',
  amberBg: 'FFFBEB',
  amberBorder: 'FCD34D',
  skyText: '0C4A6E',
  skyBg: 'F0F9FF',
  indigoText: '312E81',
  indigoBg: 'EEF2FF',
  slateDarkBg: '0F172A',
};

const FONT_SANS = 'Calibri';
const FONT_MONO = 'Consolas';

function addSlideHeader(
  slide: PptxGenJS.Slide,
  kicker: string,
  title: string,
  slideNumber: number,
  totalSlides: number
) {
  slide.background = { color: COLORS.bg };

  // Faixa discreta de acento no topo esquerdo
  slide.addShape('rect', {
    x: 0.65,
    y: 0.42,
    w: 0.9,
    h: 0.04,
    fill: { color: COLORS.cobalt },
    line: { color: COLORS.cobalt, width: 0 },
  });

  slide.addText(kicker, {
    x: 0.65,
    y: 0.52,
    w: 9.5,
    h: 0.28,
    fontFace: FONT_SANS,
    fontSize: 10,
    bold: true,
    color: COLORS.cobalt,
    charSpacing: 1.2,
    valign: 'middle',
  });

  slide.addText(title, {
    x: 0.65,
    y: 0.8,
    w: 11.8,
    h: 0.55,
    fontFace: FONT_SANS,
    fontSize: 22,
    bold: true,
    color: COLORS.ink,
    valign: 'middle',
  });

  // Linha divisória sutil no rodapé
  slide.addShape('line', {
    x: 0.65,
    y: 6.95,
    w: 12.03,
    h: 0,
    line: { color: COLORS.border, width: 0.75 },
  });

  slide.addText(
    'IA aplicada a problemas reais do cotidiano  ·  Caso Escala 5x2 (60 colaboradores)',
    {
      x: 0.65,
      y: 7.02,
      w: 9.5,
      h: 0.3,
      fontFace: FONT_SANS,
      fontSize: 9.5,
      color: COLORS.inkLight,
      valign: 'middle',
    }
  );

  slide.addText(`${slideNumber} / ${totalSlides}`, {
    x: 11.2,
    y: 7.02,
    w: 1.48,
    h: 0.3,
    fontFace: FONT_MONO,
    fontSize: 9.5,
    color: COLORS.inkMuted,
    align: 'right',
    valign: 'middle',
  });
}

function addCard(
  slide: PptxGenJS.Slide,
  x: number,
  y: number,
  w: number,
  h: number,
  fillColor = COLORS.white,
  borderColor = COLORS.border
) {
  slide.addShape('roundRect', {
    x,
    y,
    w,
    h,
    rectRadius: 0.06,
    fill: { color: fillColor },
    line: { color: borderColor, width: 1 },
  });
}

async function generatePresentation() {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE';
  pptx.author = 'Escala 5x2';
  pptx.subject = 'Exemplo de uso da IA para solucionar problemas reais do cotidiano';
  pptx.title = 'IA Aplicada ao Cotidiano — Caso Prático Escala 5x2';

  const TOTAL = 6;

  // =========================================================================
  // SLIDE 1 — CAPA EDITORIAL
  // =========================================================================
  const s1 = pptx.addSlide();
  s1.background = { color: COLORS.bg };

  s1.addShape('rect', {
    x: 0.65,
    y: 0.65,
    w: 1.2,
    h: 0.05,
    fill: { color: COLORS.cobalt },
    line: { color: COLORS.cobalt, width: 0 },
  });

  s1.addText('ESTUDO DE CASO PRÁTICO  ·  GESTÃO OPERACIONAL E RH', {
    x: 0.65,
    y: 0.82,
    w: 7.5,
    h: 0.3,
    fontFace: FONT_SANS,
    fontSize: 10.5,
    bold: true,
    color: COLORS.cobalt,
    charSpacing: 1.3,
  });

  s1.addText('Exemplo de uso da IA para solucionar problemas reais do cotidiano', {
    x: 0.65,
    y: 1.28,
    w: 7.35,
    h: 2.05,
    fontFace: FONT_SANS,
    fontSize: 34,
    bold: true,
    color: COLORS.ink,
    lineSpacingMultiple: 1.12,
    valign: 'top',
  });

  s1.addText(
    'Como transformamos o fechamento mensal da escala 5x2 de 60 colaboradores em uma ferramenta auditável, aderente à EC nº 141/2026 e à CLT.',
    {
      x: 0.65,
      y: 3.45,
      w: 7.2,
      h: 1.05,
      fontFace: FONT_SANS,
      fontSize: 15,
      color: COLORS.inkMuted,
      lineSpacingMultiple: 1.25,
      valign: 'top',
    }
  );

  const pillars = [
    {
      title: 'Demanda Real',
      body: '60 colaboradores em 3 turnos, operando 7 dias por semana em ciclo de 30 dias.',
    },
    {
      title: 'Base Legal Atual',
      body: 'EC nº 141/2026 (42h/sem), CLT (11h interjornada) e Lei nº 605/49 (feriados).',
    },
    {
      title: 'Ferramenta Pronta',
      body: 'Gerador determinístico com auditoria instantânea e exportação CSV/PDF.',
    },
  ];

  pillars.forEach((p, idx) => {
    const px = 0.65 + idx * 2.48;
    addCard(s1, px, 4.95, 2.34, 1.65);
    s1.addText(p.title, {
      x: px + 0.16,
      y: 5.1,
      w: 2.02,
      h: 0.3,
      fontFace: FONT_SANS,
      fontSize: 12,
      bold: true,
      color: COLORS.cobalt,
    });
    s1.addText(p.body, {
      x: px + 0.16,
      y: 5.44,
      w: 2.02,
      h: 1.02,
      fontFace: FONT_SANS,
      fontSize: 10.5,
      color: COLORS.inkMuted,
      lineSpacingMultiple: 1.2,
      valign: 'top',
    });
  });

  // Painel direito de ficha técnica executiva
  addCard(s1, 8.35, 0.82, 4.33, 5.78, COLORS.white, COLORS.borderStrong);
  s1.addText('Escala 5x2 — Resumo do Projeto', {
    x: 8.62,
    y: 1.05,
    w: 3.8,
    h: 0.35,
    fontFace: FONT_SANS,
    fontSize: 13.5,
    bold: true,
    color: COLORS.ink,
  });

  const summaryRows: PptxGenJS.TableRow[] = [
    [
      { text: 'Equipe', options: { bold: true, color: COLORS.inkMuted } },
      { text: '60 pessoas (20 / turno)', options: { fontFace: FONT_MONO, align: 'right' } },
    ],
    [
      { text: 'Seg a Sábado', options: { bold: true, color: COLORS.inkMuted } },
      { text: '08:00 às 22:50', options: { fontFace: FONT_MONO, align: 'right' } },
    ],
    [
      { text: 'Domingo', options: { bold: true, color: COLORS.inkMuted } },
      { text: '08:00 às 19:00', options: { fontFace: FONT_MONO, align: 'right' } },
    ],
    [
      { text: 'Teto de folgas', options: { bold: true, color: COLORS.inkMuted } },
      { text: 'Máx. 20 folgas / dia', options: { fontFace: FONT_MONO, align: 'right' } },
    ],
    [
      { text: 'Carga padrão', options: { bold: true, color: COLORS.inkMuted } },
      { text: '42h/sem · Divisor 210', options: { fontFace: FONT_MONO, align: 'right' } },
    ],
    [
      { text: 'Ciclo mensal', options: { bold: true, color: COLORS.inkMuted } },
      { text: '30 dias · 3 turnos', options: { fontFace: FONT_MONO, align: 'right' } },
    ],
    [
      { text: 'Conformidade', options: { bold: true, color: COLORS.inkMuted } },
      {
        text: '0 infrações na geração',
        options: { fontFace: FONT_MONO, bold: true, color: COLORS.greenText, align: 'right' },
      },
    ],
  ];

  s1.addTable(summaryRows, {
    x: 8.62,
    y: 1.55,
    w: 3.79,
    rowH: 0.64,
    fontFace: FONT_SANS,
    fontSize: 10.5,
    color: COLORS.ink,
    valign: 'middle',
    border: { type: 'solid', pt: 0.5, color: COLORS.border },
    fill: { color: COLORS.white },
    margin: [4, 6, 4, 6],
  });

  s1.addText('1 / 6', {
    x: 11.2,
    y: 7.02,
    w: 1.48,
    h: 0.3,
    fontFace: FONT_MONO,
    fontSize: 9.5,
    color: COLORS.inkMuted,
    align: 'right',
  });

  // =========================================================================
  // SLIDE 2 — O PROBLEMA REAL DO COTIDIANO
  // =========================================================================
  const s2 = pptx.addSlide();
  addSlideHeader(
    s2,
    '01 · O PROBLEMA REAL',
    'Por que montar uma escala 5x2 manualmente gera risco e retrabalho',
    2,
    TOTAL
  );

  // Coluna esquerda: Restrições da operação
  addCard(s2, 0.65, 1.55, 5.85, 5.15);
  s2.addText('Restrições Operacionais da Empresa', {
    x: 0.9,
    y: 1.75,
    w: 5.35,
    h: 0.35,
    fontFace: FONT_SANS,
    fontSize: 13.5,
    bold: true,
    color: COLORS.ink,
  });

  const opConstraints = [
    {
      k: '60 colaboradores em 3 turnos',
      v: 'Abertura, Intermediário e Fechamento precisam cobrir os horários de pico sem lacunas.',
    },
    {
      k: 'Operação 7 dias por semana',
      v: 'Segunda a Sábado das 08:00 às 22:50 e Domingos das 08:00 às 19:00 em ciclo de 30 dias.',
    },
    {
      k: 'Máximo de 20 folgas por dia',
      v: 'A empresa exige pelo menos 40 colaboradores ativos por dia para manter o atendimento.',
    },
    {
      k: 'Rodízio justo de descansos',
      v: 'Distribuir folgas entre todos os turnos sem sobrecarregar nenhum grupo aos domingos.',
    },
  ];

  opConstraints.forEach((item, idx) => {
    const ry = 2.25 + idx * 1.07;
    addCard(s2, 0.9, ry, 5.35, 0.93, COLORS.surfaceMuted, COLORS.border);
    s2.addText(item.k, {
      x: 1.08,
      y: ry + 0.1,
      w: 5.0,
      h: 0.28,
      fontFace: FONT_SANS,
      fontSize: 11.5,
      bold: true,
      color: COLORS.ink,
    });
    s2.addText(item.v, {
      x: 1.08,
      y: ry + 0.38,
      w: 5.0,
      h: 0.48,
      fontFace: FONT_SANS,
      fontSize: 10,
      color: COLORS.inkMuted,
      lineSpacingMultiple: 1.15,
    });
  });

  // Coluna direita: Exigências legais
  addCard(s2, 6.83, 1.55, 5.85, 5.15);
  s2.addText('Exigências Legais Simultâneas (2026)', {
    x: 7.08,
    y: 1.75,
    w: 5.35,
    h: 0.35,
    fontFace: FONT_SANS,
    fontSize: 13.5,
    bold: true,
    color: COLORS.cobalt,
  });

  const legalConstraints = [
    {
      k: 'EC nº 141/2026 — Transição para 42h/sem',
      v: 'Redução de 44h para 42h a partir de dez/2026 (divisor 210), sem redução salarial.',
    },
    {
      k: 'Média de 2 folgas/sem e máx. 6 dias seguidos',
      v: 'Folgas flexíveis exigem ao menos 8 DSRs no mês de 30 dias e zero jornadas de 7+ dias.',
    },
    {
      k: 'Interjornada 11h e Adicional Noturno',
      v: 'Mínimo de 11h entre turnos (Art. 66 CLT) e cômputo noturno entre 22h00 e 22h50 (Art. 73).',
    },
    {
      k: 'Feriados e Intervalos (Lei 605/49 e CLT)',
      v: 'Intrajornada de 1h obrigatória; feriado trabalhado exige folga compensatória ou dobra.',
    },
  ];

  legalConstraints.forEach((item, idx) => {
    const ry = 2.25 + idx * 1.07;
    addCard(s2, 7.08, ry, 5.35, 0.93, COLORS.cobaltLight, COLORS.cobaltBorder);
    s2.addText(item.k, {
      x: 7.26,
      y: ry + 0.1,
      w: 5.0,
      h: 0.28,
      fontFace: FONT_SANS,
      fontSize: 11.5,
      bold: true,
      color: COLORS.ink,
    });
    s2.addText(item.v, {
      x: 7.26,
      y: ry + 0.38,
      w: 5.0,
      h: 0.48,
      fontFace: FONT_SANS,
      fontSize: 10,
      color: COLORS.inkMuted,
      lineSpacingMultiple: 1.15,
    });
  });

  // =========================================================================
  // SLIDE 3 — PROCESSO DE CRIAÇÃO CONDUZIDO COM IA
  // =========================================================================
  const s3 = pptx.addSlide();
  addSlideHeader(
    s3,
    '02 · PROCESSO DE CRIAÇÃO',
    'Como a IA foi conduzida da pesquisa jurídica até a entrega funcional',
    3,
    TOTAL
  );

  const steps = [
    {
      num: '01',
      title: 'Pesquisa Legal Atualizada',
      desc: 'Levantamento na internet das regras vigentes em 2026: EC nº 141, Decreto 13.173, Portarias MTE, CLT e Lei 605/49.',
      outcome: 'Critérios objetivos mapeados antes de criar o sistema.',
    },
    {
      num: '02',
      title: 'Alinhamento de Premissas',
      desc: 'Entrevista rápida definiu 42h/sem, equipe igualitária (20/20/20), folgas flexíveis e uso local com saída CSV/PDF.',
      outcome: 'Produto enxuto e aderente à rotina real do RH.',
    },
    {
      num: '03',
      title: 'Motor + Auditoria Viva',
      desc: 'Construção do algoritmo determinístico 5x2 e de um verificador automático para 7 regras trabalhistas e operacionais.',
      outcome: 'Escala válida gerada em menos de 1 segundo.',
    },
    {
      num: '04',
      title: 'Iteração por Conversa',
      desc: 'Ajuste direto para funcionamento até 22h50/19h e inclusão da opção manual de Folga Compensatória de Feriado (FF).',
      outcome: 'Adaptação imediata sem depender de ciclos longos.',
    },
  ];

  steps.forEach((st, idx) => {
    const sx = 0.65 + idx * 3.07;
    addCard(s3, sx, 1.6, 2.82, 4.0);

    s3.addText(st.num, {
      x: sx + 0.2,
      y: 1.78,
      w: 0.7,
      h: 0.4,
      fontFace: FONT_MONO,
      fontSize: 18,
      bold: true,
      color: COLORS.cobalt,
    });

    s3.addText(st.title, {
      x: sx + 0.2,
      y: 2.22,
      w: 2.42,
      h: 0.52,
      fontFace: FONT_SANS,
      fontSize: 13,
      bold: true,
      color: COLORS.ink,
      valign: 'top',
    });

    s3.addShape('line', {
      x: sx + 0.2,
      y: 2.8,
      w: 2.42,
      h: 0,
      line: { color: COLORS.border, width: 0.75 },
    });

    s3.addText(st.desc, {
      x: sx + 0.2,
      y: 2.94,
      w: 2.42,
      h: 1.55,
      fontFace: FONT_SANS,
      fontSize: 10.5,
      color: COLORS.inkMuted,
      lineSpacingMultiple: 1.22,
      valign: 'top',
    });

    addCard(s3, sx + 0.2, 4.65, 2.42, 0.76, COLORS.surfaceMuted, COLORS.border);
    s3.addText(st.outcome, {
      x: sx + 0.3,
      y: 4.72,
      w: 2.22,
      h: 0.62,
      fontFace: FONT_SANS,
      fontSize: 9.5,
      bold: true,
      color: COLORS.ink,
      valign: 'middle',
    });
  });

  // Destaque inferior de inteligência aplicada
  addCard(s3, 0.65, 5.82, 12.03, 0.92, COLORS.cobaltLight, COLORS.cobaltBorder);
  s3.addText('Ganho prático da análise assistida por IA:', {
    x: 0.88,
    y: 5.92,
    w: 11.55,
    h: 0.26,
    fontFace: FONT_SANS,
    fontSize: 10.5,
    bold: true,
    color: COLORS.cobalt,
  });
  s3.addText(
    'Ao estender o fechamento de segunda a sábado para 22:50, a verificação detectou que iniciar o turno domingo às 09:36 deixaria apenas 10h46 de intervalo — violando as 11h mínimas do Art. 66 da CLT. O horário dominical do fechamento foi ajustado para 10:00–19:00 (11h10 de descanso).',
    {
      x: 0.88,
      y: 6.18,
      w: 11.55,
      h: 0.48,
      fontFace: FONT_SANS,
      fontSize: 10,
      color: COLORS.ink,
      lineSpacingMultiple: 1.15,
    }
  );

  // =========================================================================
  // SLIDE 4 — A SOLUÇÃO NA PRÁTICA (PREVIEW DA FERRAMENTA)
  // =========================================================================
  const s4 = pptx.addSlide();
  addSlideHeader(
    s4,
    '03 · FERRAMENTA ENTREGUE',
    'Escala 5x2 na prática: matriz editável, cobertura horária e auditoria',
    4,
    TOTAL
  );

  // Quadro esquerdo com amostra da matriz 60x30
  addCard(s4, 0.65, 1.55, 7.55, 5.15);
  s4.addText('Amostra da Matriz Mensal (60 colaboradores × 30 dias)', {
    x: 0.88,
    y: 1.72,
    w: 7.1,
    h: 0.32,
    fontFace: FONT_SANS,
    fontSize: 12.5,
    bold: true,
    color: COLORS.ink,
  });
  s4.addText(
    'AB: Abertura (08:00–17:24)  ·  IN: Intermediário (10:43–20:07)  ·  FE: Fechamento (13:26–22:50)  ·  FG: Folga DSR  ·  FF: Comp. Feriado',
    {
      x: 0.88,
      y: 2.04,
      w: 7.1,
      h: 0.24,
      fontFace: FONT_SANS,
      fontSize: 8.8,
      color: COLORS.inkMuted,
    }
  );

  const cellStyle = (code: string): PptxGenJS.TableCell => {
    const map: Record<string, { fill: string; color: string }> = {
      AB: { fill: COLORS.skyBg, color: COLORS.skyText },
      IN: { fill: COLORS.indigoBg, color: COLORS.indigoText },
      FE: { fill: COLORS.surfaceMuted, color: COLORS.ink },
      FG: { fill: COLORS.greenBg, color: COLORS.greenText },
      FF: { fill: COLORS.amberBg, color: COLORS.amberText },
    };
    const st = map[code] ?? { fill: COLORS.white, color: COLORS.ink };
    return {
      text: code,
      options: {
        fill: { color: st.fill },
        color: st.color,
        bold: true,
        fontFace: FONT_MONO,
        fontSize: 9.5,
        align: 'center',
      },
    };
  };

  const sampleMatrixRows: PptxGenJS.TableRow[] = [
    [
      { text: 'Colaborador', options: { bold: true, fill: { color: COLORS.surfaceMuted } } },
      { text: 'D1\nSeg', options: { bold: true, align: 'center', fill: { color: COLORS.surfaceMuted } } },
      { text: 'D2\nTer', options: { bold: true, align: 'center', fill: { color: COLORS.surfaceMuted } } },
      { text: 'D3\nQua', options: { bold: true, align: 'center', fill: { color: COLORS.surfaceMuted } } },
      { text: 'D4\nQui', options: { bold: true, align: 'center', fill: { color: COLORS.surfaceMuted } } },
      { text: 'D5\nSex', options: { bold: true, align: 'center', fill: { color: COLORS.surfaceMuted } } },
      { text: 'D6\nSáb', options: { bold: true, align: 'center', fill: { color: COLORS.surfaceMuted } } },
      { text: 'D7\nDom', options: { bold: true, align: 'center', color: COLORS.cobalt, fill: { color: COLORS.surfaceMuted } } },
      { text: 'Horas\nSem.', options: { bold: true, align: 'right', fill: { color: COLORS.surfaceMuted } } },
    ],
    [
      { text: 'Ana Silva · COL-001' },
      cellStyle('FG'),
      cellStyle('AB'),
      cellStyle('AB'),
      cellStyle('FG'),
      cellStyle('AB'),
      cellStyle('AB'),
      cellStyle('AB'),
      { text: '42h00', options: { fontFace: FONT_MONO, align: 'right' } },
    ],
    [
      { text: 'Bruno Costa · COL-004' },
      cellStyle('AB'),
      cellStyle('FG'),
      cellStyle('AB'),
      cellStyle('AB'),
      cellStyle('FG'),
      cellStyle('AB'),
      cellStyle('AB'),
      { text: '42h00', options: { fontFace: FONT_MONO, align: 'right' } },
    ],
    [
      { text: 'Camila Rocha · COL-021' },
      cellStyle('IN'),
      cellStyle('IN'),
      cellStyle('FG'),
      cellStyle('IN'),
      cellStyle('IN'),
      cellStyle('FG'),
      cellStyle('IN'),
      { text: '42h00', options: { fontFace: FONT_MONO, align: 'right' } },
    ],
    [
      { text: 'Daniel Alves · COL-028' },
      cellStyle('IN'),
      cellStyle('IN'),
      cellStyle('FF'),
      cellStyle('FG'),
      cellStyle('IN'),
      cellStyle('IN'),
      cellStyle('FG'),
      { text: '33h36', options: { fontFace: FONT_MONO, align: 'right' } },
    ],
    [
      { text: 'Eduarda Lima · COL-041' },
      cellStyle('FG'),
      cellStyle('FE'),
      cellStyle('FE'),
      cellStyle('FG'),
      cellStyle('FE'),
      cellStyle('FE'),
      cellStyle('FE'),
      { text: '41h36', options: { fontFace: FONT_MONO, align: 'right' } },
    ],
    [
      { text: 'Felipe Souza · COL-049' },
      cellStyle('FE'),
      cellStyle('FE'),
      cellStyle('FE'),
      cellStyle('FG'),
      cellStyle('FE'),
      cellStyle('FE'),
      cellStyle('FG'),
      { text: '42h00', options: { fontFace: FONT_MONO, align: 'right' } },
    ],
    [
      { text: 'Folgas / Dia (Equipe 60)', options: { bold: true, fill: { color: COLORS.greenBg }, color: COLORS.greenText } },
      { text: '18', options: { bold: true, fontFace: FONT_MONO, align: 'center', fill: { color: COLORS.greenBg }, color: COLORS.greenText } },
      { text: '17', options: { bold: true, fontFace: FONT_MONO, align: 'center', fill: { color: COLORS.greenBg }, color: COLORS.greenText } },
      { text: '18', options: { bold: true, fontFace: FONT_MONO, align: 'center', fill: { color: COLORS.greenBg }, color: COLORS.greenText } },
      { text: '17', options: { bold: true, fontFace: FONT_MONO, align: 'center', fill: { color: COLORS.greenBg }, color: COLORS.greenText } },
      { text: '18', options: { bold: true, fontFace: FONT_MONO, align: 'center', fill: { color: COLORS.greenBg }, color: COLORS.greenText } },
      { text: '17', options: { bold: true, fontFace: FONT_MONO, align: 'center', fill: { color: COLORS.greenBg }, color: COLORS.greenText } },
      { text: '18', options: { bold: true, fontFace: FONT_MONO, align: 'center', fill: { color: COLORS.greenBg }, color: COLORS.greenText } },
      { text: '≤ 20', options: { bold: true, fontFace: FONT_MONO, align: 'right', fill: { color: COLORS.greenBg }, color: COLORS.greenText } },
    ],
  ];

  s4.addTable(sampleMatrixRows, {
    x: 0.88,
    y: 2.38,
    w: 7.1,
    colW: [1.95, 0.62, 0.62, 0.62, 0.62, 0.62, 0.62, 0.62, 0.81],
    rowH: [0.46, 0.48, 0.48, 0.48, 0.48, 0.48, 0.48, 0.48],
    fontFace: FONT_SANS,
    fontSize: 9.5,
    color: COLORS.ink,
    valign: 'middle',
    border: { type: 'solid', pt: 0.5, color: COLORS.border },
    margin: [3, 4, 3, 4],
  });

  // Coluna direita: 4 módulos funcionais
  const modules = [
    {
      title: '1. Ajuste Manual Assistido',
      desc: 'Clique em qualquer célula para trocar turno, DSR (FG) ou Folga Comp. Feriado (FF) com aviso imediato.',
    },
    {
      title: '2. Cobertura Horária (08h–22h50)',
      desc: 'Mostra quantos colaboradores estão em posto hora a hora, descontando o intervalo intrajornada de 1h.',
    },
    {
      title: '3. Auditoria Legal Clicável',
      desc: 'Lista infrações ou alertas com referência jurídica e leva o gestor direto para a célula que precisa ajuste.',
    },
    {
      title: '4. Salvamento Local e Exportação',
      desc: 'Guarda cenários no navegador e exporta planilha CSV (Excel) ou impressão em PDF paisagem.',
    },
  ];

  modules.forEach((m, idx) => {
    const my = 1.55 + idx * 1.32;
    addCard(s4, 8.45, my, 4.23, 1.18);
    s4.addText(m.title, {
      x: 8.65,
      y: my + 0.14,
      w: 3.83,
      h: 0.28,
      fontFace: FONT_SANS,
      fontSize: 11.5,
      bold: true,
      color: COLORS.cobalt,
    });
    s4.addText(m.desc, {
      x: 8.65,
      y: my + 0.44,
      w: 3.83,
      h: 0.64,
      fontFace: FONT_SANS,
      fontSize: 10,
      color: COLORS.inkMuted,
      lineSpacingMultiple: 1.18,
    });
  });

  // =========================================================================
  // SLIDE 5 — RESULTADOS OBTIDOS E GANHOS QUANTITATIVOS
  // =========================================================================
  const s5 = pptx.addSlide();
  addSlideHeader(
    s5,
    '04 · RESULTADOS COMPROVADOS',
    'Impacto direto na segurança jurídica e no tempo da gestão',
    5,
    TOTAL
  );

  const kpis = [
    {
      metric: '0',
      label: 'Infrações na geração automática',
      sub: 'EC 141/2026 e CLT atendidas',
      accent: COLORS.greenText,
    },
    {
      metric: '17–18',
      label: 'Folgas por dia (teto: 20)',
      sub: '42 a 43 colaboradores ativos/dia',
      accent: COLORS.cobalt,
    },
    {
      metric: '4 dias',
      label: 'Máximo consecutivo trabalhado',
      sub: 'Margem segura abaixo do teto de 6',
      accent: COLORS.ink,
    },
    {
      metric: '11h10',
      label: 'Interjornada Sáb → Dom preservada',
      sub: 'Acima das 11h mínimas (Art. 66)',
      accent: COLORS.cobalt,
    },
  ];

  kpis.forEach((k, idx) => {
    const kx = 0.65 + idx * 3.07;
    addCard(s5, kx, 1.55, 2.82, 1.68);
    s5.addText(k.metric, {
      x: kx + 0.2,
      y: 1.7,
      w: 2.42,
      h: 0.62,
      fontFace: FONT_MONO,
      fontSize: 28,
      bold: true,
      color: k.accent,
    });
    s5.addText(k.label, {
      x: kx + 0.2,
      y: 2.36,
      w: 2.42,
      h: 0.42,
      fontFace: FONT_SANS,
      fontSize: 11,
      bold: true,
      color: COLORS.ink,
    });
    s5.addText(k.sub, {
      x: kx + 0.2,
      y: 2.8,
      w: 2.42,
      h: 0.3,
      fontFace: FONT_SANS,
      fontSize: 9.5,
      color: COLORS.inkMuted,
    });
  });

  // Tabela comparativa Antes x Depois
  addCard(s5, 0.65, 3.45, 12.03, 3.25);
  const compareRows: PptxGenJS.TableRow[] = [
    [
      {
        text: 'Critério Operacional / Legal',
        options: { bold: true, fill: { color: COLORS.surfaceMuted }, color: COLORS.ink },
      },
      {
        text: 'Planilha Manual Tradicional',
        options: { bold: true, fill: { color: COLORS.surfaceMuted }, color: COLORS.inkMuted },
      },
      {
        text: 'Ferramenta Escala 5x2 (Criada com IA)',
        options: { bold: true, fill: { color: COLORS.cobaltLight }, color: COLORS.cobalt },
      },
    ],
    [
      { text: 'Fechamento mensal (60 × 30)', options: { bold: true } },
      { text: 'Horas ou dias de ajustes por tentativa e erro', options: { color: COLORS.inkMuted } },
      { text: 'Geração equilibrada em menos de 1 segundo', options: { color: COLORS.ink } },
    ],
    [
      { text: 'Sequência máxima de trabalho', options: { bold: true } },
      { text: 'Risco recorrente de 7+ dias seguidos na virada semanal', options: { color: COLORS.inkMuted } },
      { text: 'Máximo de 4 dias na geração e bloqueio acima de 6', options: { color: COLORS.ink } },
    ],
    [
      { text: 'Interjornada e Súmula 110 TST', options: { bold: true } },
      { text: 'Conferência inviável manualmente em trocas de turno', options: { color: COLORS.inkMuted } },
      { text: 'Cálculo automático entre turnos (≥ 11h e ≥ 35h no DSR)', options: { color: COLORS.ink } },
    ],
    [
      { text: 'Domingos e Feriados (Lei 605/49)', options: { bold: true } },
      { text: 'Controles paralelos sujeitos a pagamento em dobro', options: { color: COLORS.inkMuted } },
      { text: '100% com folga dominical + compensação explícita (FF)', options: { color: COLORS.ink } },
    ],
    [
      { text: 'Transição da EC nº 141/2026', options: { bold: true } },
      { text: 'Reconstrução manual de fórmulas e divisores', options: { color: COLORS.inkMuted } },
      { text: 'Seletor direto para 42h (div. 210), 40h (200) ou 44h (220)', options: { color: COLORS.ink } },
    ],
  ];

  s5.addTable(compareRows, {
    x: 0.85,
    y: 3.62,
    w: 11.63,
    colW: [3.15, 4.1, 4.38],
    rowH: [0.46, 0.48, 0.48, 0.48, 0.48, 0.48],
    fontFace: FONT_SANS,
    fontSize: 10,
    color: COLORS.ink,
    valign: 'middle',
    border: { type: 'solid', pt: 0.5, color: COLORS.border },
    margin: [4, 8, 4, 8],
  });

  // =========================================================================
  // SLIDE 6 — LIÇÕES PRÁTICAS E ENCERRAMENTO
  // =========================================================================
  const s6 = pptx.addSlide();
  addSlideHeader(
    s6,
    '05 · LIÇÕES PRÁTICAS',
    'O que este projeto ensina sobre usar IA no cotidiano das empresas',
    6,
    TOTAL
  );

  const lessons = [
    {
      num: '01',
      title: 'Regra clara gera solução confiável',
      body: 'Quando alimentada com legislação real e metas numéricas exatas (60 pessoas, 3 turnos, máx. 20 folgas/dia), a IA entrega ferramentas precisas em vez de respostas genéricas.',
    },
    {
      num: '02',
      title: 'Alinhamento prévio evita retrabalho',
      body: 'Responder poucas perguntas estratégicas antes de construir definiu a carga de 42h, o equilíbrio 20/20/20 e a exportação em CSV/PDF — gerando valor já na primeira entrega.',
    },
    {
      num: '03',
      title: 'Iteração rápida acompanha o negócio',
      body: 'Mudanças operacionais reais, como ajustar o fechamento para 22:50/19:00 ou criar a Folga Compensatória de Feriado (FF), são incorporadas em minutos mantendo conformidade.',
    },
  ];

  lessons.forEach((ls, idx) => {
    const ly = 1.6 + idx * 1.72;
    addCard(s6, 0.65, ly, 7.5, 1.52);
    s6.addText(ls.num, {
      x: 0.88,
      y: ly + 0.2,
      w: 0.55,
      h: 0.45,
      fontFace: FONT_MONO,
      fontSize: 18,
      bold: true,
      color: COLORS.cobalt,
    });
    s6.addText(ls.title, {
      x: 1.52,
      y: ly + 0.18,
      w: 6.4,
      h: 0.34,
      fontFace: FONT_SANS,
      fontSize: 13.5,
      bold: true,
      color: COLORS.ink,
    });
    s6.addText(ls.body, {
      x: 1.52,
      y: ly + 0.56,
      w: 6.4,
      h: 0.8,
      fontFace: FONT_SANS,
      fontSize: 10.5,
      color: COLORS.inkMuted,
      lineSpacingMultiple: 1.22,
      valign: 'top',
    });
  });

  // Painel direito escuro de fechamento executivo
  addCard(s6, 8.42, 1.6, 4.26, 4.96, COLORS.slateDarkBg, COLORS.slateDarkBg);
  s6.addText('SÍNTESE EXECUTIVA', {
    x: 8.72,
    y: 1.9,
    w: 3.66,
    h: 0.28,
    fontFace: FONT_SANS,
    fontSize: 10,
    bold: true,
    color: '93C5FD',
    charSpacing: 1.2,
  });

  s6.addText(
    '“A inteligência artificial não substitui o critério do gestor — ela elimina o trabalho repetitivo e torna visíveis os riscos que antes passavam despercebidos.”',
    {
      x: 8.72,
      y: 2.35,
      w: 3.66,
      h: 2.15,
      fontFace: FONT_SANS,
      fontSize: 16,
      color: COLORS.white,
      lineSpacingMultiple: 1.28,
      valign: 'top',
    }
  );

  s6.addShape('line', {
    x: 8.72,
    y: 4.78,
    w: 3.66,
    h: 0,
    line: { color: '334155', width: 0.75 },
  });

  s6.addText('Ferramenta Escala 5x2', {
    x: 8.72,
    y: 5.02,
    w: 3.66,
    h: 0.32,
    fontFace: FONT_SANS,
    fontSize: 13,
    bold: true,
    color: COLORS.white,
  });

  s6.addText(
    '60 colaboradores  ·  3 turnos  ·  30 dias\nSeg–Sáb 08h–22h50  ·  Dom 08h–19h\nEC nº 141/2026  ·  CLT  ·  Exportação CSV e PDF',
    {
      x: 8.72,
      y: 5.4,
      w: 3.66,
      h: 0.9,
      fontFace: FONT_SANS,
      fontSize: 10.5,
      color: 'CBD5E1',
      lineSpacingMultiple: 1.35,
    }
  );

  const outDir = path.resolve(process.cwd(), 'public');
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }
  const outPath = path.join(outDir, 'apresentacao-escala-5x2-ia.pptx');
  await pptx.writeFile({ fileName: outPath });
  console.log(`Apresentação gerada com sucesso em: ${outPath}`);
}

generatePresentation().catch((err) => {
  console.error('Erro ao gerar apresentação:', err);
  process.exit(1);
});
