<template>
  <div>
    <PageHeader
      eyebrow="Tesorería"
      :title="pageTitle"
      :subtitle="pageSubtitle"
    >
      <template #actions>
        <button type="button" class="btn btn-secondary" @click="loadAll">Recargar</button>
        <button v-if="mode === 'bancos'" type="button" class="btn btn-accent" @click="openAccountModal()">+ Nueva cuenta</button>
        <button v-if="mode === 'depositos'" type="button" class="btn btn-accent" :disabled="!activeAccounts.length" @click="openDepositModal()">+ Nuevo depósito</button>
        <button v-if="mode === 'conciliacion'" type="button" class="btn btn-accent" :disabled="!activeAccounts.length" @click="openReconciliationModal()">+ Nueva conciliación</button>
      </template>
    </PageHeader>

    <section v-if="mode !== 'conciliacion'" class="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <div class="stat-card">
        <div>
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Saldo en bancos</p>
          <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ money(totalBankBalance) }}</p>
        </div>
        <span class="rounded-lg bg-cyan-50 p-2 text-cyan-600">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
          </svg>
        </span>
      </div>
      <div class="stat-card">
        <div>
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Cuentas activas</p>
          <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ activeAccounts.length }}</p>
        </div>
        <span class="rounded-lg bg-blue-50 p-2 text-blue-600">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5m0 0v-4a2 2 0 012-2h2a2 2 0 012 2v4" />
          </svg>
        </span>
      </div>
      <div class="stat-card">
        <div>
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Transacciones pendientes</p>
          <p class="mt-1 text-2xl font-bold text-amber-600">{{ pendingTransactions }}</p>
        </div>
        <span class="rounded-lg bg-amber-50 p-2 text-amber-600">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </span>
      </div>
      <div class="stat-card">
        <div>
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Conciliaciones abiertas</p>
          <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ openReconciliations }}</p>
        </div>
        <span class="rounded-lg bg-emerald-50 p-2 text-emerald-600">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </span>
      </div>
    </section>

    <section v-if="mode !== 'conciliacion'" class="card mb-5 overflow-hidden">
      <div class="flex items-center justify-between border-b border-slate-200 p-4">
        <div>
          <h2 class="section-title">Cuentas bancarias</h2>
          <p class="mt-1 text-xs text-slate-400">Saldo actual = apertura + transacciones registradas.</p>
        </div>
        <button type="button" class="btn btn-secondary btn-sm" @click="openAccountModal()">+ Nueva cuenta</button>
      </div>
      <div class="overflow-x-auto">
        <table class="table-base min-w-[880px]">
          <thead>
            <tr>
              <th>Banco</th>
              <th>Cuenta</th>
              <th>Moneda</th>
              <th class="text-right">Apertura</th>
              <th class="text-right">Saldo actual</th>
              <th>Estado</th>
              <th class="text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="7" class="empty-row">Cargando cuentas...</td>
            </tr>
            <tr v-else-if="!accounts.length">
              <td colspan="7" class="p-0">
                <EmptyState title="No hay cuentas bancarias" description="Registra una cuenta para depositar cobros y conciliar movimientos." action-label="Nueva cuenta" @action="openAccountModal()" />
              </td>
            </tr>
            <tr v-for="account in accounts" v-else :key="account.id">
              <td>
                <p class="font-semibold text-[#273e50]">{{ account.bank_name }}</p>
                <p v-if="account.alias" class="text-xs text-slate-400">{{ account.alias }}</p>
              </td>
              <td class="font-mono text-xs">{{ account.account_number || '-' }}</td>
              <td>{{ account.currency }}</td>
              <td class="text-right">{{ money(account.opening_balance) }}</td>
              <td class="text-right font-bold text-[#273e50]">{{ money(account.current_balance) }}</td>
              <td>
                <span class="badge" :class="Number(account.is_active) === 1 ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'">
                  {{ Number(account.is_active) === 1 ? 'Activa' : 'Inactiva' }}
                </span>
              </td>
              <td>
                <div class="flex justify-end gap-1">
                  <button type="button" class="btn btn-ghost btn-sm" @click="openAccountModal(account)">Editar</button>
                  <button type="button" class="btn btn-ghost btn-sm !text-red-500 hover:!bg-red-50" @click="deleteAccount(account)">Eliminar</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section v-if="mode === 'depositos'" class="card mb-5 overflow-hidden">
      <div class="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 class="section-title">Depósitos bancarios</h2>
          <p class="mt-1 text-xs text-slate-400">Depósitos manuales y por cierre de caja.</p>
        </div>
        <button type="button" class="btn btn-accent btn-sm" :disabled="!activeAccounts.length" @click="openDepositModal()">+ Nuevo depósito</button>
      </div>
      <div class="overflow-x-auto">
        <table class="table-base min-w-[860px]">
          <thead>
            <tr>
              <th>Depósito</th>
              <th>Fecha</th>
              <th>Cuenta</th>
              <th>Origen</th>
              <th>Referencia</th>
              <th class="text-right">Monto</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!deposits.length">
              <td colspan="6" class="empty-row">No hay depósitos registrados.</td>
            </tr>
            <tr v-for="deposit in deposits" v-else :key="deposit.id" :class="focusedDepositId === deposit.id ? 'bg-teal-50' : ''">
              <td class="font-mono text-xs font-bold text-slate-700">{{ deposit.deposit_number || `DEP-${deposit.id}` }}</td>
              <td>{{ formatDate(deposit.date) }}</td>
              <td>{{ deposit.bank_name || accountName(deposit.bank_account_id) }}</td>
              <td class="capitalize">{{ deposit.source }}</td>
              <td>{{ deposit.reference || '-' }}</td>
              <td class="text-right font-bold text-emerald-600">{{ money(deposit.amount) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section v-if="mode === 'bancos'" class="card mb-5 overflow-hidden">
      <div class="flex flex-col gap-3 border-b border-slate-200 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 class="section-title">Transacciones bancarias</h2>
          <p class="mt-1 text-xs text-slate-400">Importa el estado de cuenta y concilia contra cobros, pagos y depósitos.</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <select v-model.number="accountFilter" class="select w-48" aria-label="Cuenta bancaria">
            <option :value="0">Todas las cuentas</option>
            <option v-for="account in accounts" :key="account.id" :value="account.id">{{ account.bank_name }}</option>
          </select>
          <select v-model="reconciledFilter" class="select w-36" aria-label="Estado de conciliación">
            <option value="">Todas</option>
            <option value="0">Pendientes</option>
            <option value="1">Conciliadas</option>
          </select>
          <button type="button" class="btn btn-secondary btn-sm" :disabled="!accounts.length" @click="openImportModal()">Importar CSV</button>
          <button type="button" class="btn btn-primary btn-sm" :disabled="!accountFilter" @click="autoMatch">Auto-conciliar</button>
        </div>
      </div>
      <div class="overflow-x-auto">
        <table class="table-base min-w-[980px]">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Cuenta</th>
              <th>Descripción</th>
              <th>Referencia</th>
              <th>Tipo</th>
              <th class="text-right">Monto</th>
              <th>Origen</th>
              <th>Comprobante</th>
              <th>Estado</th>
              <th class="text-right">Acción</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="10" class="empty-row">Cargando transacciones...</td>
            </tr>
            <tr v-else-if="!filteredTransactions.length">
              <td colspan="10" class="empty-row">No hay transacciones bancarias.</td>
            </tr>
            <tr v-for="transaction in filteredTransactions" v-else :key="transaction.id">
              <td>{{ formatDate(transaction.date) }}</td>
              <td>{{ transaction.bank_name || accountName(transaction.bank_account_id) }}</td>
              <td>{{ transaction.description || '-' }}</td>
              <td>{{ transaction.reference || '-' }}</td>
              <td>
                <span class="badge" :class="transaction.direction === 'credito' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'">
                  {{ transaction.direction === 'credito' ? 'Crédito' : 'Débito' }}
                </span>
              </td>
              <td class="text-right font-bold" :class="transaction.direction === 'credito' ? 'text-emerald-600' : 'text-red-600'">{{ money(transaction.amount) }}</td>
              <td>{{ transaction.source_label || transaction.source }}</td>
              <td>
                <button v-if="transaction.payment_number && transaction.payment_id" type="button" class="font-mono text-xs font-semibold text-[#00b3a0] hover:underline" :title="`Ver comprobante ${transaction.payment_number}`" @click="openPaymentDetail(transaction.payment_id)">
                  {{ transaction.payment_number }}
                </button>
                <span v-else class="text-xs text-slate-400">-</span>
              </td>
              <td>
                <span class="badge" :class="Number(transaction.reconciled) === 1 ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'">
                  {{ Number(transaction.reconciled) === 1 ? 'Conciliada' : 'Pendiente' }}
                </span>
              </td>
              <td class="text-right">
                <template v-if="Number(transaction.is_statement) === 1">
                  <button v-if="Number(transaction.reconciled) !== 1" type="button" class="btn btn-ghost btn-sm" @click="openMatchModal(transaction)">Conciliar</button>
                  <span v-else class="text-xs text-slate-400">-</span>
                </template>
                <span v-else class="text-xs" :class="Number(transaction.reconciled) === 1 ? 'text-emerald-600' : 'text-slate-400'">
                  {{ Number(transaction.reconciled) === 1 ? 'Conciliado' : 'Sistema' }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section v-if="mode === 'conciliacion' || mode === 'bancos'" class="card overflow-hidden">
      <div class="flex items-center justify-between border-b border-slate-200 p-4">
        <div>
          <h2 class="section-title">Conciliaciones bancarias</h2>
          <p class="mt-1 text-xs text-slate-400">Selecciona movimientos del período, revisa el tránsito y cierra la conciliación.</p>
        </div>
        <button type="button" class="btn btn-accent btn-sm" :disabled="!activeAccounts.length" @click="openReconciliationModal()">+ Nueva conciliación</button>
      </div>
      <div class="overflow-x-auto">
        <table class="table-base min-w-[1180px]">
          <thead>
            <tr>
              <th>Cuenta</th>
              <th>Período</th>
              <th class="text-right">Saldo inicial</th>
              <th class="text-center">Movs.</th>
              <th class="text-right">Débitos</th>
              <th class="text-right">Créditos</th>
              <th class="text-right">Saldo final</th>
              <th class="text-right">En tránsito</th>
              <th class="text-center">Pendientes</th>
              <th>Estado</th>
              <th class="text-right">Acción</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!reconciliations.length">
              <td colspan="11" class="empty-row">No hay conciliaciones registradas.</td>
            </tr>
            <tr v-for="row in reconciliations" v-else :key="row.id">
              <td>
                <p class="font-semibold text-[#273e50]">{{ row.bank_name || accountName(row.bank_account_id) }}</p>
                <p class="font-mono text-[11px] text-slate-400">{{ row.account_number || '-' }}</p>
              </td>
              <td>
                <p>{{ formatDate(row.period_start) }} → {{ formatDate(row.period_end) }}</p>
                <p v-if="row.notes" class="max-w-[220px] text-xs text-slate-400">{{ row.notes }}</p>
              </td>
              <td class="text-right">{{ money(row.opening_balance ?? row.statement_opening) }}</td>
              <td class="text-center">{{ row.movement_count || row.item_count || 0 }}</td>
              <td class="text-right text-red-600">{{ money(row.total_debits) }}</td>
              <td class="text-right text-emerald-600">{{ money(row.total_credits) }}</td>
              <td class="text-right font-bold text-[#273e50]">{{ money(row.closing_balance ?? row.statement_closing) }}</td>
              <td class="text-right font-bold" :class="Math.abs(Number(row.transit_amount ?? row.difference)) <= 0.01 ? 'text-emerald-600' : 'text-amber-600'">
                {{ money(row.transit_amount ?? row.difference) }}
              </td>
              <td class="text-center">
                <span class="badge" :class="Number(row.pending_count || 0) ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'">{{ row.pending_count || 0 }}</span>
              </td>
              <td>
                <span class="badge" :class="row.status === 'Cerrada' ? 'bg-slate-100 text-slate-500' : 'bg-amber-50 text-amber-700'">{{ row.status }}</span>
              </td>
              <td class="text-right">
                <div class="flex justify-end gap-1">
                  <button type="button" class="btn btn-ghost btn-sm" @click="printReconciliation(row)">Imprimir</button>
                  <button v-if="row.status !== 'Cerrada'" type="button" class="btn btn-ghost btn-sm" @click="openCloseReconciliation(row)">Cerrar</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <div v-if="accountOpen" class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/40 p-4 sm:p-8" @click.self="accountOpen = false">
      <form class="card w-full max-w-2xl" @submit.prevent="saveAccount">
        <div class="flex items-start justify-between border-b border-slate-200 p-5">
          <h2 class="text-lg font-bold text-[#273e50]">{{ accountForm.id ? 'Editar cuenta bancaria' : 'Nueva cuenta bancaria' }}</h2>
          <button type="button" class="icon-btn" aria-label="Cerrar" @click="accountOpen = false">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <div class="space-y-4 p-5">
          <p v-if="modalError" class="rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{{ modalError }}</p>
          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label class="label" for="bank-name">Banco</label>
              <input id="bank-name" v-model="accountForm.bank_name" type="text" class="input" required />
            </div>
            <div>
              <label class="label" for="bank-alias">Alias</label>
              <input id="bank-alias" v-model="accountForm.alias" type="text" class="input" />
            </div>
            <div>
              <label class="label" for="bank-account">Número de cuenta</label>
              <input id="bank-account" v-model="accountForm.account_number" type="text" class="input" />
            </div>
            <div>
              <label class="label" for="bank-currency">Moneda</label>
              <select id="bank-currency" v-model="accountForm.currency" class="select">
                <option value="DOP">DOP</option>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
              </select>
            </div>
            <div>
              <label class="label" for="bank-opening">Saldo inicial</label>
              <input id="bank-opening" v-model.number="accountForm.opening_balance" type="number" step="0.01" class="input text-right" />
            </div>
            <label class="flex items-end gap-2 pb-3 text-sm font-medium text-slate-700">
              <input v-model="accountForm.is_active" type="checkbox" class="h-4 w-4 rounded border-slate-300" />
              Cuenta activa
            </label>
          </div>
        </div>
        <div class="flex justify-end gap-2 border-t border-slate-200 p-5">
          <button type="button" class="btn btn-secondary" @click="accountOpen = false">Cancelar</button>
          <button type="submit" class="btn btn-primary" :disabled="saving">{{ saving ? 'Guardando...' : 'Guardar cuenta' }}</button>
        </div>
      </form>
    </div>

    <div v-if="depositOpen" class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/40 p-4 sm:p-8" @click.self="depositOpen = false">
      <form class="card w-full max-w-xl" @submit.prevent="saveDeposit">
        <div class="flex items-start justify-between border-b border-slate-200 p-5">
          <h2 class="text-lg font-bold text-[#273e50]">Nuevo depósito bancario</h2>
          <button type="button" class="icon-btn" aria-label="Cerrar" @click="depositOpen = false">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <div class="space-y-4 p-5">
          <p v-if="modalError" class="rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{{ modalError }}</p>
          <div>
            <label class="label" for="deposit-account">Cuenta bancaria</label>
            <select id="deposit-account" v-model.number="depositForm.bank_account_id" class="select" required>
              <option :value="0" disabled>Seleccione una cuenta</option>
              <option v-for="account in activeAccounts" :key="account.id" :value="account.id">{{ account.bank_name }}</option>
            </select>
          </div>
          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label class="label" for="deposit-date">Fecha</label>
              <input id="deposit-date" v-model="depositForm.date" type="date" class="input" required />
            </div>
            <div>
              <label class="label" for="deposit-amount">Monto</label>
              <input id="deposit-amount" v-model.number="depositForm.amount" type="number" min="0.01" step="0.01" class="input text-right" required />
            </div>
          </div>
          <div>
            <label class="label" for="deposit-reference">Referencia</label>
            <input id="deposit-reference" v-model="depositForm.reference" type="text" class="input" required />
          </div>
          <div>
            <label class="label" for="deposit-notes">Notas</label>
            <input id="deposit-notes" v-model="depositForm.notes" type="text" class="input" />
          </div>
        </div>
        <div class="flex justify-end gap-2 border-t border-slate-200 p-5">
          <button type="button" class="btn btn-secondary" @click="depositOpen = false">Cancelar</button>
          <button type="submit" class="btn btn-primary" :disabled="saving">{{ saving ? 'Guardando...' : 'Registrar depósito' }}</button>
        </div>
      </form>
    </div>

    <div v-if="importOpen" class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/40 p-4 sm:p-8" @click.self="importOpen = false">
      <form class="card w-full max-w-2xl" @submit.prevent="importTransactions">
        <div class="flex items-start justify-between border-b border-slate-200 p-5">
          <div>
            <h2 class="text-lg font-bold text-[#273e50]">Importar transacciones</h2>
            <p class="mt-1 text-xs text-slate-400">Una fila por movimiento: fecha, descripción, referencia, monto.</p>
          </div>
          <button type="button" class="icon-btn" aria-label="Cerrar" @click="importOpen = false">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <div class="space-y-4 p-5">
          <p v-if="modalError" class="rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{{ modalError }}</p>
          <div>
            <label class="label" for="import-account">Cuenta bancaria</label>
            <select id="import-account" v-model.number="importForm.bank_account_id" class="select" required>
              <option :value="0" disabled>Seleccione una cuenta</option>
              <option v-for="account in activeAccounts" :key="account.id" :value="account.id">{{ account.bank_name }}</option>
            </select>
          </div>
          <div>
            <label class="label" for="import-text">Filas CSV / separadas por coma o punto y coma</label>
            <textarea id="import-text" v-model="importForm.text" class="textarea font-mono text-xs" rows="8" placeholder="2026-11-12,Transferencia cliente,REF-001,1500.00&#10;2026-11-12,Comisión bancaria,COM-01,-50.00"></textarea>
            <p class="field-hint">Los montos negativos se registran como débito y los positivos como crédito.</p>
          </div>
        </div>
        <div class="flex justify-end gap-2 border-t border-slate-200 p-5">
          <button type="button" class="btn btn-secondary" @click="importOpen = false">Cancelar</button>
          <button type="submit" class="btn btn-primary" :disabled="saving">{{ saving ? 'Importando...' : 'Importar filas' }}</button>
        </div>
      </form>
    </div>

    <div v-if="matchOpen && matchTransaction" class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/40 p-4 sm:p-8" @click.self="matchOpen = false">
      <form class="card w-full max-w-xl" @submit.prevent="saveMatch">
        <div class="flex items-start justify-between border-b border-slate-200 p-5">
          <div>
            <h2 class="text-lg font-bold text-[#273e50]">Conciliar movimiento del extracto</h2>
            <p class="mt-1 text-xs text-slate-400">{{ matchTransaction.detail_label || matchTransaction.description || 'Transacción' }} · {{ money(matchTransaction.amount) }}</p>
          </div>
          <button type="button" class="icon-btn" aria-label="Cerrar" @click="matchOpen = false">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <div class="space-y-4 p-5">
          <p v-if="modalError" class="rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{{ modalError }}</p>
          <p class="field-hint">Selecciona el cobro, pago o depósito del sistema que corresponde a este movimiento.</p>
          <div v-if="matchLoading" class="empty-row">Buscando movimientos del sistema...</div>
          <div v-else-if="!matchCandidates.length" class="empty-row">No hay movimientos pendientes de esta cuenta y sentido.</div>
          <div v-else class="max-h-80 space-y-2 overflow-y-auto">
            <label
              v-for="candidate in matchCandidates"
              :key="candidate.id"
              class="flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition"
              :class="Number(matchForm.matchedId) === Number(candidate.id) ? 'border-[#273e50] bg-slate-50' : 'border-slate-200 hover:bg-slate-50'"
            >
              <input v-model.number="matchForm.matchedId" type="radio" :value="candidate.id" class="mt-1 h-4 w-4" />
              <div class="min-w-0 flex-1">
                <p class="font-semibold text-[#273e50]">{{ candidate.detail_label || candidate.description || `Movimiento #${candidate.id}` }}</p>
                <p class="mt-1 text-xs text-slate-400">{{ formatDate(candidate.date) }} · {{ candidate.source_label || candidate.source }} · {{ candidate.reference || 'Sin referencia' }}</p>
              </div>
              <div class="text-right">
                <p class="font-bold" :class="candidate.direction === 'credito' ? 'text-emerald-600' : 'text-red-600'">{{ money(candidate.amount) }}</p>
                <span v-if="matchAmountMatches(candidate)" class="badge bg-emerald-50 text-emerald-700">Monto coincide</span>
              </div>
            </label>
          </div>
        </div>
        <div class="flex justify-end gap-2 border-t border-slate-200 p-5">
          <button type="button" class="btn btn-secondary" @click="matchOpen = false">Cancelar</button>
          <button type="submit" class="btn btn-primary" :disabled="saving || !matchForm.matchedId">{{ saving ? 'Conciliando...' : 'Conciliar' }}</button>
        </div>
      </form>
    </div>

    <div v-if="reconciliationOpen" class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/40 p-4 sm:p-8" @click.self="reconciliationOpen = false">
      <form class="card w-full max-w-5xl" @submit.prevent="saveReconciliation">
        <div class="flex items-start justify-between border-b border-slate-200 p-5">
          <div>
            <h2 class="text-lg font-bold text-[#273e50]">Nueva conciliación bancaria</h2>
            <p class="mt-1 text-xs text-slate-400">Selecciona los movimientos generados por documentos. No se digitan saldos.</p>
          </div>
          <button type="button" class="icon-btn" aria-label="Cerrar" @click="reconciliationOpen = false">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <div class="space-y-4 p-5">
          <p v-if="modalError" class="rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{{ modalError }}</p>
          <div class="grid gap-4 sm:grid-cols-3">
            <div>
              <label class="label" for="recon-account">Cuenta bancaria</label>
              <select id="recon-account" v-model.number="reconciliationForm.bank_account_id" class="select" required @change="loadReconciliationPreview">
                <option :value="0" disabled>Seleccione una cuenta</option>
                <option v-for="account in activeAccounts" :key="account.id" :value="account.id">{{ account.bank_name }}</option>
              </select>
            </div>
            <div>
              <label class="label" for="recon-start">Inicio del período</label>
              <input id="recon-start" v-model="reconciliationForm.period_start" type="date" class="input" required @change="loadReconciliationPreview" />
            </div>
            <div>
              <label class="label" for="recon-end">Fin del período</label>
              <input id="recon-end" v-model="reconciliationForm.period_end" type="date" class="input" required @change="loadReconciliationPreview" />
            </div>
          </div>

          <div v-if="reconciliationPreviewLoading" class="empty-row">Cargando movimientos del período...</div>
          <template v-else-if="reconciliationPreview">
            <div class="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
              <div class="rounded-lg bg-slate-50 p-3">
                <p class="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Saldo inicial</p>
                <p class="mt-1 text-lg font-bold text-[#273e50]">{{ money(reconciliationOpening) }}</p>
              </div>
              <div class="rounded-lg bg-slate-50 p-3">
                <p class="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Total movimientos</p>
                <p class="mt-1 text-lg font-bold text-[#273e50]">{{ selectedReconciliationCount }} / {{ previewMovements.length }}</p>
              </div>
              <div class="rounded-lg bg-slate-50 p-3">
                <p class="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Débitos</p>
                <p class="mt-1 text-lg font-bold text-red-600">{{ money(selectedReconciliationDebits) }}</p>
              </div>
              <div class="rounded-lg bg-slate-50 p-3">
                <p class="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Créditos</p>
                <p class="mt-1 text-lg font-bold text-emerald-600">{{ money(selectedReconciliationCredits) }}</p>
              </div>
              <div class="rounded-lg bg-slate-50 p-3">
                <p class="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Saldo final</p>
                <p class="mt-1 text-lg font-bold text-[#273e50]">{{ money(reconciliationClosing) }}</p>
              </div>
              <div class="rounded-lg bg-amber-50 p-3">
                <p class="text-[10px] font-semibold uppercase tracking-wider text-amber-600">Valor en tránsito</p>
                <p class="mt-1 text-lg font-bold text-amber-700">{{ money(reconciliationTransit) }}</p>
              </div>
            </div>

            <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p class="text-xs text-slate-500">Cobros/recibos de ingreso, pagos a factura y depósitos de caja del período.</p>
              <div class="flex gap-2">
                <button type="button" class="btn btn-secondary btn-sm" @click="selectAllReconciliationMovements">Seleccionar todos</button>
                <button type="button" class="btn btn-secondary btn-sm" @click="clearReconciliationSelection">Limpiar selección</button>
              </div>
            </div>

            <div class="max-h-80 overflow-auto rounded-lg border border-slate-200">
              <table class="table-base min-w-[900px]">
                <thead>
                  <tr>
                    <th class="w-10"></th>
                    <th>Fecha</th>
                    <th>Documento</th>
                    <th>Detalle</th>
                    <th>Origen</th>
                    <th class="text-right">Débito</th>
                    <th class="text-right">Crédito</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="!previewMovements.length">
                    <td colspan="8" class="empty-row">No hay movimientos del sistema en este período.</td>
                  </tr>
                  <tr v-for="movement in previewMovements" v-else :key="movement.id" :class="isReconciliationSelected(movement) ? 'bg-emerald-50/40' : ''">
                    <td>
                      <input
                        type="checkbox"
                        class="h-4 w-4 rounded border-slate-300"
                        :checked="isReconciliationSelected(movement)"
                        :disabled="Number(movement.reconciled) === 1"
                        @change="toggleReconciliationMovement(movement)"
                      />
                    </td>
                    <td>{{ formatDate(movement.date) }}</td>
                    <td>
                      <p class="font-semibold text-[#273e50]">{{ movement.document_number || movement.reference || `#${movement.id}` }}</p>
                      <p v-if="movement.party_name" class="text-xs text-slate-400">{{ movement.party_name }}</p>
                    </td>
                    <td>
                      <p>{{ movement.detail_label || movement.description || '-' }}</p>
                      <p v-if="movement.invoice_numbers" class="text-xs text-slate-400">Factura {{ movement.invoice_numbers }}</p>
                    </td>
                    <td>
                      <span class="badge bg-slate-100 text-slate-600">{{ movement.source_label || movement.source }}</span>
                    </td>
                    <td class="text-right font-bold text-red-600">{{ movement.direction === 'debito' ? money(movement.amount) : '-' }}</td>
                    <td class="text-right font-bold text-emerald-600">{{ movement.direction === 'credito' ? money(movement.amount) : '-' }}</td>
                    <td>
                      <span v-if="Number(movement.reconciled) === 1" class="badge bg-slate-100 text-slate-500">Ya conciliado</span>
                      <span v-else class="badge" :class="isReconciliationSelected(movement) ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'">
                        {{ isReconciliationSelected(movement) ? 'Incluido' : 'En tránsito' }}
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </template>
          <div v-else class="empty-row">Selecciona una cuenta y un período para cargar los movimientos.</div>

          <div>
            <label class="label" for="recon-notes">Notas</label>
            <textarea id="recon-notes" v-model="reconciliationForm.notes" class="textarea" rows="2" placeholder="Opcional al crear; obligatoria al cerrar con partidas en tránsito."></textarea>
          </div>
        </div>
        <div class="flex justify-end gap-2 border-t border-slate-200 p-5">
          <button type="button" class="btn btn-secondary" @click="reconciliationOpen = false">Cancelar</button>
          <button type="submit" class="btn btn-primary" :disabled="saving || !selectedReconciliationCount">
            {{ saving ? 'Guardando...' : 'Crear conciliación' }}
          </button>
        </div>
      </form>
    </div>

    <div v-if="closeOpen && closingReconciliation" class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/40 p-4 sm:p-8" @click.self="closeOpen = false">
      <form class="card w-full max-w-xl" @submit.prevent="saveCloseReconciliation">
        <div class="flex items-start justify-between border-b border-slate-200 p-5">
          <div>
            <h2 class="text-lg font-bold text-[#273e50]">Cerrar conciliación</h2>
            <p class="mt-1 text-xs text-slate-400">{{ formatDate(closingReconciliation.period_start) }} → {{ formatDate(closingReconciliation.period_end) }} · {{ closingReconciliation.bank_name || accountName(closingReconciliation.bank_account_id) }}</p>
          </div>
          <button type="button" class="icon-btn" aria-label="Cerrar" @click="closeOpen = false">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <div class="space-y-4 p-5">
          <p v-if="modalError" class="rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{{ modalError }}</p>
          <div class="grid gap-3 sm:grid-cols-3">
            <div class="rounded-lg bg-slate-50 p-3">
              <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Saldo final</p>
              <p class="mt-1 text-lg font-bold text-[#273e50]">{{ money(closingReconciliation.closing_balance ?? closingReconciliation.statement_closing) }}</p>
            </div>
            <div class="rounded-lg bg-slate-50 p-3">
              <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Valor en tránsito</p>
              <p class="mt-1 text-lg font-bold" :class="Math.abs(Number(closingReconciliation.transit_amount ?? closingReconciliation.difference)) <= 0.01 ? 'text-emerald-600' : 'text-amber-600'">
                {{ money(closingReconciliation.transit_amount ?? closingReconciliation.difference) }}
              </p>
            </div>
            <div class="rounded-lg bg-slate-50 p-3">
              <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Partidas pendientes</p>
              <p class="mt-1 text-lg font-bold text-amber-600">{{ closingReconciliation.pending_count || 0 }}</p>
            </div>
          </div>
          <div>
            <label class="label" for="close-notes">Nota de cierre</label>
            <textarea id="close-notes" v-model="closeForm.notes" class="textarea" rows="3" :required="Math.abs(Number(closingReconciliation.transit_amount ?? closingReconciliation.difference)) > 0.01 || Number(closingReconciliation.pending_count || 0) > 0"></textarea>
            <p class="field-hint">Obligatoria cuando hay valor en tránsito o partidas pendientes.</p>
          </div>
        </div>
        <div class="flex justify-end gap-2 border-t border-slate-200 p-5">
          <button type="button" class="btn btn-secondary" @click="closeOpen = false">Cancelar</button>
          <button type="submit" class="btn btn-primary" :disabled="saving">{{ saving ? 'Cerrando...' : 'Cerrar conciliación' }}</button>
        </div>
      </form>
    </div>

    <div v-if="paymentDetailOpen" class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/40 p-4 sm:p-8" @click.self="paymentDetailOpen = false">
      <div class="card w-full max-w-3xl">
        <div class="flex items-start justify-between gap-4 border-b border-slate-200 p-5">
          <div>
            <h2 class="text-lg font-bold text-[#273e50]">{{ paymentDetail?.payment_number || 'Detalle del pago' }}</h2>
            <p class="mt-1 text-xs text-slate-400">Comprobante de pago a proveedor vinculado a este movimiento bancario.</p>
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
              Comprobante vinculado al movimiento bancario. Total aplicado:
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
import type { BankAccount, BankDeposit, BankReconciliation, BankReconciliationDetail, BankReconciliationPreview, BankTransaction, SupplierPayment } from '../../types';
import PageHeader from '../../components/PageHeader.vue';
import EmptyState from '../../components/EmptyState.vue';
import StatusBadge from '../../components/StatusBadge.vue';
import DocumentRelationsTabs from '../../components/accounting/DocumentRelationsTabs.vue';

const props = withDefaults(defineProps<{ mode?: 'bancos' | 'depositos' | 'conciliacion' }>(), { mode: 'bancos' });
const route = useRoute();

const mode = computed(() => props.mode);
const focusedDepositId = Number(route.query.open || 0);
const loading = ref(false);
const saving = ref(false);
const modalError = ref('');
const accounts = ref<BankAccount[]>([]);
const deposits = ref<BankDeposit[]>([]);
const transactions = ref<BankTransaction[]>([]);
const reconciliations = ref<BankReconciliation[]>([]);
const accountFilter = ref(0);
const reconciledFilter = ref('');

const accountOpen = ref(false);
const accountForm = ref(createAccountForm());
const depositOpen = ref(false);
const depositForm = ref(createDepositForm());
const importOpen = ref(false);
const importForm = ref({ bank_account_id: 0, text: '' });
const matchOpen = ref(false);
const matchTransaction = ref<BankTransaction | null>(null);
const matchCandidates = ref<BankTransaction[]>([]);
const matchLoading = ref(false);
const matchForm = ref({ matchedId: 0 });
const paymentDetailOpen = ref(false);
const paymentDetail = ref<SupplierPayment | null>(null);
const paymentDetailLoading = ref(false);
const reconciliationOpen = ref(false);
const reconciliationForm = ref(createReconciliationForm());
const reconciliationPreview = ref<BankReconciliationPreview | null>(null);
const reconciliationPreviewLoading = ref(false);
const selectedReconciliationIds = ref<number[]>([]);
const reconciliationAccountId = ref(0);
const reconciliationFrom = ref(monthStart());
const reconciliationTo = ref(today());
const closeOpen = ref(false);
const closingReconciliation = ref<BankReconciliation | null>(null);
const closeForm = ref({ notes: '' });

const pageTitle = computed(() => {
  if (mode.value === 'depositos') return 'Depósitos bancarios';
  if (mode.value === 'conciliacion') return 'Conciliación bancaria';
  return 'Cuentas bancarias';
});

const pageSubtitle = computed(() => {
  if (mode.value === 'depositos') return 'Registra depósitos manuales y consulta los depósitos por cierre de caja.';
  if (mode.value === 'conciliacion') return 'Consulta, crea y cierra las conciliaciones bancarias por cuenta y período.';
  return 'Administra cuentas, saldos y movimientos bancarios de la empresa.';
});

const activeAccounts = computed(() => accounts.value.filter((account) => Number(account.is_active) === 1));
const totalBankBalance = computed(() => round2(accounts.value.reduce((total, account) => total + Number(account.current_balance || 0), 0)));
const pendingTransactions = computed(() => transactions.value.filter((transaction) => Number(transaction.reconciled) !== 1).length);
const openReconciliations = computed(() => reconciliations.value.filter((row) => row.status !== 'Cerrada').length);

const filteredTransactions = computed(() => {
  return transactions.value.filter((transaction) => {
    if (accountFilter.value && Number(transaction.bank_account_id) !== Number(accountFilter.value)) return false;
    if (reconciledFilter.value === '0' && Number(transaction.reconciled) === 1) return false;
    if (reconciledFilter.value === '1' && Number(transaction.reconciled) !== 1) return false;
    return true;
  });
});

const previewMovements = computed(() => reconciliationPreview.value?.movements || []);
const selectedReconciliationMovements = computed(() =>
  previewMovements.value.filter((movement) => selectedReconciliationIds.value.includes(Number(movement.id)))
);
const selectedReconciliationCount = computed(() => selectedReconciliationMovements.value.length);
const selectedReconciliationCredits = computed(() => round2(selectedReconciliationMovements.value
  .filter((movement) => movement.direction === 'credito')
  .reduce((total, movement) => total + Number(movement.amount || 0), 0)));
const selectedReconciliationDebits = computed(() => round2(selectedReconciliationMovements.value
  .filter((movement) => movement.direction === 'debito')
  .reduce((total, movement) => total + Number(movement.amount || 0), 0)));
const selectedReconciliationNet = computed(() => round2(selectedReconciliationCredits.value - selectedReconciliationDebits.value));
const reconciliationOpening = computed(() => Number(reconciliationPreview.value?.opening_balance || 0));
const reconciliationClosing = computed(() => round2(reconciliationOpening.value + selectedReconciliationNet.value));
const reconciliationTransit = computed(() => round2(previewMovements.value
  .filter((movement) => !selectedReconciliationIds.value.includes(Number(movement.id)))
  .reduce((total, movement) => total + (movement.direction === 'credito' ? Number(movement.amount || 0) : -Number(movement.amount || 0)), 0)));

function today() {
  return new Date().toISOString().slice(0, 10);
}

function monthStart() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
}

function matchAmountMatches(candidate: BankTransaction) {
  if (!matchTransaction.value) return false;
  return Math.abs(Number(candidate.amount) - Number(matchTransaction.value.amount)) <= 0.01;
}

function createAccountForm() {
  return { id: 0, bank_name: '', alias: '', account_number: '', currency: 'DOP', opening_balance: 0, is_active: true };
}

function createDepositForm() {
  return { bank_account_id: 0, date: today(), amount: 0, reference: '', notes: '' };
}

function createReconciliationForm() {
  const now = new Date();
  return {
    bank_account_id: 0,
    period_start: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`,
    period_end: today(),
    notes: ''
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

function accountName(id: number) {
  const account = accounts.value.find((item) => Number(item.id) === Number(id));
  return account ? account.bank_name : `Cuenta #${id}`;
}

function selectedBankId() {
  return mode.value === 'conciliacion' ? reconciliationAccountId.value : accountFilter.value;
}

async function loadReconciliationPreview() {
  const form = reconciliationForm.value;
  if (!form.bank_account_id || !form.period_start || !form.period_end) {
    reconciliationPreview.value = null;
    selectedReconciliationIds.value = [];
    return;
  }
  reconciliationPreviewLoading.value = true;
  modalError.value = '';
  try {
    const params = new URLSearchParams({
      bank_account_id: String(form.bank_account_id),
      from: form.period_start,
      to: form.period_end
    });
    const data = await api.get(`/bank-reconciliations/preview?${params.toString()}`) as BankReconciliationPreview | null;
    reconciliationPreview.value = data;
    selectedReconciliationIds.value = (data?.movements || []).map((movement) => Number(movement.id));
  } catch (error: any) {
    reconciliationPreview.value = null;
    selectedReconciliationIds.value = [];
    modalError.value = error.message || 'No se pudieron cargar los movimientos del período.';
  } finally {
    reconciliationPreviewLoading.value = false;
  }
}

function isReconciliationSelected(movement: BankTransaction) {
  return selectedReconciliationIds.value.includes(Number(movement.id));
}

function toggleReconciliationMovement(movement: BankTransaction) {
  if (Number(movement.reconciled) === 1) return;
  const id = Number(movement.id);
  if (selectedReconciliationIds.value.includes(id)) {
    selectedReconciliationIds.value = selectedReconciliationIds.value.filter((value) => value !== id);
  } else {
    selectedReconciliationIds.value = [...selectedReconciliationIds.value, id];
  }
}

function selectAllReconciliationMovements() {
  selectedReconciliationIds.value = previewMovements.value.map((movement) => Number(movement.id));
}

function clearReconciliationSelection() {
  selectedReconciliationIds.value = previewMovements.value
    .filter((movement) => Number(movement.reconciled) === 1)
    .map((movement) => Number(movement.id));
}

function escapeHtml(value: unknown) {
  const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value ?? '').replace(/[&<>"']/g, (character) => entities[character] || character);
}

async function printReconciliation(row: BankReconciliation) {
  const printWindow = window.open('', '_blank', 'width=1100,height=800');
  if (!printWindow) {
    notify('Permite las ventanas emergentes para imprimir la conciliación.', 'warning');
    return;
  }
  printWindow.document.write('<p style="font-family:sans-serif;padding:24px">Generando conciliación...</p>');
  try {
    const detail = await api.get(`/bank-reconciliations/${row.id}`) as BankReconciliationDetail | null;
    if (!detail) throw new Error('No se encontró la conciliación.');
    const rows = (detail.items || []).map((item) => `
      <tr>
        <td>${escapeHtml(formatDate(item.date))}</td>
        <td>${escapeHtml(item.document_number || item.reference || '-')}</td>
        <td>${escapeHtml(item.description || '-')}</td>
        <td>${escapeHtml(item.party_name || '-')}</td>
        <td>${escapeHtml(item.source_label || item.source || '-')}</td>
        <td class="right">${item.direction === 'debito' ? money(item.amount) : ''}</td>
        <td class="right">${item.direction === 'credito' ? money(item.amount) : ''}</td>
      </tr>
    `).join('');
    const pendingRows = (detail.pending_movements || []).map((movement) => `
      <tr>
        <td>${escapeHtml(formatDate(movement.date))}</td>
        <td>${escapeHtml(movement.document_number || movement.reference || '-')}</td>
        <td>${escapeHtml(movement.detail_label || movement.description || '-')}</td>
        <td>${escapeHtml(movement.source_label || movement.source || '-')}</td>
        <td class="right">${movement.direction === 'debito' ? money(movement.amount) : ''}</td>
        <td class="right">${movement.direction === 'credito' ? money(movement.amount) : ''}</td>
      </tr>
    `).join('');
    const pendingSection = pendingRows ? `
      <h2>Partidas en tránsito</h2>
      <table>
        <thead><tr><th>Fecha</th><th>Documento</th><th>Detalle</th><th>Origen</th><th class="right">Débito</th><th class="right">Crédito</th></tr></thead>
        <tbody>${pendingRows}</tbody>
      </table>
    ` : '';
    const html = `<!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="utf-8" />
        <title>Conciliación bancaria ${escapeHtml(detail.id)}</title>
        <style>
          @page { size: A4 landscape; margin: 12mm; }
          * { box-sizing: border-box; }
          body { font-family: Arial, Helvetica, sans-serif; color: #1f2937; margin: 0; padding: 24px; font-size: 12px; }
          h1 { font-size: 20px; margin: 0 0 4px; color: #273e50; }
          h2 { font-size: 14px; margin: 22px 0 8px; color: #273e50; }
          .muted { color: #64748b; }
          .meta { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px 28px; margin-top: 12px; }
          .summary { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 8px; margin-top: 16px; }
          .summary div { border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px; }
          .summary span { display: block; color: #64748b; font-size: 10px; text-transform: uppercase; letter-spacing: .04em; }
          .summary strong { display: block; margin-top: 4px; font-size: 14px; }
          table { width: 100%; border-collapse: collapse; margin-top: 8px; }
          th, td { border: 1px solid #cbd5e1; padding: 6px; text-align: left; vertical-align: top; }
          th { background: #f1f5f9; font-size: 10px; text-transform: uppercase; letter-spacing: .04em; }
          tfoot td { font-weight: bold; background: #f8fafc; }
          .right { text-align: right; white-space: nowrap; }
          .notes { margin-top: 20px; border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px; min-height: 48px; }
          .signatures { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 60px; margin-top: 70px; }
          .signature { border-top: 1px solid #334155; padding-top: 6px; text-align: center; }
        </style>
      </head>
      <body>
        <h1>Conciliación bancaria</h1>
        <p class="muted">Documento generado el ${escapeHtml(new Date().toLocaleString('es-DO'))}</p>
        <div class="meta">
          <div><strong>Banco:</strong> ${escapeHtml(detail.bank_name || '-')}</div>
          <div><strong>Cuenta:</strong> ${escapeHtml(detail.account_number || '-')}</div>
          <div><strong>Período:</strong> ${escapeHtml(formatDate(detail.period_start))} al ${escapeHtml(formatDate(detail.period_end))}</div>
          <div><strong>Estado:</strong> ${escapeHtml(detail.status)}</div>
        </div>
        <div class="summary">
          <div><span>Saldo inicial</span><strong>${money(detail.opening_balance)}</strong></div>
          <div><span>Total movimientos</span><strong>${Number(detail.movement_count || 0)}</strong></div>
          <div><span>Débitos</span><strong>${money(detail.total_debits)}</strong></div>
          <div><span>Créditos</span><strong>${money(detail.total_credits)}</strong></div>
          <div><span>Saldo final</span><strong>${money(detail.closing_balance)}</strong></div>
          <div><span>Valor en tránsito</span><strong>${money(detail.transit_amount)}</strong></div>
        </div>
        <h2>Movimientos conciliados</h2>
        <table>
          <thead><tr><th>Fecha</th><th>Documento</th><th>Detalle</th><th>Tercero</th><th>Origen</th><th class="right">Débito</th><th class="right">Crédito</th></tr></thead>
          <tbody>${rows || '<tr><td colspan="7">Sin movimientos seleccionados.</td></tr>'}</tbody>
          <tfoot><tr><td colspan="5">Totales</td><td class="right">${money(detail.total_debits)}</td><td class="right">${money(detail.total_credits)}</td></tr></tfoot>
        </table>
        ${pendingSection}
        <div class="notes"><strong>Valor en tránsito:</strong> ${money(detail.transit_amount)}<br /><strong>Notas:</strong> ${escapeHtml(detail.notes || '-')}</div>
        <div class="signatures">
          <div class="signature">Elaborado por</div>
          <div class="signature">Revisado / aprobado por</div>
        </div>
      </body>
      </html>`;
    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => printWindow.print(), 300);
  } catch (error: any) {
    printWindow.document.body.innerHTML = `<p style="font-family:sans-serif;padding:24px;color:#b91c1c">${escapeHtml(error.message || 'No se pudo generar la conciliación.')}</p>`;
    notify(error.message || 'No se pudo imprimir la conciliación', 'error');
  }
}

async function loadAll() {
  loading.value = true;
  try {
    const [accountRows, depositRows, transactionRows, reconciliationRows] = await Promise.all([
      api.get('/bank-accounts') as Promise<BankAccount[]>,
      api.get('/bank-deposits') as Promise<BankDeposit[]>,
      api.get('/bank-transactions') as Promise<BankTransaction[]>,
      api.get('/bank-reconciliations') as Promise<BankReconciliation[]>
    ]);
    accounts.value = accountRows;
    deposits.value = depositRows;
    transactions.value = transactionRows;
    reconciliations.value = reconciliationRows;
    if (!accountFilter.value && accountRows.length) accountFilter.value = accountRows[0].id;
    if (!reconciliationAccountId.value && accountRows.length) {
      reconciliationAccountId.value = accountRows.find((account) => Number(account.is_active) === 1)?.id || accountRows[0].id;
    }
  } catch (error: any) {
    notify(error.message || 'No se pudo cargar la información bancaria', 'error');
  } finally {
    loading.value = false;
  }
}

function openAccountModal(account?: BankAccount) {
  modalError.value = '';
  accountForm.value = account
    ? {
        id: account.id,
        bank_name: account.bank_name,
        alias: account.alias || '',
        account_number: account.account_number || '',
        currency: account.currency || 'DOP',
        opening_balance: Number(account.opening_balance || 0),
        is_active: Number(account.is_active) === 1
      }
    : createAccountForm();
  accountOpen.value = true;
}

async function saveAccount() {
  modalError.value = '';
  saving.value = true;
  try {
    const payload = {
      bank_name: accountForm.value.bank_name,
      alias: accountForm.value.alias || null,
      account_number: accountForm.value.account_number || null,
      currency: accountForm.value.currency,
      opening_balance: accountForm.value.opening_balance,
      is_active: accountForm.value.is_active
    };
    if (accountForm.value.id) await api.put(`/bank-accounts/${accountForm.value.id}`, payload);
    else await api.post('/bank-accounts', payload);
    notify('Cuenta bancaria guardada.');
    accountOpen.value = false;
    await loadAll();
  } catch (error: any) {
    modalError.value = error.message || 'No se pudo guardar la cuenta.';
  } finally {
    saving.value = false;
  }
}

async function deleteAccount(account: BankAccount) {
  if (!window.confirm(`¿Eliminar la cuenta ${account.bank_name}?`)) return;
  try {
    await api.delete(`/bank-accounts/${account.id}`);
    notify('Cuenta eliminada.');
    await loadAll();
  } catch (error: any) {
    notify(error.message || 'No se pudo eliminar la cuenta', 'error');
  }
}

function openDepositModal() {
  modalError.value = '';
  const form = createDepositForm();
  form.bank_account_id = activeAccounts.value[0]?.id || 0;
  depositForm.value = form;
  depositOpen.value = true;
}

async function saveDeposit() {
  modalError.value = '';
  if (!depositForm.value.reference.trim()) {
    modalError.value = 'El depósito requiere una referencia.';
    return;
  }
  saving.value = true;
  try {
    await api.post('/bank-deposits', depositForm.value);
    notify('Depósito registrado.');
    depositOpen.value = false;
    await loadAll();
  } catch (error: any) {
    modalError.value = error.message || 'No se pudo registrar el depósito.';
  } finally {
    saving.value = false;
  }
}

function openImportModal() {
  modalError.value = '';
  importForm.value = { bank_account_id: selectedBankId() || activeAccounts.value[0]?.id || 0, text: '' };
  importOpen.value = true;
}

function parseImportRows(text: string) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.split(/[,;\t]/).map((cell) => cell.trim()))
    .filter((cells) => cells.length >= 4)
    .map((cells) => ({
      date: cells[0],
      description: cells[1] || null,
      reference: cells[2] || null,
      amount: Number(String(cells[3]).replace(/[^\d.-]/g, ''))
    }))
    .filter((row) => row.date && Number.isFinite(row.amount) && row.amount !== 0);
}

async function importTransactions() {
  modalError.value = '';
  const rows = parseImportRows(importForm.value.text);
  if (!rows.length) {
    modalError.value = 'No se encontraron filas válidas (fecha, descripción, referencia, monto).';
    return;
  }
  saving.value = true;
  try {
    const result = await api.post('/bank-transactions/import', {
      bank_account_id: importForm.value.bank_account_id,
      rows
    }) as { inserted: number; skipped: number; total: number };
    notify(`Importación completada: ${result.inserted} insertadas, ${result.skipped} omitidas.`);
    importOpen.value = false;
    await loadAll();
  } catch (error: any) {
    modalError.value = error.message || 'No se pudo importar el estado de cuenta.';
  } finally {
    saving.value = false;
  }
}

async function autoMatch() {
  const accountId = selectedBankId();
  if (!accountId) {
    notify('Selecciona una cuenta bancaria.', 'warning');
    return;
  }
  try {
    const result = await api.post('/bank-transactions/auto-match', {
      bank_account_id: accountId,
      from: mode.value === 'conciliacion' ? reconciliationFrom.value || null : null,
      to: mode.value === 'conciliacion' ? reconciliationTo.value || null : null
    }) as { matched: number; pending: number };
    notify(`Auto-conciliación: ${result.matched} conciliadas, ${result.pending} pendientes.`);
    await loadAll();
  } catch (error: any) {
    notify(error.message || 'No se pudo auto-conciliar', 'error');
  }
}

async function openMatchModal(transaction: BankTransaction) {
  modalError.value = '';
  matchTransaction.value = transaction;
  matchCandidates.value = [];
  matchForm.value = { matchedId: 0 };
  matchOpen.value = true;
  matchLoading.value = true;
  try {
    const params = new URLSearchParams({
      bank_account_id: String(transaction.bank_account_id),
      direction: transaction.direction,
      amount: String(transaction.amount),
      date: transaction.date
    });
    if (mode.value === 'conciliacion' && reconciliationFrom.value) params.set('from', reconciliationFrom.value);
    if (mode.value === 'conciliacion' && reconciliationTo.value) params.set('to', reconciliationTo.value);
    const rows = await api.get(`/bank-transactions/candidates?${params.toString()}`) as BankTransaction[] | null;
    matchCandidates.value = rows || [];
  } catch (error: any) {
    modalError.value = error.message || 'No se pudieron cargar los movimientos del sistema.';
  } finally {
    matchLoading.value = false;
  }
}

async function saveMatch() {
  modalError.value = '';
  if (!matchTransaction.value || !matchForm.value.matchedId) {
    modalError.value = 'Selecciona el movimiento a conciliar.';
    return;
  }
  saving.value = true;
  try {
    await api.post(`/bank-transactions/${matchTransaction.value.id}/match`, {
      matched_type: 'bank_transaction',
      matched_id: matchForm.value.matchedId
    });
    notify('Movimiento conciliado.');
    matchOpen.value = false;
    await loadAll();
  } catch (error: any) {
    modalError.value = error.message || 'No se pudo conciliar el movimiento.';
  } finally {
    saving.value = false;
  }
}

function openReconciliationModal() {
  modalError.value = '';
  const form = createReconciliationForm();
  form.bank_account_id = reconciliationAccountId.value || accountFilter.value || activeAccounts.value[0]?.id || 0;
  if (reconciliationFrom.value) form.period_start = reconciliationFrom.value;
  if (reconciliationTo.value) form.period_end = reconciliationTo.value;
  reconciliationForm.value = form;
  reconciliationPreview.value = null;
  selectedReconciliationIds.value = [];
  reconciliationOpen.value = true;
  loadReconciliationPreview();
}

async function saveReconciliation() {
  modalError.value = '';
  if (!selectedReconciliationCount.value) {
    modalError.value = 'Selecciona al menos un movimiento generado por cobros, pagos o depósitos.';
    return;
  }
  saving.value = true;
  try {
    const row = await api.post('/bank-reconciliations', {
      ...reconciliationForm.value,
      transaction_ids: selectedReconciliationIds.value
    }) as BankReconciliation;
    notify(`Conciliación creada. Saldo final: ${money(row.closing_balance)}.`);
    reconciliationOpen.value = false;
    await loadAll();
  } catch (error: any) {
    modalError.value = error.message || 'No se pudo crear la conciliación.';
  } finally {
    saving.value = false;
  }
}

function openCloseReconciliation(row: BankReconciliation) {
  modalError.value = '';
  closingReconciliation.value = row;
  closeForm.value = { notes: row.notes || '' };
  closeOpen.value = true;
}

async function saveCloseReconciliation() {
  modalError.value = '';
  if (!closingReconciliation.value) return;
  const row = closingReconciliation.value;
  const needsNote = Math.abs(Number(row.transit_amount ?? row.difference)) > 0.01 || Number(row.pending_count || 0) > 0;
  if (needsNote && !closeForm.value.notes.trim()) {
    modalError.value = 'Debes registrar una nota para cerrar con valor en tránsito o partidas pendientes.';
    return;
  }
  saving.value = true;
  try {
    await api.put(`/bank-reconciliations/${row.id}/close`, { notes: closeForm.value.notes.trim() || null });
    notify('Conciliación cerrada.');
    closeOpen.value = false;
    closingReconciliation.value = null;
    await loadAll();
  } catch (error: any) {
    modalError.value = error.message || 'No se pudo cerrar la conciliación.';
  } finally {
    saving.value = false;
  }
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

onMounted(loadAll);
</script>
