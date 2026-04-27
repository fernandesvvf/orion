export type ChartType = 'bar' | 'line' | 'pie' | 'area' | 'scatter'

export interface ChartPayload {
  type: ChartType
  title: string
  data: Record<string, unknown>[]
  xKey: string
  yKeys: string[]
}

export interface AgentResponse {
  prose: string
  chart: ChartPayload | null
  blocked: boolean
  blockReason?: string
  followUpQuestions: string[]
}
