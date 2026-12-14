import { Card, CardContent } from "@/components/ui/card"
import { PageHeader } from "@/components/shared/PageHeader"

type PlaceholderPageProps = {
  title: string
  description?: string
}

function PlaceholderPage({ title, description = "Módulo en construcción" }: PlaceholderPageProps) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={title} />
      <Card>
        <CardContent className="flex items-center justify-center bg-muted/50 py-16 text-center text-sm text-muted-foreground">
          {description}
        </CardContent>
      </Card>
    </div>
  )
}

export { PlaceholderPage }
export type { PlaceholderPageProps }
