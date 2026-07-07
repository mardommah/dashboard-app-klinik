const RADIAN = Math.PI / 180

type PieLabelProps = {
  cx: number
  cy: number
  midAngle: number
  innerRadius: number
  outerRadius: number
  value: number
}

export function renderPieValueLabel({ cx, cy, midAngle, innerRadius, outerRadius, value }: PieLabelProps) {
  if (!value) return null
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5
  const x = cx + radius * Math.cos(-midAngle * RADIAN)
  const y = cy + radius * Math.sin(-midAngle * RADIAN)

  return (
    <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" fontSize={11}>
      {value.toLocaleString("id-ID")}
    </text>
  )
}
