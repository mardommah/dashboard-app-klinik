import type { PieLabelRenderProps } from "recharts"

const RADIAN = Math.PI / 180

export function renderPieValueLabel(props: PieLabelRenderProps) {
  const { midAngle = 0, value } = props
  const [cx, cy, innerRadius, outerRadius] = [
    props.cx,
    props.cy,
    props.innerRadius,
    props.outerRadius,
  ].map(Number)
  if (!value) return null
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5
  const x = cx + radius * Math.cos(-midAngle * RADIAN)
  const y = cy + radius * Math.sin(-midAngle * RADIAN)

  return (
    <text
      x={x}
      y={y}
      fill="white"
      textAnchor="middle"
      dominantBaseline="central"
      fontSize={11}
    >
      {value.toLocaleString("id-ID")}
    </text>
  )
}
