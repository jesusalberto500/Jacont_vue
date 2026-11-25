<template>
  <div>
    <PageHeader
      eyebrow="Tesorería"
      :title="isMovements ? 'Movimientos de caja' : 'Cajas y sesiones'"
      :subtitle="isMovements ? 'Consulta y registra ingresos, egresos, depósitos y ajustes de caja.' : 'Administra cajas, apertura y cierre de turnos por sesión.'"
    >
      <template #actions>
        <button type="button" class="btn btn-secondary" @click="loadAll">Recargar</button>
        <button v-if="!isMovements" type="button" class="btn btn-accent" @click="openRegisterModal()">+ Nueva caja</button>
        <button v-else type="button" class="btn btn-accent" :disabled="!openSessions.length" @click="openMovementModal()">+ Movimiento</button>
      </template>
    </PageHeader>

    <section class="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <div class="stat-card">
        <div>
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Cajas activas</p>
          <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ activeRegisters.length }}</p>
        </div>
        <span class="rounded-lg bg-blue-50 p-2 text-blue-600">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
          </svg>
        </span>
      </div>
      <div class="stat-card">
        <div>
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Turnos abiertos</p>
          <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ openSessions.length }}</p>
        </div>
        <span class="rounded-lg bg-emerald-50 p-2 text-emerald-600">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </span>
      </div>
      <div class="stat-card">
        <div>
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Efectivo en cajas</p>
          <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ money(openCashTotal) }}</p>
        </div>
        <span class="rounded-lg bg-cyan-50 p-2 text-cyan-600">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1" />
          </svg>
        </span>
      </div>
      <div class="stat-card">
        <div>
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Movimientos</p>
          <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ movements.length }}</p>
        </div>
        <span class="rounded-lg bg-slate-100 p-2 text-slate-600">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </span>
      </div>
    </section>

    <section v-if="isMovements" class="card mb-5 overflow-hidden">
      <div class="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 class="section-title">Movimientos de caja</h2>
          <p class="mt-1 text-xs text-slate-400">Incluye cobros, pagos, depósitos y ajustes manuales.</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <select v-model.number="movementFilter" class="select w-56" aria-label="Filtrar por sesión">
            <option :value="0">Todas las sesiones</option>
            <option v-for="session in sessions" :key="session.id" :value="session.id">
              {{ session.register_code }} - #{{ session.id }}
            </option>
          </select>
          <button type="button" class="btn btn-secondary btn-sm" :disabled="!openSessions.length" @click="openMovementModal()">+ Movimiento</button>
        </div>
      </div>
      <div class="overflow-x-auto">
        <table class="table-base min-w-[900px]">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Caja</th>
              <th>Tipo</th>
              <th class="text-right">Monto</th>
              <th>Descripción</th>
              <th>Origen</th>
              <th>Comprobante</th>
              <th class="text-right">Sesión</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="8" class="empty-row">Cargando movimientos...</td>
            </tr>
            <tr v-else-if="!filteredMovements.length">
              <td colspan="8" class="empty-row">No hay movimientos registrados.</td>
            </tr>
            <tr v-for="movement in filteredMovements" v-else :key="movement.id" :class="focusedMovementId === movement.id ? 'bg-teal-50' : ''">
              <td>{{ formatDate(movement.date) }}</td>
              <td>{{ movement.register_code || '-' }} · {{ movement.cash_register_name || '-' }}</td>
              <td><span class="badge" :class="movementClass(movement.type)">{{ movementLabel(movement.type) }}</span></td>
              <td class="text-right font-bold" :class="Number(movement.amount) < 0 ? 'text-red-600' : 'text-emerald-600'">{{ money(movement.amount) }}</td>
              <td>{{ movement.description || '-' }}</td>
              <td class="text-xs text-slate-500">{{ movementOrigin(movement) }}</td>
              <td>
                <button v-if="movement.payment_number && movement.payment_id" type="button" class="font-mono text-xs font-semibold text-[#00b3a0] hover:underline" :title="`Ver comprobante ${movement.payment_number}`" @click="openPaymentDetail(movement.payment_id)">
                  {{ movement.payment_number }}
                </button>
                <span v-else class="text-xs text-slate-400">-</span>
              </td>
              <td class="text-right text-xs">#{{ movement.cash_session_id }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <template v-if="!isMovements">
      <section class="card mb-5 overflow-hidden">
        <div class="flex items-center justify-between border-b border-slate-200 p-4">
          <div>
            <h2 class="section-title">Cajas registradas</h2>
            <p class="mt-1 text-xs text-slate-400">Cada caja puede tener un solo turno abierto.</p>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" @click="openRegisterModal()">+ Nueva caja</button>
        </div>
        <div class="overflow-x-auto">
          <table class="table-base min-w-[820px]">
            <thead>
              <tr>
                <th>Código</th>
                <th>Nombre</th>
                <th>Estado</th>
                <th>Turno</th>
                <th class="text-right">Efectivo esperado</th>
                <th class="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="!registers.length">
                <td colspan="6" class="p-0">
                  <EmptyState title="No hay cajas" description="Crea la primera caja para abrir turnos y registrar cobros." action-label="Nueva caja" @action="openRegisterModal()" />
                </td>
              </tr>
              <tr v-for="register in registers" v-else :key="register.id">
                <td class="font-mono text-xs font-bold text-slate-700">{{ register.code }}</td>
                <td class="font-semibold text-[#273e50]">{{ register.name }}</td>
                <td>
                  <span class="badge" :class="Number(register.is_active) === 1 ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'">
                    {{ Number(register.is_active) === 1 ? 'Activa' : 'Inactiva' }}
                  </span>
                </td>
                <td>
                  <span v-if="sessionForRegister(register.id)" class="badge bg-cyan-50 text-cyan-700">Abierto #{{ sessionForRegister(register.id)?.id }}</span>
                  <span v-else class="text-xs text-slate-400">Cerrado</span>
                </td>
                <td class="text-right font-semibold">{{ money(sessionForRegister(register.id) ? sessionBalance(sessionForRegister(register.id)!) : 0) }}</td>
                <td>
                  <div class="flex justify-end gap-1">
                    <button v-if="!sessionForRegister(register.id)" type="button" class="btn btn-ghost btn-sm" :disabled="Number(register.is_active) !== 1" @click="openSessionModal(register)">Abrir</button>
                    <template v-else>
                      <button type="button" class="btn btn-ghost btn-sm" @click="openMovementModal(sessionForRegister(register.id)!)">Movimiento</button>
                      <button type="button" class="btn btn-ghost btn-sm" @click="openCloseModal(sessionForRegister(register.id)!)">Cerrar</button>
                    </template>
                    <button type="button" class="btn btn-ghost btn-sm" @click="openRegisterModal(register)">Editar</button>
                    <button type="button" class="btn btn-ghost btn-sm !text-red-500 hover:!bg-red-50" @click="deleteRegister(register)">Eliminar</button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="card overflow-hidden">
        <div class="flex items-center justify-between border-b border-slate-200 p-4">
          <div>
            <h2 class="section-title">Turnos abiertos</h2>
            <p class="mt-1 text-xs text-slate-400">Efectivo esperado = apertura + movimientos del turno.</p>
          </div>
          <span class="text-xs font-medium text-slate-400">{{ openSessions.length }} turno(s)</span>
        </div>
        <div class="overflow-x-auto">
          <table class="table-base min-w-[880px]">
            <thead>
              <tr>
                <th>Caja</th>
                <th>Responsable</th>
                <th>Apertura</th>
                <th class="text-right">Monto apertura</th>
                <th class="text-right">Efectivo esperado</th>
                <th class="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="!openSessions.length">
                <td colspan="6" class="empty-row">No hay turnos abiertos.</td>
              </tr>
              <tr v-for="session in openSessions" v-else :key="session.id">
                <td>
                  <p class="font-semibold text-[#273e50]">{{ session.register_code }} · {{ session.cash_register_name }}</p>
                  <p class="text-[11px] text-slate-400">Sesión #{{ session.id }}</p>
                </td>
                <td>{{ session.opened_by || '-' }}</td>
                <td>{{ formatDateTime(session.opened_at) }}</td>
                <td class="text-right">{{ money(session.opening_amount) }}</td>
                <td class="text-right font-bold text-[#273e50]">{{ money(sessionBalance(session)) }}</td>
                <td>
                  <div class="flex justify-end gap-1">
                    <button type="button" class="btn btn-ghost btn-sm" @click="openMovementModal(session)">Movimiento</button>
                    <button type="button" class="btn btn-ghost btn-sm" @click="openCloseModal(session)">Cerrar turno</button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>

    <section v-if="isMovements" class="card mt-5 overflow-hidden">
      <div class="flex items-center justify-between border-b border-slate-200 p-4">
        <div>
          <h2 class="section-title">Turnos abiertos</h2>
          <p class="mt-1 text-xs text-slate-400">Sesiones disponibles para registrar movimientos.</p>
        </div>
      </div>
      <div class="overflow-x-auto">
        <table class="table-base min-w-[820px]">
          <thead>
            <tr>
              <th>Caja</th>
              <th>Responsable</th>
              <th>Apertura</th>
              <th class="text-right">Monto apertura</th>
              <th class="text-right">Efectivo esperado</th>
              <th class="text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!openSessions.length">
              <td colspan="6" class="empty-row">No hay turnos abiertos.</td>
            </tr>
            <tr v-for="session in openSessions" v-else :key="session.id">
              <td class="font-semibold text-[#273e50]">{{ session.register_code }} · {{ session.cash_register_name }}</td>
              <td>{{ session.opened_by || '-' }}</td>
              <td>{{ formatDateTime(session.opened_at) }}</td>
              <td class="text-right">{{ money(session.opening_amount) }}</td>
              <td class="text-right font-bold">{{ money(sessionBalance(session)) }}</td>
              <td class="text-right">
                <div class="flex justify-end gap-1">
                  <button type="button" class="btn btn-ghost btn-sm" @click="openMovementModal(session)">Movimiento</button>
                  <button type="button" class="btn btn-ghost btn-sm" @click="openCloseModal(session)">Cerrar</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <div v-if="registerOpen" class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/40 p-4 sm:p-8" @click.self="registerOpen = false">
      <form class="card w-full max-w-xl" @submit.prevent="saveRegister">
        <div class="flex items-start justify-between border-b border-slate-200 p-5">
          <h2 class="text-lg font-bold text-[#273e50]">{{ registerForm.id ? 'Editar caja' : 'Nueva caja' }}</h2>
          <button type="button" class="icon-btn" aria-label="Cerrar" @click="registerOpen = false">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <div class="space-y-4 p-5">
          <p v-if="modalError" class="rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{{ modalError }}</p>
          <div>
            <label class="label" for="cash-code">Código</label>
            <input id="cash-code" v-model="registerForm.code" type="text" class="input" required placeholder="CAJ-01" />
          </div>
          <div>
            <label class="label" for="cash-name">Nombre</label>
            <input id="cash-name" v-model="registerForm.name" type="text" class="input" required placeholder="Caja principal" />
          </div>
          <label class="flex items-center gap-2 text-sm font-medium text-slate-700">
            <input v-model="registerForm.is_active" type="checkbox" class="h-4 w-4 rounded border-slate-300" />
            Caja activa
          </label>
        </div>
        <div class="flex justify-end gap-2 border-t border-slate-200 p-5">
          <button type="button" class="btn btn-secondary" @click="registerOpen = false">Cancelar</button>
          <button type="submit" class="btn btn-primary" :disabled="saving">{{ saving ? 'Guardando...' : 'Guardar' }}</button>
        </div>
      </form>
    </div>

    <div v-if="sessionOpen" class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/40 p-4 sm:p-8" @click.self="sessionOpen = false">
      <form class="card w-full max-w-xl" @submit.prevent="saveSession">
        <div class="flex items-start justify-between border-b border-slate-200 p-5">
          <div>
            <h2 class="text-lg font-bold text-[#273e50]">Abrir turno de caja</h2>
            <p class="mt-1 text-xs text-slate-400">{{ sessionForm.registerLabel }}</p>
          </div>
          <button type="button" class="icon-btn" aria-label="Cerrar" @click="sessionOpen = false">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <div class="space-y-4 p-5">
          <p v-if="modalError" class="rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{{ modalError }}</p>
          <div>
            <label class="label" for="session-opening">Monto de apertura</label>
            <input id="session-opening" v-model.number="sessionForm.openingAmount" type="number" min="0" step="0.01" class="input text-right" required />
          </div>
          <div>
            <label class="label" for="session-opened-by">Responsable</label>
            <input id="session-opened-by" v-model="sessionForm.openedBy" type="text" class="input" placeholder="Admin Usuario" />
          </div>
        </div>
        <div class="flex justify-end gap-2 border-t border-slate-200 p-5">
          <button type="button" class="btn btn-secondary" @click="sessionOpen = false">Cancelar</button>
          <button type="submit" class="btn btn-primary" :disabled="saving">{{ saving ? 'Abriendo...' : 'Abrir turno' }}</button>
        </div>
      </form>
    </div>

    <div v-if="movementOpen" class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/40 p-4 sm:p-8" @click.self="movementOpen = false">
      <form class="card w-full max-w-xl" @submit.prevent="saveMovement">
        <div class="flex items-start justify-between border-b border-slate-200 p-5">
          <h2 class="text-lg font-bold text-[#273e50]">Nuevo movimiento de caja</h2>
          <button type="button" class="icon-btn" aria-label="Cerrar" @click="movementOpen = false">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <div class="space-y-4 p-5">
          <p v-if="modalError" class="rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{{ modalError }}</p>
          <div>
            <label class="label" for="movement-session">Turno / caja</label>
            <select id="movement-session" v-model.number="movementForm.cashSessionId" class="select" required>
              <option :value="0" disabled>Seleccione un turno abierto</option>
              <option v-for="session in openSessions" :key="session.id" :value="session.id">
                {{ session.register_code }} · {{ session.cash_register_name }} (#{{ session.id }})
              </option>
            </select>
          </div>
          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label class="label" for="movement-date">Fecha</label>
              <input id="movement-date" v-model="movementForm.date" type="date" class="input" required />
            </div>
            <div>
              <label class="label" for="movement-type">Tipo</label>
              <select id="movement-type" v-model="movementForm.type" class="select">
                <option value="ingreso">Ingreso</option>
                <option value="egreso">Egreso</option>
                <option value="deposito">Depósito</option>
                <option value="ajuste">Ajuste</option>
              </select>
            </div>
          </div>
          <div>
            <label class="label" for="movement-amount">Monto</label>
            <input id="movement-amount" v-model.number="movementForm.amount" type="number" min="0.01" step="0.01" class="input text-right" required />
          </div>
          <div>
            <label class="label" for="movement-description">Descripción</label>
            <input id="movement-description" v-model="movementForm.description" type="text" class="input" placeholder="Concepto del movimiento" />
          </div>
        </div>
        <div class="flex justify-end gap-2 border-t border-slate-200 p-5">
          <button type="button" class="btn btn-secondary" @click="movementOpen = false">Cancelar</button>
          <button type="submit" class="btn btn-primary" :disabled="saving">{{ saving ? 'Guardando...' : 'Registrar movimiento' }}</button>
        </div>
      </form>
    </div>

    <div v-if="closeOpen" class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/40 p-4 sm:p-8" @click.self="closeOpen = false">
      <form class="card w-full max-w-3xl" @submit.prevent="saveClose">
        <div class="flex items-start justify-between border-b border-slate-200 p-5">
          <div>
            <h2 class="text-lg font-bold text-[#273e50]">Cerrar turno de caja</h2>
            <p class="mt-1 text-xs text-slate-400">{{ closeForm.label }}</p>
          </div>
          <button type="button" class="icon-btn" aria-label="Cerrar" @click="closeOpen = false">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <div class="space-y-4 p-5">
          <p v-if="modalError" class="rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{{ modalError }}</p>
          <div class="grid gap-4 sm:grid-cols-3">
            <div class="rounded-lg bg-slate-50 px-4 py-3">
              <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Esperado</p>
              <p class="text-lg font-bold text-[#273e50]">{{ money(closeForm.expectedAmount) }}</p>
            </div>
            <div class="rounded-lg bg-slate-50 px-4 py-3">
              <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Ventas cobradas en efectivo</p>
              <p class="text-lg font-bold text-[#273e50]">{{ money(cashSales?.cash_sales_total || 0) }}</p>
            </div>
            <div class="rounded-lg bg-slate-50 px-4 py-3">
              <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Facturas seleccionadas</p>
              <p class="text-lg font-bold text-[#273e50]">{{ money(selectedInvoiceTotal) }}</p>
            </div>
          </div>
          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label class="label" for="close-counted">Efectivo contado</label>
              <input id="close-counted" v-model.number="closeForm.countedAmount" type="number" min="0" step="0.01" class="input text-right" required />
            </div>
            <div class="flex items-end">
              <div class="w-full rounded-lg bg-slate-50 px-4 py-3">
                <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Diferencia</p>
                <p class="text-lg font-bold" :class="closeDifference === 0 ? 'text-[#273e50]' : 'text-red-600'">{{ money(closeDifference) }}</p>
              </div>
            </div>
          </div>
          <div>
            <label class="label" for="close-notes">Notas</label>
            <input id="close-notes" v-model="closeForm.notes" type="text" class="input" placeholder="Obligatoria si hay diferencia" />
          </div>

          <div class="rounded-xl border border-slate-200 p-4">
            <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 class="section-title">Facturas cobradas en efectivo</h3>
                <p class="mt-1 text-xs text-slate-400">Selecciona las facturas que respaldan el depósito. Puedes dejar facturas sin seleccionar.</p>
              </div>
              <span v-if="cashSalesLoading" class="text-xs font-medium text-slate-400">Cargando...</span>
            </div>
            <p v-if="cashSales && Number(cashSales.cash_sales_difference) !== 0" class="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-700">
              Las ventas en efectivo no coinciden con las facturas del turno. Revisa los movimientos antes de cerrar.
            </p>
            <div v-if="cashSales && cashSales.invoices.length" class="mt-3 overflow-x-auto">
              <table class="table-base min-w-[720px]">
                <thead>
                  <tr>
                    <th class="w-10">
                      <input type="checkbox" class="h-4 w-4 rounded" :checked="allInvoicesSelected" aria-label="Seleccionar todas las facturas" @change="toggleAllInvoices" />
                    </th>
                    <th>Factura</th>
                    <th>Cliente</th>
                    <th>Fecha</th>
                    <th class="text-right">Total</th>
                    <th class="text-right">Efectivo</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="invoice in cashSales.invoices" :key="invoice.id">
                    <td><input v-model="closeForm.selectedInvoiceIds" type="checkbox" class="h-4 w-4 rounded" :value="invoice.id" /></td>
                    <td>
                      <p class="font-mono text-xs font-bold text-slate-700">{{ invoice.internal_number || `#${invoice.id}` }}</p>
                      <p class="text-[11px] text-slate-400">{{ invoice.ncf || 'Sin NCF' }}</p>
                    </td>
                    <td>{{ invoice.customer_name || '-' }}</td>
                    <td>{{ formatDate(invoice.date) }}</td>
                    <td class="text-right">{{ money(invoice.total) }}</td>
                    <td class="text-right font-bold text-emerald-600">{{ money(invoice.cash_amount) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p v-else-if="!cashSalesLoading" class="mt-3 text-sm text-slate-400">No hay facturas cobradas en efectivo en este turno.</p>
          </div>

          <div class="rounded-xl border border-slate-200 p-4">
            <label class="flex items-start gap-3">
              <input v-model="closeForm.deposit" type="checkbox" class="mt-0.5 h-4 w-4 rounded" />
              <span>
                <span class="block text-sm font-semibold text-[#273e50]">Depositar todo el efectivo contado al banco</span>
                <span class="mt-1 block text-xs text-slate-400">El monto del depósito se calcula con el efectivo contado. Si no lo marcas, el efectivo quedará en caja.</span>
              </span>
            </label>
            <div v-if="closeForm.deposit" class="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label class="label" for="close-bank">Cuenta bancaria</label>
                <select id="close-bank" v-model.number="closeForm.depositBankAccountId" class="select" required>
                  <option :value="0">Selecciona una cuenta</option>
                  <option v-for="account in activeAccounts" :key="account.id" :value="account.id">{{ account.bank_name }}</option>
                </select>
              </div>
              <div>
                <label class="label" for="close-deposit-amount">Monto del depósito</label>
                <div id="close-deposit-amount" class="input flex items-center bg-slate-50 text-right font-bold text-[#273e50]">{{ money(closeForm.countedAmount) }}</div>
              </div>
              <div class="sm:col-span-2">
                <label class="label" for="close-deposit-ref">Referencia</label>
                <input id="close-deposit-ref" v-model="closeForm.depositReference" type="text" class="input" placeholder="Referencia bancaria" required />
              </div>
            </div>
          </div>
        </div>
        <div class="flex justify-end gap-2 border-t border-slate-200 p-5">
          <button type="button" class="btn btn-secondary" @click="closeOpen = false">Cancelar</button>
          <button type="submit" class="btn btn-primary" :disabled="saving || cashSalesLoading || !cashSales">{{ saving ? 'Cerrando...' : 'Cerrar turno' }}</button>
        </div>
      </form>
    </div>

    <div v-if="paymentDetailOpen" class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/40 p-4 sm:p-8" @click.self="paymentDetailOpen = false">
      <div class="card w-full max-w-3xl">
        <div class="flex items-start justify-between gap-4 border-b border-slate-200 p-5">
          <div>
            <h2 class="text-lg font-bold text-[#273e50]">{{ paymentDetail?.payment_number || 'Detalle del pago' }}</h2>
            <p class="mt-1 text-xs text-slate-400">Comprobante de pago a proveedor vinculado a este movimiento.</p>
          </div>
          <button type="button" class="icon-btn" aria-label="Cerrar" @click="paymentDetailOpen = false">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div v-if="paymentDetailLoading" class="p-8 text-center text-sm text-slate-500">Cargando comprobante...</div>
        <div v-else-if="paymentDetail" class="space-y-4 p-5">
          <div class="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-4">
            <div><p class="text-[11px] font-semibold uppercase text-slate-500">Fecha</p><p class="text-sm font-medium text-slate-700">{{ formatDate(paymentDetail.date) }}</p></div>
            <div><p class="text-[11px] font-semibold uppercase text-slate-500">Proveedor</p><p class="text-sm font-medium text-slate-700">{{ paymentDetail.provider_name || '-' }}</p></div>
            <div><p class="text-[11px] font-semibold uppercase text-slate-500">Total</p><p class="text-sm font-medium text-slate-700">{{ money(paymentDetail.total_amount) }}</p></div>
            <div><p class="text-[11px] font-semibold uppercase text-slate-500">Estado</p><StatusBadge :status="paymentDetail.status" /></div>
            <div v-if="paymentDetail.notes" class="sm:col-span-4"><p class="text-[11px] font-semibold uppercase text-slate-500">Observaciones</p><p class="text-sm text-slate-600">{{ paymentDetail.notes }}</p></div>
          </div>

          <div class="overflow-hidden rounded-xl border border-slate-200">
            <div class="bg-slate-100 px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">Formas de pago</div>
            <table class="table-base min-w-full">
              <thead><tr><th>Método</th><th>Referencia / cuenta</th><th class="text-right">Monto</th></tr></thead>
              <tbody>
                <tr v-for="(line, index) in paymentDetail.lines || []" :key="line.id ?? index">
                  <td>{{ line.method_name || line.method_code || '-' }}</td>
                  <td class="text-xs text-slate-500">{{ line.reference || (line.bank_name ? `${line.bank_name} · ${line.account_number}` : '-') }}</td>
                  <td class="text-right">{{ money(line.amount) }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="overflow-hidden rounded-xl border border-slate-200">
            <div class="bg-slate-100 px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">Facturas aplicadas</div>
            <table class="table-base min-w-full">
              <thead><tr><th>Factura</th><th class="text-right">Monto aplicado</th></tr></thead>
              <tbody>
                <tr v-if="!(paymentDetail.allocations || []).length"><td colspan="2" class="empty-row">Sin facturas aplicadas.</td></tr>
                <tr v-for="(allocation, index) in paymentDetail.allocations || []" :key="allocation.id ?? index">
                  <td class="font-mono text-xs">{{ allocation.invoice_number || `#${allocation.purchase_invoice_id}` }}</td>
                  <td class="text-right font-medium">{{ money(allocation.amount) }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <DocumentRelationsTabs
            source-type="supplier_payment"
            :source-id="paymentDetail.id"
            :source-number="paymentDetail.payment_number"
            subtitle="Facturas aplicadas y asiento contable de este pago."
          >
            <p class="mt-4 text-xs text-slate-500">
              Comprobante vinculado al movimiento de caja. Total aplicado:
              <span class="font-semibold">{{ money(paymentDetail.total_amount) }}</span>
            </p>
          </DocumentRelationsTabs>
        </div>
        <div class="flex justify-end border-t border-slate-200 p-5">
          <button type="button" class="btn btn-secondary" @click="paymentDetailOpen = false">Cerrar</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { api } from '../../services/api';
import { notify } from '../../composables/useToast';
import type { BankAccount, CashMovement, CashRegister, CashSession, CashSessionCashSales, SupplierPayment } from '../../types';
import PageHeader from '../../components/PageHeader.vue';
import EmptyState from '../../components/EmptyState.vue';
import StatusBadge from '../../components/StatusBadge.vue';
import DocumentRelationsTabs from '../../components/accounting/DocumentRelationsTabs.vue';

const props = withDefaults(defineProps<{ mode?: 'cajas' | 'movimientos' }>(), { mode: 'cajas' });
const route = useRoute();

const isMovements = computed(() => props.mode === 'movimientos');
const focusedMovementId = Number(route.query.open || 0);
const loading = ref(false);
const saving = ref(false);
const modalError = ref('');
const registers = ref<CashRegister[]>([]);
const sessions = ref<CashSession[]>([]);
const movements = ref<CashMovement[]>([]);
const accounts = ref<BankAccount[]>([]);
const movementFilter = ref(0);

const registerOpen = ref(false);
const registerForm = ref({ id: 0, code: '', name: '', is_active: true });

const sessionOpen = ref(false);
const sessionForm = ref({ cashRegisterId: 0, registerLabel: '', openingAmount: 0, openedBy: 'Admin Usuario' });

const movementOpen = ref(false);
const movementForm = ref(createMovementForm());

const closeOpen = ref(false);
const closeForm = ref(createCloseForm());
const cashSales = ref<CashSessionCashSales | null>(null);
const cashSalesLoading = ref(false);

const paymentDetailOpen = ref(false);
const paymentDetail = ref<SupplierPayment | null>(null);
const paymentDetailLoading = ref(false);

const activeRegisters = computed(() => registers.value.filter((register) => Number(register.is_active) === 1));
const openSessions = computed(() => sessions.value.filter((session) => session.status === 'Abierta'));
const activeAccounts = computed(() => accounts.value.filter((account) => Number(account.is_active) === 1));
const openCashTotal = computed(() => round2(openSessions.value.reduce((total, session) => total + sessionBalance(session), 0)));
const filteredMovements = computed(() => {
  if (!movementFilter.value) return movements.value;
  return movements.value.filter((movement) => Number(movement.cash_session_id) === Number(movementFilter.value));
});
const selectedInvoices = computed(() => {
  const selected = new Set(closeForm.value.selectedInvoiceIds.map(Number));
  return (cashSales.value?.invoices || []).filter((invoice) => selected.has(Number(invoice.id)));
});
const selectedInvoiceTotal = computed(() => round2(selectedInvoices.value.reduce((total, invoice) => total + Number(invoice.cash_amount || 0), 0)));
const closeDifference = computed(() => round2(Number(closeForm.value.countedAmount || 0) - Number(closeForm.value.expectedAmount || 0)));
const allInvoicesSelected = computed(() => {
  const invoices = cashSales.value?.invoices || [];
  return invoices.length > 0 && invoices.every((invoice) => closeForm.value.selectedInvoiceIds.map(Number).includes(Number(invoice.id)));
});

function today() {
  return new Date().toISOString().slice(0, 10);
}

function createMovementForm() {
  return { cashSessionId: 0, date: today(), type: 'ingreso', amount: 0, description: '' };
}

function createCloseForm() {
  return {
    sessionId: 0,
    label: '',
    expectedAmount: 0,
    countedAmount: 0,
    notes: '',
    deposit: false,
    depositBankAccountId: 0,
    depositReference: '',
    selectedInvoiceIds: [] as number[]
  };
}

function round2(value: number) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function money(value: unknown) {
  return new Intl.NumberFormat('es-DO', { style: 'currency', currency: 'DOP', maximumFractionDigits: 2 }).format(Number(value || 0));
}

function formatDate(value?: string | null) {
  if (!value) return '-';
  return String(value).slice(0, 10);
}

function formatDateTime(value?: string | null) {
  if (!value) return '-';
  return String(value).replace('T', ' ').slice(0, 16);
}

function movementClass(type: string) {
  if (type === 'ingreso' || type === 'ingreso_cobro') return 'bg-emerald-50 text-emerald-700';
  if (type === 'egreso' || type === 'egreso_pago') return 'bg-red-50 text-red-700';
  if (type === 'deposito') return 'bg-blue-50 text-blue-700';
  return 'bg-amber-50 text-amber-700';
}

function movementLabel(type: string) {
  const labels: Record<string, string> = {
    ingreso: 'Ingreso',
    egreso: 'Egreso',
    deposito: 'Depósito',
    ajuste: 'Ajuste',
    ingreso_cobro: 'Cobro',
    egreso_pago: 'Pago proveedor'
  };
  return labels[type] || type;
}

function movementOrigin(movement: CashMovement) {
  if (movement.customer_payment_line_id) return `Cobro línea #${movement.customer_payment_line_id}`;
  if (movement.supplier_payment_line_id) return `Pago línea #${movement.supplier_payment_line_id}`;
  if (movement.deposit_id) return `Depósito #${movement.deposit_id}`;
  return 'Manual';
}

async function openPaymentDetail(paymentId: number) {
  paymentDetailOpen.value = true;
  paymentDetailLoading.value = true;
  paymentDetail.value = null;
  try {
    paymentDetail.value = await api.get<SupplierPayment>(`/supplier-payments/${paymentId}`);
  } catch (error: any) {
    notify(error.message || 'No se pudo cargar el comprobante de pago', 'error');
  } finally {
    paymentDetailLoading.value = false;
  }
}

function sessionForRegister(registerId: number) {
  return openSessions.value.find((session) => Number(session.cash_register_id) === Number(registerId)) || null;
}

function sessionBalance(session: CashSession) {
  const net = movements.value
    .filter((movement) => Number(movement.cash_session_id) === Number(session.id))
    .reduce((total, movement) => total + Number(movement.amount || 0), 0);
  return round2(Number(session.opening_amount || 0) + net);
}

async function loadAll() {
  loading.value = true;
  try {
    const [registerRows, sessionRows, movementRows, accountRows] = await Promise.all([
      api.get('/cash-registers') as Promise<CashRegister[]>,
      api.get('/cash-sessions') as Promise<CashSession[]>,
      api.get('/cash-movements') as Promise<CashMovement[]>,
      api.get('/bank-accounts') as Promise<BankAccount[]>
    ]);
    registers.value = registerRows;
    sessions.value = sessionRows;
    movements.value = movementRows;
    accounts.value = accountRows;
  } catch (error: any) {
    notify(error.message || 'No se pudo cargar la información de caja', 'error');
  } finally {
    loading.value = false;
  }
}

function openRegisterModal(register?: CashRegister) {
  modalError.value = '';
  registerForm.value = register
    ? { id: register.id, code: register.code, name: register.name, is_active: Number(register.is_active) === 1 }
    : { id: 0, code: '', name: '', is_active: true };
  registerOpen.value = true;
}

async function saveRegister() {
  modalError.value = '';
  saving.value = true;
  try {
    const payload = { code: registerForm.value.code, name: registerForm.value.name, is_active: registerForm.value.is_active };
    if (registerForm.value.id) await api.put(`/cash-registers/${registerForm.value.id}`, payload);
    else await api.post('/cash-registers', payload);
    notify('Caja guardada correctamente.');
    registerOpen.value = false;
    await loadAll();
  } catch (error: any) {
    modalError.value = error.message || 'No se pudo guardar la caja.';
  } finally {
    saving.value = false;
  }
}

async function deleteRegister(register: CashRegister) {
  if (!window.confirm(`¿Eliminar la caja ${register.code}?`)) return;
  try {
    await api.delete(`/cash-registers/${register.id}`);
    notify('Caja eliminada.');
    await loadAll();
  } catch (error: any) {
    notify(error.message || 'No se pudo eliminar la caja', 'error');
  }
}

function openSessionModal(register: CashRegister) {
  modalError.value = '';
  sessionForm.value = {
    cashRegisterId: register.id,
    registerLabel: `${register.code} · ${register.name}`,
    openingAmount: 0,
    openedBy: 'Admin Usuario'
  };
  sessionOpen.value = true;
}

async function saveSession() {
  modalError.value = '';
  saving.value = true;
  try {
    await api.post('/cash-sessions', {
      cash_register_id: sessionForm.value.cashRegisterId,
      opening_amount: sessionForm.value.openingAmount,
      opened_by: sessionForm.value.openedBy || null
    });
    notify('Turno de caja abierto.');
    sessionOpen.value = false;
    await loadAll();
  } catch (error: any) {
    modalError.value = error.message || 'No se pudo abrir el turno.';
  } finally {
    saving.value = false;
  }
}

function openMovementModal(session?: CashSession) {
  modalError.value = '';
  const form = createMovementForm();
  form.cashSessionId = session?.id || openSessions.value[0]?.id || 0;
  movementForm.value = form;
  movementOpen.value = true;
}

async function saveMovement() {
  modalError.value = '';
  if (!movementForm.value.cashSessionId) {
    modalError.value = 'Selecciona un turno abierto.';
    return;
  }
  saving.value = true;
  try {
    await api.post('/cash-movements', {
      cash_session_id: movementForm.value.cashSessionId,
      date: movementForm.value.date,
      type: movementForm.value.type,
      amount: movementForm.value.amount,
      description: movementForm.value.description || null
    });
    notify('Movimiento registrado.');
    movementOpen.value = false;
    await loadAll();
  } catch (error: any) {
    modalError.value = error.message || 'No se pudo registrar el movimiento.';
  } finally {
    saving.value = false;
  }
}

function toggleAllInvoices() {
  const invoices = cashSales.value?.invoices || [];
  closeForm.value.selectedInvoiceIds = allInvoicesSelected.value
    ? []
    : invoices.map((invoice) => Number(invoice.id));
}

async function openCloseModal(session: CashSession) {
  modalError.value = '';
  const expected = sessionBalance(session);
  cashSales.value = null;
  closeForm.value = {
    sessionId: session.id,
    label: `${session.register_code} · ${session.cash_register_name} (#${session.id})`,
    expectedAmount: expected,
    countedAmount: expected,
    notes: '',
    deposit: false,
    depositBankAccountId: activeAccounts.value[0]?.id || 0,
    depositReference: '',
    selectedInvoiceIds: []
  };
  closeOpen.value = true;
  cashSalesLoading.value = true;
  try {
    const data = await api.get(`/cash-sessions/${session.id}/cash-sales`) as CashSessionCashSales;
    cashSales.value = data;
    closeForm.value.expectedAmount = Number(data.expected_cash || expected);
    closeForm.value.countedAmount = closeForm.value.expectedAmount;
    closeForm.value.selectedInvoiceIds = data.invoices.map((invoice) => Number(invoice.id));
    closeForm.value.deposit = Number(data.expected_cash || 0) > 0;
  } catch (error: any) {
    modalError.value = error.message || 'No se pudieron cargar las facturas del turno.';
  } finally {
    cashSalesLoading.value = false;
  }
}

async function saveClose() {
  modalError.value = '';
  if (!cashSales.value) {
    modalError.value = 'No se pudieron cargar las facturas del turno.';
    return;
  }
  if (closeDifference.value !== 0 && !closeForm.value.notes.trim()) {
    modalError.value = 'Ingresa una nota para justificar la diferencia de caja.';
    return;
  }
  if (closeForm.value.deposit) {
    if (!closeForm.value.depositBankAccountId) {
      modalError.value = 'Selecciona la cuenta bancaria del depósito.';
      return;
    }
    if (!closeForm.value.depositReference.trim()) {
      modalError.value = 'El depósito requiere una referencia.';
      return;
    }
    if ((cashSales.value?.invoices.length || 0) > 0 && !closeForm.value.selectedInvoiceIds.length) {
      modalError.value = 'Selecciona al menos una factura para respaldar el depósito.';
      return;
    }
  }
  saving.value = true;
  try {
    await api.post(`/cash-sessions/${closeForm.value.sessionId}/close`, {
      counted_amount: closeForm.value.countedAmount,
      closed_by: 'Admin Usuario',
      notes: closeForm.value.notes || null,
      deposit: closeForm.value.deposit,
      deposit_bank_account_id: closeForm.value.deposit ? closeForm.value.depositBankAccountId : null,
      deposit_reference: closeForm.value.deposit ? closeForm.value.depositReference.trim() : null,
      cash_sale_ids: closeForm.value.deposit ? closeForm.value.selectedInvoiceIds : []
    });
    notify('Turno de caja cerrado.');
    closeOpen.value = false;
    await loadAll();
  } catch (error: any) {
    modalError.value = error.message || 'No se pudo cerrar el turno.';
  } finally {
    saving.value = false;
  }
}

onMounted(loadAll);
</script>
