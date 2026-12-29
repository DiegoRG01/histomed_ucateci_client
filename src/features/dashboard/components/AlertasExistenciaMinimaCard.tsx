import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card'
import { ListaAlertasAbiertas } from '@/features/inventario/components/ListaAlertasAbiertas'

/**
 * Alertas de existencia mínima en el «Inicio» de almacén (RF-05, A6). Es la misma lista que la página
 * `/inventario/alertas`: se atienden aquí y se resuelven solas cuando el saldo supera el mínimo. La regla (<=) la aplica
 * el backend.
 */
export function AlertasExistenciaMinimaCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Alertas de existencia mínima</CardTitle>
        <CardDescription>Artículos con saldo igual o inferior a su existencia mínima.</CardDescription>
        <CardAction>
          <Button variant="link" size="sm" className="px-0" asChild>
            <Link to="/inventario/alertas">Ver todas las alertas</Link>
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        <ListaAlertasAbiertas />
      </CardContent>
    </Card>
  )
}
