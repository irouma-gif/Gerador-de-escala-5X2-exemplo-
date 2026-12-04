# Escala 5x2 — Gerador e Auditor de Jornada Trabalhista

Aplicação web operacional para geração, ajuste manual, auditoria trabalhista e exportação de escalas mensais de **30 dias** no regime **5x2** para uma equipe de **60 colaboradores** distribuídos em **3 turnos**, em conformidade com a legislação brasileira vigente (**EC nº 141/2026**, **Decreto nº 13.173/2026**, **CLT** e **Lei nº 605/1949**).

O repositório inclui ainda uma apresentação executiva editável em PowerPoint (`.pptx`) demonstrando o processo de construção da solução com inteligência artificial aplicada a problemas reais do cotidiano.

---

## Principais Funcionalidades

- **Gerador Determinístico de Escala (60 × 30)**:
  - Distribui igualmente os **60 colaboradores** entre os 3 turnos (**20 na Abertura, 20 no Intermediário e 20 no Fechamento**).
  - Garante no máximo **20 funcionários de folga por dia** (mantendo ao menos 40 ativos diariamente) em um ciclo contínuo de **30 dias**.
  - Aplica por padrão a jornada semanal de **42 horas** (divisor **210**, regra de transição da EC nº 141/2026), com opção de alternar para **40h** (divisor **200**) ou **44h** (divisor **220**).
  - Assegura média mínima de **2 folgas por semana**, sequência máxima dentro do limite legal (4 dias na geração padrão, teto de 6 dias) e rodízio dominical para toda a equipe.

- **Matriz Mensal com Ajuste Manual Assistido**:
  - Grade interativa `60 × 30` com coluna de colaboradores fixada, busca instantânea e filtros por turno ou alertas.
  - Edição célula a célula para alternar entre **Abertura (`AB`)**, **Intermediário (`IN`)**, **Fechamento (`FE`)**, **Folga DSR (`FG`)** e **Folga Compensatória de Feriado (`FF`)**, além de modo de alternância rápida.
  - Rodapé fixo com contagem diária de folgas (comparada ao teto de 20) e colaboradores ativos por dia.

- **Cobertura por Faixa Horária**:
  - Visualização hora a hora do funcionamento de **Segunda a Sábado (`08:00 – 22:50`)** e **Domingos (`08:00 – 19:00`)**, descontando as janelas de intervalo intrajornada de 1 hora.
  - Gráfico diário dos 30 dias destacando o volume de folgas em relação ao teto operacional.

- **Auditoria Trabalhista em Tempo Real**:
  - Verifica continuamente 7 critérios legais e operacionais:
    1. Teto diário de folgas (`<= 20`) e cobertura mínima por turno;
    2. Carga semanal alvo (`42h` / `40h` / `44h`) e teto absoluto de `10h/dia` (CLT, Art. 59);
    3. Intervalo intrajornada mínimo de `1h` para jornadas acima de `6h` (CLT, Art. 71);
    4. Intervalo interjornada mínimo de `11h` entre jornadas consecutivas (CLT, Art. 66) — incluindo proteção automática entre o fechamento de sábado (`22:50`) e a abertura do turno de fechamento aos domingos (`10:00–19:00`, garantindo `11h10` de descanso);
    5. Pausa mínima de `35h` quando há folga intermediária entre turnos (Súmula 110 TST);
    6. Máximo de `6` dias consecutivos trabalhados e média semanal de 2 DSRs (EC nº 141/2026 e Portaria MTE nº 2.041/2026);
    7. Controle de domingos, adicional noturno pós-`22:00` (CLT, Art. 73) e feriados trabalhados vs. compensados com `FF` (Lei nº 605/1949, Art. 9º).
  - Clicar em qualquer ocorrência direciona o foco exatamente para o colaborador e o dia na matriz.

- **Gestão da Equipe, Parâmetros, Cenários e Exportação**:
  - Edição dos 60 colaboradores (nome, matrícula, cargo, turno base e status ativo) e rebalanceamento `20/20/20`.
  - Marcação de feriados no ciclo de 30 dias e ajuste dos horários dos turnos.
  - Persistência automática local no navegador (`localStorage`) com salvamento e carregamento de cenários nomeados.
  - Exportação para **CSV** (UTF-8 com BOM e separador `;`, pronto para Excel) e **Impressão / PDF** em paisagem, além de download direto da apresentação em PowerPoint (`.pptx`).

---

## Grade Horária Padrão (Regime 42h Semanais)

Jornada líquida diária padrão de **8h24min** + **1h00** de intervalo intrajornada (`9h24min` de permanência total), exceto ajuste dominical do fechamento para preservação da interjornada legal:

| Turno | Segunda a Sábado (`08:00 – 22:50`) | Domingo (`08:00 – 19:00`) |
| :--- | :--- | :--- |
| **Abertura (`AB`)** | `08:00 – 17:24` | `08:00 – 17:24` |
| **Intermediário (`IN`)** | `10:43 – 20:07` | `09:00 – 18:24` |
| **Fechamento (`FE`)** | `13:26 – 22:50` *(inclui período noturno pós-22h)* | `10:00 – 19:00` *(garante 11h10 após sábado)* |

---

## Stack Tecnológica

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide React
- **Motor de Regras e Auditoria**: TypeScript puro (`src/engine/scheduleEngine.ts`)
- **Apresentação PowerPoint**: `pptxgenjs` (`scripts/generate-presentation.ts`)

---

## Estrutura do Projeto

```text
.
├── index.html                           # Ponto de entrada HTML e fontes tipográficas
├── package.json                         # Scripts e dependências do projeto
├── vite.config.ts                       # Configuração Vite + Tailwind + headers .pptx
├── public/
│   └── apresentacao-escala-5x2-ia.pptx  # Apresentação executiva em PowerPoint (6 slides)
├── scripts/
│   └── generate-presentation.ts         # Script gerador do arquivo .pptx
└── src/
    ├── App.tsx                          # Shell principal, navegação, persistência e exportação
    ├── index.css                        # Estilos globais e regras de impressão (@media print)
    ├── types/
    │   └── schedule.ts                  # Tipagens de turnos, matriz, auditoria e cenários
    ├── data/
    │   └── defaultTeam.ts               # Massa inicial de 60 colaboradores e turnos padrão
    ├── engine/
    │   └── scheduleEngine.ts            # Gerador determinístico 5x2, auditor legal e CSV
    └── components/
        ├── SummaryMetricsBar.tsx        # Cartões de métricas operacionais e conformidade
        ├── ScheduleMatrixView.tsx       # Matriz 60×30 interativa e modal de ajuste manual
        ├── HourlyCoverageView.tsx       # Cobertura horária e gráfico de folgas nos 30 dias
        ├── AuditPanelView.tsx           # Checklist jurídico e lista clicável de ocorrências
        ├── TeamManagerView.tsx          # Gestão cadastral dos 60 colaboradores
        └── ParametersAndScenariosView.tsx # Parâmetros legais, feriados e cenários locais
```

---

## Como Executar Localmente

### Pré-requisitos

- **Node.js** `20+` (recomendado `22+`)
- **npm** (ou gerenciador compatível)

### Instalação e Execução

```bash
# 1. Instalar dependências
npm install

# 2. Iniciar servidor de desenvolvimento (porta 3000)
npm run dev
```

Acesse `http://localhost:3000` no navegador.

### Scripts Disponíveis

```bash
# Verificação de tipos TypeScript
npm run lint

# Build de produção (gera pasta dist/)
npm run build

# Pré-visualização do build de produção
npm run preview

# Regerar o arquivo PowerPoint (public/apresentacao-escala-5x2-ia.pptx)
npx tsx scripts/generate-presentation.ts
```

---

## Apresentação Executiva (`.pptx`)

O arquivo `public/apresentacao-escala-5x2-ia.pptx` contém uma apresentação widescreen (`16:9`) de **6 slides** com o tema **"Exemplo de uso da IA para solucionar problemas reais do cotidiano"**, abordando o problema de RH/operações, o processo de criação assistido por IA, a ferramenta entregue e os ganhos mensuráveis obtidos.

Ela pode ser aberta diretamente no repositório ou baixada pela própria interface da aplicação em **Exportar → Apresentação (.pptx)**.
