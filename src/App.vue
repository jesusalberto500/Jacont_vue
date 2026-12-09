<template>
  <div class="flex min-h-screen flex-col bg-canvas">
    <header class="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div class="mx-auto flex h-16 max-w-[1500px] items-center justify-between gap-4 px-4 sm:px-6">
        <div class="flex min-w-0 items-center gap-3">
          <router-link to="/" class="flex items-center gap-2.5">
            <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-[#273e50] text-lg font-bold text-white">J</span>
            <span class="hidden sm:block">
              <span class="block text-base font-bold leading-none tracking-tight text-[#273e50]">JACONT</span>
              <span class="mt-1 block text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">Gestión empresarial</span>
            </span>
          </router-link>

          <nav class="ml-3 hidden items-center gap-1 lg:flex">
            <router-link to="/" class="nav-link">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
              Inicio
            </router-link>

            <div v-for="group in menu" :key="group.label" class="group relative">
              <button type="button" class="nav-link">
                <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 transition-colors group-hover:bg-cyan-50 group-hover:text-[#273e50] group-focus-within:bg-cyan-50 group-focus-within:text-[#273e50]">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" :d="group.icon" />
                  </svg>
                </span>
                {{ group.label }}
                <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              <div class="invisible absolute left-0 top-full w-60 translate-y-1 rounded-xl border border-slate-200 bg-white p-1.5 opacity-0 shadow-lg transition-all group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100">
                <router-link v-for="item in group.items" :key="item.to" :to="item.to" class="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-cyan-50/60 hover:text-[#273e50]">
                  <span class="h-1.5 w-1.5 rounded-full bg-slate-300"></span>
                  {{ item.label }}
                </router-link>
              </div>
            </div>
          </nav>
        </div>

        <div class="flex items-center gap-2">
          <router-link to="/compras/orden-compra" class="btn btn-accent btn-sm hidden sm:inline-flex">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
            </svg>
            Nueva OC
          </router-link>

          <button type="button" class="icon-btn relative" title="Notificaciones">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
            <span class="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#00b3a0]"></span>
          </button>

          <div class="hidden items-center gap-2 border-l border-slate-200 pl-3 sm:flex">
            <div class="text-right">
              <p class="text-xs font-bold leading-none text-slate-800">Admin Usuario</p>
              <p class="mt-1 text-[10px] text-slate-400">Administrador</p>
            </div>
            <div class="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">AU</div>
          </div>

          <button type="button" class="icon-btn lg:hidden" aria-label="Abrir menú" @click="mobileOpen = !mobileOpen">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path v-if="!mobileOpen" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
              <path v-else stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      <div v-if="mobileOpen" class="border-t border-slate-200 bg-white px-4 py-3 lg:hidden">
        <router-link to="/" class="nav-link" @click="mobileOpen = false">Inicio</router-link>
        <template v-for="group in menu" :key="group.label">
          <p class="mt-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">{{ group.label }}</p>
          <router-link v-for="item in group.items" :key="item.to" :to="item.to" class="nav-link" @click="mobileOpen = false">{{ item.label }}</router-link>
        </template>
      </div>
    </header>

    <main class="mx-auto w-full max-w-[1500px] flex-1 px-4 py-6 sm:px-6">
      <router-view />
    </main>

    <ToastHost />
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import ToastHost from './components/ToastHost.vue';

const route = useRoute();
const mobileOpen = ref(false);

const menu = [
  {
    label: 'Compras',
    icon: 'M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z',
    items: [
      { label: 'Órdenes de compra', to: '/compras/orden-compra' },
      { label: 'Facturas simples', to: '/compras/facturas' },
      { label: 'Facturas con recepción', to: '/compras/facturas-recepcion' },
      { label: 'Facturas de gasto', to: '/compras/gastos' },
      { label: 'Cuentas por pagar', to: '/compras/cuentas-por-pagar' },
      { label: 'Pagos registrados', to: '/compras/pagos-registrados' },
      { label: 'Proveedores', to: '/compras/proveedores' }
    ]
  },
  {
    label: 'Ventas',
    icon: 'M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z',
    items: [
      { label: 'Cotizaciones', to: '/ventas/cotizaciones' },
      { label: 'Pedidos', to: '/ventas/pedidos' },
      { label: 'Facturas', to: '/ventas/facturas' },
      { label: 'Facturas con despacho', to: '/ventas/facturas-despacho' },
      { label: 'Cuentas por cobrar', to: '/ventas/cuentas-por-cobrar' },
      { label: 'Recibos de ingreso', to: '/ventas/recibos-ingreso' },
      { label: 'Notas de crédito', to: '/ventas/notas-credito' },
      { label: 'Clientes', to: '/ventas/clientes' }
    ]
  },
  {
    label: 'Inventario',
    icon: 'M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4',
    items: [
      { label: 'Inventario de mercancía', to: '/inventario/mercancia' },
      { label: 'Despachos de mercancía', to: '/inventario/despachos' },
      { label: 'Movimientos de almacén', to: '/inventario/movimientos' },
      { label: 'Salidas de inventario', to: '/inventario/salidas' },
      { label: 'Transferencias entre almacenes', to: '/inventario/transferencias' },
      { label: 'Recetas (BOM)', to: '/inventario/recetas' },
      { label: 'Producción / Producto terminado', to: '/inventario/produccion' },
      { label: 'Almacenes', to: '/inventario/almacenes' },
      { label: 'Catálogo de artículos', to: '/inventario/articulos' },
      { label: 'Costo de artículos', to: '/inventario/costos-articulos' },
      { label: 'Unidades de medida', to: '/inventario/unidades' },
      { label: 'Liquidación de mercancía', to: '/inventario/recepciones' }
    ]
  },
  {
    label: 'Tesorería',
    icon: 'M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z',
    items: [
      { label: 'Cajas y turnos', to: '/tesoreria/caja' },
      { label: 'Movimientos de caja', to: '/tesoreria/movimientos-caja' },
      { label: 'Cuentas bancarias', to: '/tesoreria/bancos' },
      { label: 'Depósitos', to: '/tesoreria/depositos' },
      { label: 'Conciliación bancaria', to: '/tesoreria/conciliacion' }
    ]
  },
  {
    label: 'Contabilidad',
    icon: 'M3 6h18M3 10h18M3 14h18M5 18h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2zm4-8h6m-6 4h10',
    items: [
    { label: 'Plan de cuentas', to: '/contabilidad/plan-cuentas' },
    { label: 'Cuentas por módulo', to: '/contabilidad/cuentas-por-modulo' },
    { label: 'Períodos contables', to: '/contabilidad/periodos' },
    { label: 'Asientos contables', to: '/contabilidad/asientos' },
      { label: 'Movimientos contables', to: '/contabilidad/movimientos' },
      { label: 'Reportes contables', to: '/contabilidad/reportes' }
    ]
  },
  {
    label: 'Configuración',
    icon: 'M10.5 6h9.75M10.5 6a1.5 1.5 0 11-3 0m3 0a1.5 1.5 0 10-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-9.75 0h9.75',
    items: [
      { label: 'Datos de la empresa', to: '/configuracion/empresa' },
      { label: 'Sucursales', to: '/configuracion/sucursales' },
      { label: 'Comprobantes y NCF', to: '/configuracion/comprobantes' },
      { label: 'Métodos de pago', to: '/configuracion/metodos-pago' },
      { label: 'Líneas de negocio', to: '/configuracion/lineas-negocio' },
      { label: 'Impuestos', to: '/configuracion/impuestos' }
    ]
  }
];

watch(() => route.fullPath, () => {
  mobileOpen.value = false;
});
</script>
