import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { DiagnosaRow } from "@/lib/queries/diagnosa"

export function DiagnosaTable({
  title,
  icon,
  data,
}: {
  title: string
  icon?: React.ReactNode
  data: DiagnosaRow[]
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          {icon}
          {title}
        </CardTitle>
        <p className="text-xs text-muted-foreground">7 Hari Terakhir</p>
      </CardHeader>
      <CardContent>
        <Table className="table-fixed">
          <TableHeader>
            <TableRow>
              <TableHead className="w-16">ICD</TableHead>
              <TableHead>Diagnosa</TableHead>
              <TableHead className="w-12 text-right">Jml</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((row) => (
              <TableRow key={row.kd_penyakit}>
                <TableCell className="font-mono text-xs break-words whitespace-normal">
                  {row.kd_penyakit}
                </TableCell>
                <TableCell className="break-words whitespace-normal">{row.nm_penyakit}</TableCell>
                <TableCell className="text-right font-medium tabular-nums">
                  {row.jumlah_kunjungan}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
