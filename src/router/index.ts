import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'
import HomeView from '../views/HomeView.vue'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'home',
    component: HomeView
  },
  {
    path: '/compras/proveedores',
    name: 'proveedores',
    component: () => import('../views/compras/Proveedores.vue')
  },
  {
    path: '/compras/orden-compra',
    name: 'OrdenCompra',
    component: () => import('../views/compras/OrdenCompra.vue')
  },
  {
    path: '/compras/facturas',
    name: 'FacturaCompra',
    component: () => import('../views/compras/FacturaCompra.vue'),
    props: { docType: 'factura' }
  },
  {
    path: '/compras/facturas-recepcion',
    name: 'FacturaRecepcion',
    component: () => import('../views/compras/FacturaCompra.vue'),
    props: { docType: 'mercancia' }
  },
  {
    path: '/compras/gastos',
    name: 'FacturaGasto',
    component: () => import('../views/compras/FacturaCompra.vue'),
    props: { docType: 'gasto' }
  },
  {
    path: '/ventas/cotizaciones',
    name: 'CotizacionesVenta',
    component: () => import('../views/ventas/CotizacionVenta.vue')
  },
  {
    path: '/ventas/pedidos',
    name: 'PedidosVenta',
    component: () => import('../views/ventas/PedidoVenta.vue')
  },
  {
    path: '/inventario/despachos',
    name: 'DespachosInventario',
    component: () => import('../views/inventario/DespachoMercancia.vue')
  },
  {
    path: '/ventas/facturas',
    name: 'FacturasVenta',
    component: () => import('../views/ventas/FacturaVenta.vue'),
    props: { docType: 'factura' }
  },
  {
    path: '/ventas/facturas-despacho',
    name: 'FacturasVentaDespacho',
    component: () => import('../views/ventas/FacturaVenta.vue'),
    props: { docType: 'entrega' }
  },
  {
    path: '/ventas/cuentas-por-cobrar',
    name: 'CuentasPorCobrar',
    component: () => import('../views/ventas/CuentasPorCobrar.vue')
  },
  {
    path: '/ventas/recibos-ingreso',
    name: 'RecibosIngreso',
    component: () => import('../views/ventas/RecibosIngreso.vue')
  },
  {
    path: '/ventas/cobros/registrar',
    name: 'RegistrarCobroVenta',
    component: () => import('../views/ventas/RegistrarCobroVenta.vue')
  },
  {
    path: '/ventas/notas-credito',
    name: 'NotasCredito',
    component: () => import('../views/ventas/NotasCredito.vue')
  },
  {
    path: '/ventas/clientes',
    name: 'Clientes',
    component: () => import('../views/ventas/Clientes.vue')
  },
  {
    path: '/compras/cuentas-por-pagar',
    name: 'CuentasPorPagar',
    component: () => import('../views/compras/CuentasPorPagar.vue')
  },
  {
    path: '/compras/pagos-registrados',
    name: 'PagosRegistrados',
    component: () => import('../views/compras/PagosRegistrados.vue')
  },
  {
    path: '/compras/pagos/registrar',
    name: 'RegistrarPagoCompra',
    component: () => import('../views/compras/RegistrarPagoCompra.vue')
  },
  {
    path: '/inventario/recepciones',
    name: 'RecepcionMercancia',
    component: () => import('../views/compras/RecepcionMercancia.vue')
  },
  {
    path: '/inventario/mercancia',
    name: 'InventarioMercancia',
    component: () => import('../views/inventario/InventarioMercancia.vue')
  },
  {
    path: '/inventario/movimientos',
    name: 'MovimientosAlmacen',
    component: () => import('../views/inventario/MovimientosAlmacen.vue')
  },
  {
    path: '/inventario/costos-articulos',
    name: 'CostosArticulos',
    component: () => import('../views/inventario/CostosArticulos.vue')
  },
  {
    path: '/inventario/salidas',
    name: 'SalidasInventario',
    component: () => import('../views/inventario/SalidasInventario.vue')
  },
  {
    path: '/inventario/transferencias',
    name: 'TransferenciasAlmacen',
    component: () => import('../views/inventario/TransferenciasAlmacen.vue')
  },
  {
    path: '/inventario/recetas',
    name: 'Recetas',
    component: () => import('../views/inventario/Recetas.vue')
  },
  {
    path: '/inventario/produccion',
    name: 'OrdenProduccion',
    component: () => import('../views/inventario/OrdenProduccion.vue')
  },
  {
    path: '/inventario/almacenes',
    name: 'Almacenes',
    component: () => import('../views/inventario/Almacenes.vue')
  },
  {
    path: '/inventario/articulos',
    name: 'Articulos',
    component: () => import('../views/inventario/Articulos.vue')
  },
  {
    path: '/inventario/unidades',
    name: 'UnidadesMedida',
    component: () => import('../views/inventario/UnidadesMedida.vue')
  },
  {
    path: '/compras',
    redirect: '/compras/orden-compra'
  },
  {
    path: '/ventas',
    redirect: '/ventas/clientes'
  },
  {
    path: '/inventario',
    redirect: '/inventario/articulos'
  },
  {
    path: '/contabilidad/plan-cuentas',
    name: 'PlanCuentas',
    component: () => import('../views/contabilidad/PlanCuentas.vue')
  },
{
  path: '/contabilidad/cuentas-por-modulo',
  name: 'CuentasPorModulo',
  component: () => import('../views/contabilidad/CuentasPorModulo.vue')
},
{
  path: '/contabilidad/periodos',
  name: 'PeriodosContables',
  component: () => import('../views/contabilidad/Periodos.vue')
},
{
  path: '/contabilidad/asientos',
    name: 'AsientosContables',
    component: () => import('../views/contabilidad/AsientosContables.vue')
  },
  {
    path: '/contabilidad/movimientos',
    name: 'MovimientosContables',
    component: () => import('../views/contabilidad/MovimientosContables.vue')
  },
  {
    path: '/contabilidad/reportes',
    name: 'ReportesContables',
    component: () => import('../views/contabilidad/ReportesContables.vue')
  },
  {
    path: '/contabilidad',
    redirect: '/contabilidad/plan-cuentas'
  },
  {
    path: '/configuracion/impuestos',
    name: 'Impuestos',
    component: () => import('../views/configuracion/Impuestos.vue')
  },
  {
    path: '/configuracion/empresa',
    name: 'EmpresaConfig',
    component: () => import('../views/configuracion/EmpresaConfig.vue')
  },
  {
    path: '/configuracion/sucursales',
    name: 'SucursalesConfig',
    component: () => import('../views/configuracion/SucursalesConfig.vue')
  },
  {
    path: '/configuracion/comprobantes',
    name: 'ComprobantesConfig',
    component: () => import('../views/configuracion/ComprobantesConfig.vue')
  },
  {
    path: '/configuracion/metodos-pago',
    name: 'MetodosPago',
    component: () => import('../views/configuracion/MetodosPago.vue')
  },
  {
    path: '/configuracion/lineas-negocio',
    name: 'LineasNegocio',
    component: () => import('../views/configuracion/LineasNegocio.vue')
  },
  {
    path: '/tesoreria/cxc',
    redirect: '/ventas/cuentas-por-cobrar'
  },
  {
    path: '/tesoreria/cxp',
    redirect: '/compras/cuentas-por-pagar'
  },
  {
    path: '/tesoreria/caja',
    name: 'TesoreriaCaja',
    component: () => import('../views/tesoreria/CajasView.vue'),
    props: { mode: 'cajas' }
  },
  {
    path: '/tesoreria/movimientos-caja',
    name: 'TesoreriaMovimientos',
    component: () => import('../views/tesoreria/CajasView.vue'),
    props: { mode: 'movimientos' }
  },
  {
    path: '/tesoreria/bancos',
    name: 'TesoreriaBancos',
    component: () => import('../views/tesoreria/BancosView.vue'),
    props: { mode: 'bancos' }
  },
  {
    path: '/tesoreria/depositos',
    name: 'TesoreriaDepositos',
    component: () => import('../views/tesoreria/BancosView.vue'),
    props: { mode: 'depositos' }
  },
  {
    path: '/tesoreria/conciliacion',
    name: 'TesoreriaConciliacion',
    component: () => import('../views/tesoreria/BancosView.vue'),
    props: { mode: 'conciliacion' }
  },
  {
    path: '/tesoreria',
    redirect: '/tesoreria/caja'
  },
  {
    path: '/configuracion',
    redirect: '/configuracion/impuestos'
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/'
  }
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: routes
})

export default router
