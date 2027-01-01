'use client'

import useSWR from 'swr'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

export type ActivityPeriod = '24h' | '7d' | '30d'
type Point = { time: string; visits: number; launches: number }
type Stats = { points: Point[]; totalVisits: number; projectClicks: Record<string, number>; live: boolean }
const fetcher = async (url: string): Promise<Stats> => {
  const response = await fetch(url)
  if (!response.ok) throw new Error('Could not load network activity')
  return response.json()
}
const periodNames: ActivityPeriod[] = ['24h', '7d', '30d']

export function NetworkChart({ period, onPeriodChange }: { period: ActivityPeriod; onPeriodChange: (period: ActivityPeriod) => void }) {
  const { data } = useSWR<Stats>(`/api/public-stats?period=${period}`, fetcher, { refreshInterval: 30000, revalidateOnFocus: true })
  const bucketCount = period === '24h' ? 24 : period === '7d' ? 7 : 30
  const chartData = data?.points?.length
    ? data.points
    : Array.from({ length: bucketCount }, (_, index) => ({ time: String(index + 1), visits: 0, launches: 0 }))
  return (
    <div>
      <div className="mb-2 flex justify-end gap-1" role="group" aria-label="Activity chart time range">
        {periodNames.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={period === option}
            onClick={() => onPeriodChange(option)}
            className={`rounded-md px-2.5 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[.12em] transition-colors ${period === option ? 'bg-[#7fd1ff]/15 text-[#9fe0ff]' : 'text-[#7f92b0] hover:bg-white/[.05] hover:text-[#cfe2fa]'}`}
          >
            {option}
          </button>
        ))}
      </div>
      <div className="h-[220px] w-full" role="img" aria-label={`Network visits and project clicks during the last ${period}, refreshed every 30 seconds`}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 8, right: 4, left: -24, bottom: 0 }}>
            <defs>
              <linearGradient id="visitsFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#7fd1ff" stopOpacity={0.28} />
                <stop offset="100%" stopColor="#7fd1ff" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="launchFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#8b7bff" stopOpacity={0.26} />
                <stop offset="100%" stopColor="#8b7bff" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="rgba(126, 168, 255, 0.12)" strokeDasharray="3 5" />
            <XAxis dataKey="time" tickLine={false} axisLine={false} tick={{ fill: '#8193af', fontSize: 10 }} tickMargin={10} interval={period === '24h' ? 5 : period === '7d' ? 0 : 5} />
            <YAxis hide allowDecimals={false} />
            <Tooltip
              contentStyle={{ borderRadius: 12, border: '1px solid rgba(126, 168, 255, 0.25)', backgroundColor: '#0b1426', color: '#e9f2ff', boxShadow: '0 8px 30px rgba(0,0,0,.5)', fontSize: 12 }}
              labelStyle={{ color: '#8ea1bd' }}
              itemStyle={{ color: '#dce9ff' }}
            />
            <Area type="monotone" dataKey="visits" name="Network visits" stroke="#7fd1ff" strokeWidth={2.5} fill="url(#visitsFill)" activeDot={{ r: 4, strokeWidth: 0 }} />
            <Area type="monotone" dataKey="launches" name="Project clicks" stroke="#8b7bff" strokeWidth={1.5} fill="url(#launchFill)" activeDot={{ r: 3, strokeWidth: 0 }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
