'use client'

import {
  BarChart, Bar,
  LineChart, Line,
  AreaChart, Area,
  PieChart, Pie, Cell,
  ScatterChart, Scatter,
  XAxis, YAxis,
  CartesianGrid, Tooltip, Legend,
  ResponsiveContainer,
} from 'recharts'
import type { ChartPayload } from '@orion/types'

// Paleta quente — harmônica com o tema dark carvão do Orion
const COLORS = [
  '#c9956b', // âmbar terracota
  '#7fb5a0', // verde sálvia
  '#8aaec9', // azul empoeirado
  '#c98080', // rosa terracota
  '#a898c8', // lavanda
  '#c9b87a', // ouro quente
]

const AXIS_COLOR = 'rgba(255,255,255,0.25)'
const GRID_COLOR = 'rgba(255,255,255,0.06)'
const TICK_STYLE = { fill: 'rgba(255,255,255,0.45)', fontSize: 11 }

function formatValue(value: unknown): string {
  if (typeof value !== 'number') return String(value)
  if (value >= 1_000_000) return `R$ ${(value / 1_000_000).toFixed(2)}M`
  if (value >= 1_000) return `R$ ${(value / 1_000).toFixed(1)}K`
  return value.toLocaleString('pt-BR')
}

const MARGIN = { top: 4, right: 8, left: 4, bottom: 4 }

const TOOLTIP_STYLE = {
  backgroundColor: '#1e1c19',
  border: '1px solid rgba(255,255,255,0.1)',
  borderRadius: '8px',
  color: 'rgba(255,255,255,0.85)',
  fontSize: 12,
}

interface Props { chart: ChartPayload }

export function DynamicChart({ chart }: Props) {
  const { type, data, xKey, yKeys, title } = chart

  if (!data?.length || !yKeys?.length) {
    return (
      <div className="flex h-40 items-center justify-center rounded-xl border border-border">
        <p className="text-xs text-muted-foreground">Sem dados para exibir</p>
      </div>
    )
  }

  const xAxisProps = {
    dataKey: xKey,
    tick: TICK_STYLE,
    axisLine: { stroke: AXIS_COLOR },
    tickLine: false,
    tickFormatter: (v: unknown) =>
      typeof v === 'string' && v.length > 12 ? `${v.slice(0, 12)}…` : String(v),
  }

  const yAxisProps = {
    tick: TICK_STYLE,
    axisLine: false,
    tickLine: false,
    tickFormatter: (v: unknown) => formatValue(v),
  }

  const gridProps = {
    strokeDasharray: '3 3',
    stroke: GRID_COLOR,
    vertical: false,
  }

  const multiSeries = (yKeys?.length ?? 0) > 1
  const legend = <Legend wrapperStyle={{ fontSize: 11, color: 'rgba(255,255,255,0.45)' }} />

  function renderChart() {
    if (type === 'bar') return (
      <BarChart data={data} margin={MARGIN}>
        <CartesianGrid {...gridProps} />
        <XAxis {...xAxisProps} />
        <YAxis {...yAxisProps} />
        <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => [formatValue(v), '']} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
        {multiSeries && legend}
        {(yKeys ?? []).map((key, i) => (
          <Bar key={key} dataKey={key} fill={COLORS[i % COLORS.length]} radius={[4, 4, 0, 0]} />
        ))}
      </BarChart>
    )
    if (type === 'line') return (
      <LineChart data={data} margin={MARGIN}>
        <CartesianGrid {...gridProps} />
        <XAxis {...xAxisProps} />
        <YAxis {...yAxisProps} />
        <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => [formatValue(v), '']} />
        {multiSeries && legend}
        {(yKeys ?? []).map((key, i) => (
          <Line key={key} type="monotone" dataKey={key} stroke={COLORS[i % COLORS.length]}
            strokeWidth={2} dot={false} activeDot={{ r: 4, fill: COLORS[i % COLORS.length] }} />
        ))}
      </LineChart>
    )
    if (type === 'area') return (
      <AreaChart data={data} margin={MARGIN}>
        <CartesianGrid {...gridProps} />
        <XAxis {...xAxisProps} />
        <YAxis {...yAxisProps} />
        <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => [formatValue(v), '']} />
        {multiSeries && legend}
        {(yKeys ?? []).map((key, i) => (
          <Area key={key} type="monotone" dataKey={key}
            stroke={COLORS[i % COLORS.length]} fill={COLORS[i % COLORS.length]}
            fillOpacity={0.12} strokeWidth={2} />
        ))}
      </AreaChart>
    )
    if (type === 'pie') return (
      <PieChart margin={MARGIN}>
        <Pie data={data} dataKey={yKeys?.[0] ?? ''} nameKey={xKey}
          cx="50%" cy="50%" outerRadius={80} innerRadius={36}
          label={({ name, percent }) => `${String(name).slice(0, 10)} ${(percent * 100).toFixed(0)}%`}
          labelLine={false}
        >
          {data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
        </Pie>
        <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => [formatValue(v), '']} />
      </PieChart>
    )
    if (type === 'scatter') return (
      <ScatterChart margin={MARGIN}>
        <CartesianGrid {...gridProps} />
        <XAxis dataKey={xKey} tick={TICK_STYLE} axisLine={{ stroke: AXIS_COLOR }} tickLine={false} />
        <YAxis dataKey={yKeys?.[0]} tick={TICK_STYLE} axisLine={false} tickLine={false} tickFormatter={(v) => formatValue(v)} />
        <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => [formatValue(v), '']} />
        <Scatter data={data} fill={COLORS[0]} />
      </ScatterChart>
    )
    return null
  }

  const chartEl = renderChart()
  if (!chartEl) return null

  return (
    <div className="space-y-2">
      {title && <p className="text-xs font-medium text-muted-foreground">{title}</p>}
      <ResponsiveContainer width="100%" height={240}>
        {chartEl}
      </ResponsiveContainer>
    </div>
  )
}
