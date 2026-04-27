import neo4j from 'neo4j-driver'
import { config } from '../config.js'

const driver = neo4j.driver(
  config.neo4j.uri,
  neo4j.auth.basic(config.neo4j.user, config.neo4j.password),
  { encrypted: false },
)

// ─── Constantes ───────────────────────────────────────────────────────────────

const CHANNELS = ['Direto', 'Parceiro', 'Online', 'Inside Sales', 'Marketplace']
const SEGMENTS = ['Enterprise', 'Mid-Market', 'SMB', 'Startup']
const PRODUCTS = [
  { name: 'Orion CRM Enterprise', basePrice: 150000, annual: true, cogsRate: 0.22 },
  { name: 'Orion Analytics Pro', basePrice: 96000, annual: true, cogsRate: 0.28 },
  { name: 'Orion Security Suite', basePrice: 78000, annual: true, cogsRate: 0.25 },
  { name: 'Orion HR Cloud', basePrice: 50400, annual: true, cogsRate: 0.30 },
  { name: 'Orion Flow', basePrice: 21600, annual: true, cogsRate: 0.35 },
  { name: 'Orion Starter', basePrice: 9000, annual: true, cogsRate: 0.40 },
]
const REGION_PERFORMANCE: Record<string, number> = {
  'reg-1': 1.12,
  'reg-2': 1.02,
  'reg-3': 0.88,
  'reg-4': 0.65,
  'reg-5': 0.72,
}
const MONTHS_2024 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
const MONTHS_2025 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
const MONTHS_2026 = [1, 2, 3, 4]

const ALL_MONTHS = [
  ...MONTHS_2024.map((m) => ({ year: 2024, month: m })),
  ...MONTHS_2025.map((m) => ({ year: 2025, month: m })),
  ...MONTHS_2026.map((m) => ({ year: 2026, month: m })),
]

const MONTH_LABELS = ALL_MONTHS.map((ym) => `${ym.year}-${String(ym.month).padStart(2, '0')}`)

// ─── Dados fixos ──────────────────────────────────────────────────────────────

const REGIONS = [
  { id: 'reg-1', name: 'Sudeste' },
  { id: 'reg-2', name: 'Sul' },
  { id: 'reg-3', name: 'Centro-Oeste' },
  { id: 'reg-4', name: 'Nordeste' },
  { id: 'reg-5', name: 'Norte' },
]

const MANAGERS = [
  { id: 'mgr-1', name: 'Ana Beatriz Costa', role: 'Diretora Regional', seniority: 'Senior', regionId: 'reg-1', salary: 32000, hiredAt: '2020-03-01' },
  { id: 'mgr-2', name: 'Carlos Eduardo Martins', role: 'Gerente Regional', seniority: 'Pleno', regionId: 'reg-1', salary: 22000, hiredAt: '2021-06-15' },
  { id: 'mgr-3', name: 'Juliana Almeida', role: 'Gerente Regional', seniority: 'Senior', regionId: 'reg-2', salary: 24000, hiredAt: '2019-11-01' },
  { id: 'mgr-4', name: 'Rafael Oliveira', role: 'Gerente Regional', seniority: 'Pleno', regionId: 'reg-2', salary: 21000, hiredAt: '2022-01-10' },
  { id: 'mgr-5', name: 'Fernanda Souza Lima', role: 'Gerente Regional', seniority: 'Senior', regionId: 'reg-3', salary: 20000, hiredAt: '2020-08-20' },
  { id: 'mgr-6', name: 'Thiago Nascimento', role: 'Coordenador Regional', seniority: 'Pleno', regionId: 'reg-3', salary: 16000, hiredAt: '2022-04-05' },
  { id: 'mgr-7', name: 'Priscila Santos', role: 'Gerente Regional', seniority: 'Pleno', regionId: 'reg-4', salary: 18000, hiredAt: '2021-09-12' },
  { id: 'mgr-8', name: 'Luciano Ferreira', role: 'Coordenador Regional', seniority: 'Junior', regionId: 'reg-4', salary: 12000, hiredAt: '2023-02-28' },
  { id: 'mgr-9', name: 'Mariana Rocha', role: 'Coordenador Regional', seniority: 'Pleno', regionId: 'reg-5', salary: 15000, hiredAt: '2022-07-14' },
  { id: 'mgr-10', name: 'Pedro Henrique Barbosa', role: 'Coordenador Regional', seniority: 'Junior', regionId: 'reg-5', salary: 11000, hiredAt: '2023-05-01' },
]

const TEAMS = [
  { id: 'team-1', name: 'Alpha Premium', regionId: 'reg-1', managerId: 'mgr-1', focusSegment: 'Enterprise' },
  { id: 'team-2', name: 'Beta Growth', regionId: 'reg-1', managerId: 'mgr-2', focusSegment: 'Mid-Market' },
  { id: 'team-3', name: 'Gamma Plus', regionId: 'reg-2', managerId: 'mgr-3', focusSegment: 'Enterprise' },
  { id: 'team-4', name: 'Delta Expansion', regionId: 'reg-2', managerId: 'mgr-4', focusSegment: 'SMB' },
  { id: 'team-5', name: 'Epsilon Nova', regionId: 'reg-3', managerId: 'mgr-5', focusSegment: 'Mid-Market' },
  { id: 'team-6', name: 'Zeta Start', regionId: 'reg-3', managerId: 'mgr-6', focusSegment: 'Startup' },
  { id: 'team-7', name: 'Eta Potencial', regionId: 'reg-4', managerId: 'mgr-7', focusSegment: 'SMB' },
  { id: 'team-8', name: 'Theta Interior', regionId: 'reg-4', managerId: 'mgr-8', focusSegment: 'Startup' },
  { id: 'team-9', name: 'Iota Norte', regionId: 'reg-5', managerId: 'mgr-9', focusSegment: 'SMB' },
  { id: 'team-10', name: 'Kappa Amazônia', regionId: 'reg-5', managerId: 'mgr-10', focusSegment: 'Startup' },
]

const FIRST_NAMES = [
  'João Silva', 'Maria Santos', 'Pedro Costa', 'Ana Oliveira', 'Lucas Pereira',
  'Camila Souza', 'Gabriel Lima', 'Isabela Rocha', 'Felipe Almeida', 'Larissa Martins',
  'Rafael Ribeiro', 'Beatriz Carvalho', 'Matheus Gomes', 'Juliana Moreira', 'Diego Barbosa',
  'Letícia Teixeira', 'Bruno Cardoso', 'Amanda Dias', 'Leonardo Araújo', 'Patrícia Correia',
  'Vinícius Freitas', 'Fernanda Nunes', 'Gustavo Macedo', 'Tatiana Peixoto', 'Eduardo Campos',
  'Natália Batista', 'Henrique Andrade', 'Carolina Mendes', 'Marcos Fogaça', 'Renata Duarte',
]

const SENIORITIES = ['Junior', 'Junior', 'Pleno', 'Pleno', 'Pleno', 'Senior', 'Senior', 'Lead']
const ROLES = ['AE', 'AE', 'AE', 'AE', 'AE', 'SDR', 'SDR', 'SDR', 'Sales Specialist', 'Sales Specialist']
const BASE_SALARIES = { Junior: 4500, Pleno: 7000, Senior: 11000, Lead: 16000 }

const SELLERS = TEAMS.flatMap((team, ti) =>
  [0, 1, 2].map((si) => {
    const idx = (ti * 3 + si) % FIRST_NAMES.length
    const seniority = SENIORITIES[(ti + si) % SENIORITIES.length] as keyof typeof BASE_SALARIES
    const role = ROLES[(ti + si) % ROLES.length]
    const hireYear = [2020, 2021, 2021, 2022, 2022, 2023][(ti + si) % 6]
    const hireMonth = String((ti * 3 + si + 1) % 12 + 1).padStart(2, '0')
    return {
      id: `seller-${ti + 1}-${si + 1}`,
      name: FIRST_NAMES[idx],
      teamId: team.id,
      seniority,
      role,
      salary: BASE_SALARIES[seniority] + Math.floor(Math.random() * 500),
      hiredAt: `${hireYear}-${hireMonth}-01`,
      commissionRate: seniority === 'Junior' ? 0.02 : seniority === 'Pleno' ? 0.035 : seniority === 'Senior' ? 0.05 : 0.06,
      quota: 80000 + Math.floor(Math.random() * 40000),
    }
  }),
)

function pick<T>(arr: T[], seed: number): T {
  return arr[seed % arr.length]!
}

// ─── Geração de vendas SaaS (assinatura anual) ────────────────────────────────

interface Sale {
  id: string
  value: number
  date: string
  channel: string
  segment: string
  product: string
  productPrice: number
  discount: number
  margin: number
  sellerId: string
  status: 'closed_won' | 'closed_lost'
}

function buildSales(): Sale[] {
  const sales: Sale[] = []
  let saleNum = 0

  for (const ym of ALL_MONTHS) {
    const { year, month } = ym

    for (const seller of SELLERS) {
      const team = TEAMS.find((t) => t.id === seller.teamId)!
      const perfFactor = REGION_PERFORMANCE[team.regionId] ?? 1.0
      const monthlySales = year === 2024 ? 3 : year === 2025 ? 4 : 2
      const growthFactor = year === 2024 ? 1.0 : year === 2025 ? 1.15 : 1.25

      for (let i = 0; i < monthlySales; i++) {
        saleNum++
        const product = PRODUCTS[(saleNum + month) % PRODUCTS.length]!
        const varFactor = 0.7 + (month * 0.02) + (seller.seniority.length * 0.01)
        const baseValue = product.basePrice * perfFactor * growthFactor * varFactor
        const discount = year === 2026 ? 0.12 : [0.05, 0.08, 0.10, 0.15][(saleNum + month) % 4]!
        const value = Math.round(baseValue * (1 - discount) / 100) * 100
        const margin = 1 - product.cogsRate - 0.02 * (saleNum % 3)

        const day = Math.min((i + 1) * 7 + (month * 3) % 20, 28)
        sales.push({
          id: `sale-${saleNum}`,
          value,
          date: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
          channel: CHANNELS[(seller.id.length + month + i) % CHANNELS.length]!,
          segment: team.focusSegment,
          product: product.name,
          productPrice: product.basePrice,
          discount,
          margin: Math.round(margin * 100) / 100,
          sellerId: seller.id,
          status: 'closed_won',
        })
      }
    }
  }

  return sales
}

// ─── Pipeline ────────────────────────────────────────────────────────────────

interface Pipeline {
  id: string
  sellerId: string
  value: number
  expectedClose: string
  stage: string
  probability: number
  product: string
  segment: string
  createdAt: string
}

function buildPipeline(): Pipeline[] {
  const pipeline: Pipeline[] = []
  let pipeNum = 0

  for (const ym of ALL_MONTHS.slice(-8)) {
    const { year, month } = ym

    for (const seller of SELLERS.slice(0, 15)) {
      pipeNum++
      const product = PRODUCTS[(pipeNum + month) % PRODUCTS.length]!
      const value = Math.round((product.basePrice * 0.7 + Math.random() * product.basePrice * 0.6) / 100) * 100
      const stages: [string, number][] = [
        ['Prospecção', 0.15],
        ['Qualificação', 0.30],
        ['Proposta', 0.50],
        ['Negociação', 0.70],
        ['Fechamento', 0.90],
      ]
      const stage = stages[(pipeNum + month) % stages.length]!

      pipeline.push({
        id: `pipe-${pipeNum}`,
        sellerId: seller.id,
        value,
        expectedClose: `${year}-${String(month + 1 > 12 ? 1 : month + 1).padStart(2, '0')}-15`,
        stage: stage[0],
        probability: stage[1],
        product: product.name,
        segment: pick(SEGMENTS, pipeNum),
        createdAt: `${year}-${String(month).padStart(2, '0')}-01`,
      })
    }
  }

  return pipeline
}

// ─── DRE ─────────────────────────────────────────────────────────────────────

interface DreRecord {
  id: string
  teamId: string
  period: string
  revenue: number
  cogs: number
  grossProfit: number
  grossMargin: number
  operatingExpenses: number
  ebitda: number
  ebitdaMargin: number
}

function buildDreRecords(): DreRecord[] {
  const records: DreRecord[] = []
  let recNum = 0

  for (const ym of ALL_MONTHS) {
    const { year, month } = ym

    for (const team of TEAMS) {
      recNum++
      const perfFactor = REGION_PERFORMANCE[team.regionId] ?? 1.0
      const growthFactor = year === 2024 ? 1.0 : year === 2025 ? 1.12 : 1.20
      const seasonality = [0.85, 0.82, 0.90, 0.88, 0.92, 0.95, 0.80, 0.85, 0.95, 1.10, 1.05, 1.20][month - 1]!
      const baseRevenue = 450000 * perfFactor * growthFactor * seasonality
      const revenue = Math.round(baseRevenue / 1000) * 1000

      const cogsRate = team.focusSegment === 'Enterprise' ? 0.28
        : team.focusSegment === 'Mid-Market' ? 0.33
        : team.focusSegment === 'SMB' ? 0.38 : 0.42
      const cogs = Math.round(revenue * cogsRate)
      const grossProfit = revenue - cogs
      const grossMargin = Math.round((grossProfit / revenue) * 1000) / 1000

      const baseOpEx = 150000 + Math.random() * 50000
      const opExGrowth = year === 2024 ? 1.0 : year === 2025 ? 1.08 : 1.15
      const operatingExpenses = Math.round(baseOpEx * opExGrowth / 1000) * 1000
      const ebitda = grossProfit - operatingExpenses
      const ebitdaMargin = Math.round((ebitda / revenue) * 1000) / 1000

      records.push({
        id: `dre-${recNum}`,
        teamId: team.id,
        period: `${year}-${String(month).padStart(2, '0')}`,
        revenue,
        cogs,
        grossProfit,
        grossMargin,
        operatingExpenses,
        ebitda,
        ebitdaMargin,
      })
    }
  }

  return records
}

// ─── Fluxo de Caixa ──────────────────────────────────────────────────────────

interface CashFlowRecord {
  id: string
  period: string
  operatingInflow: number
  operatingOutflow: number
  operatingNet: number
  investments: number
  financing: number
  netCashFlow: number
  accumulatedCash: number
}

function buildCashFlow(): CashFlowRecord[] {
  const records: CashFlowRecord[] = []
  let accCash = 2500000

  for (const ym of ALL_MONTHS) {
    const { year, month } = ym
    const growthFactor = year === 2024 ? 1.0 : year === 2025 ? 1.10 : 1.18
    const seasonality = [0.82, 0.78, 0.88, 0.85, 0.90, 0.92, 0.75, 0.80, 0.92, 1.08, 1.02, 1.15][month - 1]!

    const operatingInflow = Math.round((3800000 * growthFactor * seasonality) / 1000) * 1000
    const operatingOutflow = Math.round((3200000 * growthFactor * (0.95 + Math.random() * 0.10)) / 1000) * 1000
    const operatingNet = operatingInflow - operatingOutflow

    const randomFactor = 0.6 + Math.random() * 0.8
    const investments = month === 1 ? -Math.round((200000 + Math.random() * 300000) / 1000) * 1000
      : month === 7 ? -Math.round((150000 + Math.random() * 200000) / 1000) * 1000
      : Math.round((operatingInflow * (month % 3 === 0 ? 0.02 : 0.005)) / 1000) * 1000 * randomFactor * -1

    const financing = month === 12 ? 500000 : 0
    const netCashFlow = operatingNet + investments + financing
    accCash += netCashFlow

    records.push({
      id: `cf-${year}-${String(month).padStart(2, '0')}`,
      period: `${year}-${String(month).padStart(2, '0')}`,
      operatingInflow,
      operatingOutflow,
      operatingNet,
      investments,
      financing,
      netCashFlow,
      accumulatedCash: Math.round(accCash / 1000) * 1000,
    })
  }

  return records
}

// ─── Forecast ────────────────────────────────────────────────────────────────

interface Forecast {
  id: string
  period: string
  teamId: string
  projectedRevenue: number
  projectedCogs: number
  projectedEbitda: number
  confidence: number
}

function buildForecasts(): Forecast[] {
  const forecasts: Forecast[] = []
  let fcNum = 0

  for (let m = 5; m <= 7; m++) {
    for (const team of TEAMS) {
      fcNum++
      const perfFactor = REGION_PERFORMANCE[team.regionId] ?? 1.0
      const base = 480000 * perfFactor * 1.22
      const projectedRevenue = Math.round((base + Math.random() * base * 0.15) / 1000) * 1000
      const cogsRate = team.focusSegment === 'Enterprise' ? 0.28 : team.focusSegment === 'Mid-Market' ? 0.33 : 0.38
      const projectedCogs = Math.round(projectedRevenue * cogsRate)
      const projectedEbitda = Math.round((projectedRevenue - projectedCogs - 180000) / 1000) * 1000
      const confidence = Math.round((60 + Math.random() * 35) * 10) / 10

      forecasts.push({
        id: `fc-${fcNum}`,
        period: `2026-${String(m).padStart(2, '0')}`,
        teamId: team.id,
        projectedRevenue,
        projectedCogs,
        projectedEbitda,
        confidence,
      })
    }
  }

  return forecasts
}

// ─── Churn mensal por produto/segmento (SaaS) ─────────────────────────────────

interface ChurnRecord {
  id: string
  period: string
  segment: string
  product: string
  productPrice: number
  customersStart: number
  customersLost: number
  churnRate: number
  mrrLost: number
}

function buildChurnRecords(): ChurnRecord[] {
  const records: ChurnRecord[] = []
  let recNum = 0

  // Churn base por segmento (SaaS real: Enterprise < Mid-Market < SMB < Startup)
  const BASE_CHURN: Record<string, number> = {
    Enterprise: 0.012,
    'Mid-Market': 0.025,
    SMB: 0.040,
    Startup: 0.060,
  }
  // Base de clientes inicial por segmento
  const BASE_CUSTOMERS: Record<string, number> = {
    Enterprise: 40,
    'Mid-Market': 80,
    SMB: 150,
    Startup: 200,
  }

  for (const ym of ALL_MONTHS) {
    const { year, month } = ym
    const growthFactor = year === 2024 ? 1.0 : year === 2025 ? 1.15 : 1.20

    for (const segment of SEGMENTS) {
      const baseChurn = BASE_CHURN[segment]!
      // Sazonalidade: Q1 e Q3 têm churn ligeiramente maior
      const seasonalFactor = [1.1, 1.0, 0.9, 0.95, 1.0, 1.05, 1.15, 1.0, 0.9, 0.85, 0.9, 0.95][month - 1]!
      const churnRate = Math.round(baseChurn * seasonalFactor * 10000) / 10000

      // Clientes crescem ao longo do tempo, mas perdem alguns todo mês
      const customerBase = Math.round(BASE_CUSTOMERS[segment]! * growthFactor * (1 + month * 0.01))
      const customersLost = Math.max(1, Math.round(customerBase * churnRate))

      // Sorteia produto proporcional ao segmento
      const productIdx = SEGMENTS.indexOf(segment) % PRODUCTS.length
      const product = PRODUCTS[productIdx]!

      recNum++
      records.push({
        id: `churn-${recNum}`,
        period: `${year}-${String(month).padStart(2, '0')}`,
        segment,
        product: product.name,
        productPrice: product.basePrice,
        customersStart: customerBase,
        customersLost,
        churnRate,
        mrrLost: Math.round((product.basePrice / 12) * customersLost),
      })
    }
  }

  return records
}

// ─── ARR por equipe (Annual Recurring Revenue) ────────────────────────────────

interface ArrRecord {
  id: string
  teamId: string
  period: string
  arr: number
  newArr: number
  expansionArr: number
  churnedArr: number
  netNewArr: number
  nrr: number
}

function buildArrRecords(): ArrRecord[] {
  const records: ArrRecord[] = []
  let recNum = 0

  for (const ym of ALL_MONTHS) {
    const { year, month } = ym
    const growthFactor = year === 2024 ? 1.0 : year === 2025 ? 1.12 : 1.20
    const seasonality = [0.88, 0.85, 0.92, 0.90, 0.93, 0.95, 0.82, 0.87, 0.94, 1.06, 1.02, 1.12][month - 1]!

    for (const team of TEAMS) {
      recNum++
      const perfFactor = REGION_PERFORMANCE[team.regionId] ?? 1.0
      const segmentMultiplier = team.focusSegment === 'Enterprise' ? 2.5
        : team.focusSegment === 'Mid-Market' ? 1.5
        : team.focusSegment === 'SMB' ? 1.0 : 0.6

      // ARR base = receita anualizada de vendas novas + renewal
      const baseArr = 3600000 * perfFactor * growthFactor * seasonality * (segmentMultiplier / 2)
      const arr = Math.round(baseArr / 1000) * 1000

      // Detalhamento
      const newArr = Math.round(arr * (0.25 + Math.random() * 0.15) / 1000) * 1000
      const expansionArr = Math.round(arr * (0.05 + Math.random() * 0.10) / 1000) * 1000
      const churnedArr = Math.round(arr * (0.02 + Math.random() * 0.04) / 1000) * 1000
      const netNewArr = newArr + expansionArr - churnedArr
      const nrr = Math.round(((arr + netNewArr) / arr) * 1000) / 1000

      records.push({
        id: `arr-${recNum}`,
        teamId: team.id,
        period: `${year}-${String(month).padStart(2, '0')}`,
        arr,
        newArr,
        expansionArr,
        churnedArr,
        netNewArr,
        nrr,
      })
    }
  }

  return records
}

// ─── CAC e LTV por equipe ────────────────────────────────────────────────────

interface CACRecord {
  id: string
  teamId: string
  period: string
  totalSalesCost: number
  totalMarketingCost: number
  newCustomers: number
  cac: number
  avgRevenuePerCustomer: number
  grossMargin: number
  ltv: number
  ltvCacRatio: number
}

function buildCACRecords(): CACRecord[] {
  const records: CACRecord[] = []
  let recNum = 0

  for (const ym of ALL_MONTHS) {
    const { year, month } = ym

    for (const team of TEAMS) {
      recNum++
      const perfFactor = REGION_PERFORMANCE[team.regionId] ?? 1.0
      const growthFactor = year === 2024 ? 1.0 : year === 2025 ? 1.10 : 1.18

      // Custos de vendas e marketing
      const totalSalesCost = Math.round((120000 + Math.random() * 40000) * perfFactor * growthFactor)
      const totalMarketingCost = Math.round((45000 + Math.random() * 20000) * perfFactor * growthFactor)
      const totalAcqCost = totalSalesCost + totalMarketingCost

      // Novos clientes no mês
      const segmentFactor = team.focusSegment === 'Enterprise' ? 2
        : team.focusSegment === 'Mid-Market' ? 4
        : team.focusSegment === 'SMB' ? 8 : 12
      const newCustomers = Math.max(1, Math.round(segmentFactor * perfFactor))

      const cac = Math.round(totalAcqCost / newCustomers)

      // Receita média por cliente (anualizada)
      const avgRevenuePerCustomer = team.focusSegment === 'Enterprise' ? 120000
        : team.focusSegment === 'Mid-Market' ? 60000
        : team.focusSegment === 'SMB' ? 25000 : 12000

      const grossMargin = team.focusSegment === 'Enterprise' ? 0.72
        : team.focusSegment === 'Mid-Market' ? 0.67
        : team.focusSegment === 'SMB' ? 0.62 : 0.58

      // Churn rate anual estimado para LTV
      const annualChurn = team.focusSegment === 'Enterprise' ? 0.12
        : team.focusSegment === 'Mid-Market' ? 0.20
        : team.focusSegment === 'SMB' ? 0.30 : 0.45
      const avgLifetime = 1 / annualChurn

      const ltv = Math.round(avgRevenuePerCustomer * grossMargin * avgLifetime)
      const ltvCacRatio = Math.round((ltv / cac) * 10) / 10

      records.push({
        id: `cac-${recNum}`,
        teamId: team.id,
        period: `${year}-${String(month).padStart(2, '0')}`,
        totalSalesCost,
        totalMarketingCost,
        newCustomers,
        cac,
        avgRevenuePerCustomer,
        grossMargin,
        ltv,
        ltvCacRatio,
      })
    }
  }

  return records
}

// ─── Seed principal ───────────────────────────────────────────────────────────

async function seed() {
  const session = driver.session()
  let nodeCount = 0

  try {
    console.log('🌱 Iniciando seed Neo4j — SaaS B2B com dados financeiros completos...\n')

    await session.run('MATCH (n) DETACH DELETE n')
    console.log('  ✓ Grafo limpo')

    // 1. Regiões
    for (const region of REGIONS) {
      await session.run('CREATE (:Region {id: $id, name: $name})', region)
      nodeCount++
    }
    console.log(`  ✓ ${REGIONS.length} regiões`)

    // 2. Gestores
    for (const mgr of MANAGERS) {
      await session.run(
        `MATCH (r:Region {id: $regionId})
         CREATE (m:Manager {id: $id, name: $name, role: $role, seniority: $seniority, salary: $salary, hiredAt: $hiredAt})
         CREATE (r)-[:HAS_MANAGER]->(m)`,
        mgr,
      )
      nodeCount++
    }
    console.log(`  ✓ ${MANAGERS.length} gestores`)

    // 3. Equipes
    for (const team of TEAMS) {
      await session.run(
        `MATCH (r:Region {id: $regionId})
         MATCH (m:Manager {id: $managerId})
         CREATE (t:Team {id: $id, name: $name, focusSegment: $focusSegment})
         CREATE (r)-[:HAS_TEAM]->(t)
         CREATE (m)-[:MANAGES]->(t)`,
        team,
      )
      nodeCount++
    }
    console.log(`  ✓ ${TEAMS.length} equipes`)

    // 4. Metas trimestrais
    const QUARTERS_LABELS = ['2024-Q1', '2024-Q2', '2024-Q3', '2024-Q4',
                             '2025-Q1', '2025-Q2', '2025-Q3', '2025-Q4',
                             '2026-Q1']
    for (const team of TEAMS) {
      for (const qLabel of QUARTERS_LABELS) {
        const year = parseInt(qLabel.slice(0, 4))
        const growthFactor = year === 2024 ? 1.0 : year === 2025 ? 1.15 : 1.25
        const perfFactor = REGION_PERFORMANCE[team.regionId] ?? 1.0
        const target = Math.round((1200000 * perfFactor * growthFactor) / 1000) * 1000

        await session.run(
          `MATCH (t:Team {id: $teamId})
           CREATE (g:Goal {id: $id, target: $target, period: $period})
           CREATE (t)-[:HAS_GOAL]->(g)`,
          {
            teamId: team.id,
            id: `goal-${team.id}-${qLabel}`,
            target,
            period: qLabel,
          },
        )
        nodeCount++
      }
    }
    console.log(`  ✓ ${TEAMS.length} equipes × ${QUARTERS_LABELS.length} metas`)

    // 5. Vendedores
    for (const seller of SELLERS) {
      await session.run(
        `MATCH (t:Team {id: $teamId})
         CREATE (s:Seller {
           id: $id, name: $name, seniority: $seniority,
           role: $role, salary: $salary, hiredAt: $hiredAt,
           commissionRate: $commissionRate, quota: $quota
         })
         CREATE (t)-[:HAS_SELLER]->(s)`,
        seller,
      )
      nodeCount++
    }
    console.log(`  ✓ ${SELLERS.length} vendedores`)

    // 6. Produtos SaaS
    for (const product of PRODUCTS) {
      await session.run(
        `CREATE (p:Product {id: $id, name: $name, basePrice: $basePrice, annual: $annual, cogsRate: $cogsRate})`,
        { id: `prod-${product.name.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase()}`, ...product },
      )
      nodeCount++
    }
    console.log(`  ✓ ${PRODUCTS.length} produtos SaaS`)

    // 7. Vendas
    const sales = buildSales()
    const BATCH_SIZE = 20
    for (let i = 0; i < sales.length; i += BATCH_SIZE) {
      const batch = sales.slice(i, i + BATCH_SIZE)
      for (const sale of batch) {
        await session.run(
          `MATCH (s:Seller {id: $sellerId})
           CREATE (sa:Sale {
             id: $id, value: $value, date: $date,
             channel: $channel, segment: $segment,
             product: $product, productPrice: $productPrice,
             discount: $discount, margin: $margin, status: $status
           })
           CREATE (s)-[:MADE]->(sa)`,
          sale,
        )
        nodeCount++
      }
    }
    console.log(`  ✓ ${sales.length} vendas (${ALL_MONTHS.length} meses × ${SELLERS.length} vendedores)`)

    // 8. Pipeline
    const pipeline = buildPipeline()
    for (const pipe of pipeline) {
      await session.run(
        `MATCH (s:Seller {id: $sellerId})
         CREATE (p:Pipeline {
           id: $id, value: $value, expectedClose: $expectedClose,
           stage: $stage, probability: $probability,
           product: $product, segment: $segment, createdAt: $createdAt
         })
         CREATE (s)-[:HAS_PIPELINE]->(p)`,
        pipe,
      )
      nodeCount++
    }
    console.log(`  ✓ ${pipeline.length} oportunidades em pipeline`)

    // 9. DRE
    const dreRecords = buildDreRecords()
    for (const dre of dreRecords) {
      await session.run(
        `MATCH (t:Team {id: $teamId})
         CREATE (d:DreRecord {
           id: $id, period: $period,
           revenue: $revenue, cogs: $cogs,
           grossProfit: $grossProfit, grossMargin: $grossMargin,
           operatingExpenses: $operatingExpenses,
           ebitda: $ebitda, ebitdaMargin: $ebitdaMargin
         })
         CREATE (t)-[:HAS_DRE]->(d)`,
        dre,
      )
      nodeCount++
    }
    console.log(`  ✓ ${dreRecords.length} registros DRE`)

    // 10. Fluxo de Caixa
    const cashFlow = buildCashFlow()
    for (const cf of cashFlow) {
      await session.run(
        `CREATE (c:CashFlow {
          id: $id, period: $period,
          operatingInflow: $operatingInflow, operatingOutflow: $operatingOutflow,
          operatingNet: $operatingNet, investments: $investments,
          financing: $financing, netCashFlow: $netCashFlow,
          accumulatedCash: $accumulatedCash
        })`,
        cf,
      )
      nodeCount++
    }
    console.log(`  ✓ ${cashFlow.length} registros de fluxo de caixa`)

    // 11. Forecast
    const forecasts = buildForecasts()
    for (const fc of forecasts) {
      await session.run(
        `MATCH (t:Team {id: $teamId})
         CREATE (f:Forecast {
           id: $id, period: $period,
           projectedRevenue: $projectedRevenue, projectedCogs: $projectedCogs,
           projectedEbitda: $projectedEbitda, confidence: $confidence
         })
         CREATE (t)-[:HAS_FORECAST]->(f)`,
        fc,
      )
      nodeCount++
    }
    console.log(`  ✓ ${forecasts.length} registros de forecast`)

    // 12. Churn mensal
    const churnRecords = buildChurnRecords()
    for (const cr of churnRecords) {
      await session.run(
        `CREATE (c:ChurnRecord {
          id: $id, period: $period,
          segment: $segment, product: $product,
          productPrice: $productPrice,
          customersStart: $customersStart, customersLost: $customersLost,
          churnRate: $churnRate, mrrLost: $mrrLost
        })`,
        cr,
      )
      nodeCount++
    }
    console.log(`  ✓ ${churnRecords.length} registros de churn`)

    // 13. ARR por equipe
    const arrRecords = buildArrRecords()
    for (const ar of arrRecords) {
      await session.run(
        `MATCH (t:Team {id: $teamId})
         CREATE (a:ArrRecord {
           id: $id, period: $period,
           arr: $arr, newArr: $newArr,
           expansionArr: $expansionArr, churnedArr: $churnedArr,
           netNewArr: $netNewArr, nrr: $nrr
         })
         CREATE (t)-[:HAS_ARR]->(a)`,
        ar,
      )
      nodeCount++
    }
    console.log(`  ✓ ${arrRecords.length} registros de ARR`)

    // 14. CAC e LTV por equipe
    const cacRecords = buildCACRecords()
    for (const cr of cacRecords) {
      await session.run(
        `MATCH (t:Team {id: $teamId})
         CREATE (c:CACRecord {
           id: $id, period: $period,
           totalSalesCost: $totalSalesCost, totalMarketingCost: $totalMarketingCost,
           newCustomers: $newCustomers, cac: $cac,
           avgRevenuePerCustomer: $avgRevenuePerCustomer,
           grossMargin: $grossMargin, ltv: $ltv,
           ltvCacRatio: $ltvCacRatio
         })
         CREATE (t)-[:HAS_CAC]->(c)`,
        cr,
      )
      nodeCount++
    }
    console.log(`  ✓ ${cacRecords.length} registros de CAC/LTV`)

    // ─── Resumo ─────────────────────────────────────────────────────────────
    console.log(`\n✅ Seed concluído — ${nodeCount} nós criados`)
    console.log(`   ${'─'.repeat(50)}`)
    console.log(`   Regiões:            ${REGIONS.length}`)
    console.log(`   Gestores:           ${MANAGERS.length}`)
    console.log(`   Equipes:            ${TEAMS.length}`)
    console.log(`   Metas:              ${TEAMS.length * QUARTERS_LABELS.length}`)
    console.log(`   Produtos SaaS:      ${PRODUCTS.length}`)
    console.log(`   Vendedores:         ${SELLERS.length}`)
    console.log(`   Vendas:             ${sales.length}`)
    console.log(`   Pipeline ativo:     ${pipeline.length}`)
    console.log(`   DRE mensal:         ${dreRecords.length}`)
    console.log(`   Fluxo de Caixa:     ${cashFlow.length}`)
    console.log(`   Forecast:           ${forecasts.length}`)
    console.log(`   Churn mensal:       ${churnRecords.length}`)
    console.log(`   ARR:                ${arrRecords.length}`)
    console.log(`   CAC/LTV:            ${cacRecords.length}`)
    console.log(`   ${'─'.repeat(50)}`)
    console.log(`   Período:            jan/2024 → abr/2026`)
    console.log(`   Receita total:      R$ ${(sales.reduce((a, s) => a + s.value, 0) / 1e6).toFixed(1)}M`)
  } finally {
    await session.close()
    await driver.close()
  }
}

seed().catch((err) => {
  console.error('❌ Seed falhou:', err)
  process.exit(1)
})