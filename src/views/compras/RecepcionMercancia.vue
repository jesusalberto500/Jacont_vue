<template>
  <div class="space-y-6">
    <PageHeader
      :eyebrow="view === 'list' ? 'Inventario' : 'Liquidación de mercancía'"
      :title="headerTitle"
      :subtitle="headerSubtitle"
    >
      <template #actions>
        <button v-if="view === 'list'" type="button" class="btn btn-accent" @click="openCreate">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          Nueva liquidación
        </button>
        <template v-else>
          <button type="button" class="btn btn-secondary" :disabled="busy" @click="backToList">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Volver
          </button>
          <button
            v-if="view === 'details' && selected && selected.status !== 'Recibida'"
            type="button"
            class="btn btn-accent"
            :disabled="busy"
            @click="confirmReceipt(selected)"
          >
            {{ busy ? 'Confirmando…' : 'Confirmar y aumentar inventario' }}
          </button>
          <button
            v-if="view === 'details'"
            type="button"
            class="btn btn-secondary"
            :disabled="busy || printing"
            @click="openPrint(selected)"
          >
            {{ printing ? 'Preparando…' : 'Imprimir' }}
          </button>
          <button
            v-if="view === 'details'"
            type="button"
            class="btn btn-primary"
            :disabled="busy"
            @click="openEdit(selected)"
          >
            Editar liquidación
          </button>
          <button
            v-if="view === 'details'"
            type="button"
            class="btn btn-secondary"
            :disabled="busy"
            @click="removeReceipt(selected)"
          >
            Eliminar
          </button>
          <button
            v-if="view === 'edit' && form.id"
            type="button"
            class="btn btn-accent"
            :disabled="busy"
            @click="handleSave(true)"
          >
            Guardar y confirmar inventario
          </button>
          <button
            v-if="view === 'create' || view === 'edit'"
            type="submit"
            form="receipt-form"
            class="btn btn-primary"
            :disabled="busy"
          >
            {{ busy ? 'Guardando…' : view === 'edit' ? 'Guardar cambios' : 'Guardar liquidación' }}
          </button>
        </template>
      </template>
    </PageHeader>

    <!-- LISTA -->
    <section v-if="view === 'list'">
      <div class="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div class="stat-card">
          <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Liquidaciones</p>
            <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ receipts.length }}</p>
          </div>
          <span class="rounded-lg bg-cyan-50 p-2 text-cyan-600">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
          </span>
        </div>
        <div class="stat-card">
          <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Borradores</p>
            <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ draftCount }}</p>
          </div>
          <span class="rounded-lg bg-amber-50 p-2 text-amber-600">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </span>
        </div>
        <div class="stat-card">
          <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">Recibidas</p>
            <p class="mt-1 text-2xl font-bold text-[#273e50]">{{ receivedCount }}</p>
          </div>
          <span class="rounded-lg bg-emerald-50 p-2 text-emerald-600">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </span>
        </div>
      </div>

      <section class="card overflow-hidden">
        <div class="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div class="relative w-full sm:max-w-xs">
            <svg xmlns="http://www.w3.org/2000/svg" class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input v-model="listSearch" type="search" class="input pl-9" placeholder="Buscar por liquidación, proveedor o factura…" />
          </div>
          <div class="flex items-center gap-2">
            <label class="sr-only" for="receipt-status-filter">Estado</label>
            <select id="receipt-status-filter" v-model="statusFilter" class="select w-full sm:w-44">
              <option value="">Todos los estados</option>
              <option v-for="status in receiptStatuses" :key="status" :value="status">{{ status }}</option>
            </select>
            <button type="button" class="icon-btn" title="Recargar" @click="loadReceipts">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </button>
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="table-base min-w-[920px]">
            <thead>
              <tr>
                <th>Liquidación #</th>
                <th>Factura</th>
                <th>Proveedor</th>
                <th>Almacén</th>
                <th>Fecha</th>
                <th class="text-right">Artículos</th>
                <th class="text-right">Gastos</th>
                <th class="text-right">Total</th>
                <th>Estado</th>
                <th class="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="loadingList">
                <td colspan="10" class="empty-row">Cargando liquidaciones…</td>
              </tr>
              <tr v-else-if="!filteredReceipts.length">
                <td colspan="10" class="p-0">
                  <EmptyState
                    :title="listSearch || statusFilter ? 'Sin coincidencias' : 'No hay liquidaciones de mercancía'"
                    :description="listSearch || statusFilter ? 'Ajusta la búsqueda o el filtro de estado.' : 'Crea una liquidación desde una factura de compra (botón «Liquidar mercancía») o regístrala de forma independiente.'"
                    action-label="Nueva liquidación"
                    @action="openCreate"
                  />
                </td>
              </tr>
              <template v-else>
                <tr v-for="receipt in filteredReceipts" :key="receipt.id">
                  <td>
                    <button type="button" class="font-bold text-[#273e50] hover:text-[#00b3a0]" @click="openDetails(receipt)">
                      {{ receipt.receipt_number || `#${receipt.id}` }}
                    </button>
                  </td>
                  <td>
                    <template v-if="receipt.invoice_number">
                      <span class="text-slate-600">{{ receipt.invoice_number }}</span>
                    </template>
                    <span v-else class="text-slate-400">Independiente</span>
                  </td>
                  <td>{{ receipt.provider_name || '—' }}</td>
                  <td>{{ receipt.warehouse_name || '—' }}</td>
                  <td>{{ formatDate(receipt.date) }}</td>
                  <td class="text-right">{{ receipt.item_count ?? '—' }}</td>
                  <td class="text-right">
                    <span v-if="receipt.expense_count" class="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700">{{ receipt.expense_count }}</span>
                    <span v-else class="text-slate-400">—</span>
                  </td>
                  <td class="text-right font-semibold text-slate-800">{{ money(receipt.receipt_total ?? receipt.invoice_total) }}</td>
                  <td><StatusBadge :status="receipt.status" /></td>
                  <td>
                    <div class="flex justify-end gap-1">
                      <button type="button" class="btn btn-ghost btn-sm" @click="openDetails(receipt)">Ver</button>
                      <button type="button" class="btn btn-ghost btn-sm" @click="openPrint(receipt)">Imprimir</button>
                      <button
                        v-if="receipt.status !== 'Recibida'"
                        type="button"
                        class="btn btn-accent btn-sm"
                        :disabled="busy"
                        @click="confirmReceipt(receipt)"
                      >Confirmar</button>
                      <button type="button" class="btn btn-ghost btn-sm" @click="openEdit(receipt)">Editar</button>
                      <button type="button" class="btn btn-ghost btn-sm !text-red-600" @click="removeReceipt(receipt)">Eliminar</button>
                    </div>
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
      </section>
    </section>

    <!-- DETALLE -->
    <section v-if="view === 'details' && selected" class="space-y-6">
      <section class="card card-padded">
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p class="text-xs font-semibold uppercase tracking-wide text-slate-400">Liquidación</p>
            <h2 class="mt-1 text-2xl font-bold text-[#273e50]">{{ selected.receipt_number }}</h2>
            <div class="mt-2 flex items-center gap-2">
              <StatusBadge :status="selected.status" />
              <span v-if="selected.invoice_number" class="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">
                Factura {{ selected.invoice_number }}
              </span>
              <span v-else class="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                Entrada independiente
              </span>
            </div>
          </div>
          <div class="flex flex-col items-end gap-1 text-right text-sm">
            <p><span class="text-slate-500">Proveedor:</span> <span class="font-semibold text-slate-800">{{ selected.provider_name || '—' }}</span></p>
            <p><span class="text-slate-500">OC origen:</span> <span class="font-semibold text-slate-800">{{ selected.order_number || '—' }}</span></p>
            <p><span class="text-slate-500">Almacén:</span> <span class="font-semibold text-slate-800">{{ selected.warehouse_name || '—' }}</span></p>
            <p><span class="text-slate-500">Fecha:</span> <span class="font-semibold text-slate-800">{{ formatDate(selected.date) }}</span></p>
          </div>
        </div>

        <div class="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          <div>
            <dt class="text-xs font-semibold uppercase tracking-wide text-slate-400">Mercancía</dt>
            <dd class="mt-1 text-lg font-semibold text-slate-800">{{ money(merchandiseTotal) }}</dd>
          </div>
          <div>
            <dt class="text-xs font-semibold uppercase tracking-wide text-slate-400">Gastos factura mercancía</dt>
            <dd class="mt-1 text-lg font-semibold text-slate-800">{{ money(selected.invoice_additional_costs) }}</dd>
            <p class="text-[11px] text-slate-400">Incluidos en mercancía</p>
          </div>
          <div>
            <dt class="text-xs font-semibold uppercase tracking-wide text-slate-400">Facturas de gasto</dt>
            <dd class="mt-1 text-lg font-semibold text-amber-700">{{ money(expenseTotal) }}</dd>
          </div>
          <div>
            <dt class="text-xs font-semibold uppercase tracking-wide text-slate-400">Total costo liquidación</dt>
            <dd class="mt-1 text-xl font-bold text-[#273e50]">{{ money(receiptTotal) }}</dd>
          </div>
          <div>
            <dt class="text-xs font-semibold uppercase tracking-wide text-slate-400">Comentario</dt>
            <dd class="mt-1 text-sm text-slate-600">{{ selected.notes || '—' }}</dd>
          </div>
        </div>
      </section>

      <section class="card">
        <h2 class="section-title px-5 pt-5">Artículos liquidados</h2>
        <div class="overflow-x-auto">
          <table class="table-base min-w-[980px]">
            <thead>
              <tr>
                <th>Código</th>
                <th>Artículo</th>
                <th>Unidad</th>
                <th class="text-right">Cantidad</th>
                <th>Unidad base</th>
                <th class="text-right">Cantidad base</th>
                <th class="text-right">Costo unit. mercancía</th>
                <th class="text-right">Gasto asignado</th>
                <th class="text-right">Costo unit. efectivo</th>
                <th class="text-right">Total costo</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="!(selected.items || []).length">
                <td colspan="10" class="empty-row">Sin artículos</td>
              </tr>
              <tr v-for="item in selected.items" :key="item.id ?? item.article_id">
                <td class="font-medium text-slate-700">{{ item.code || item.article_code || '—' }}</td>
                <td>{{ item.product || item.article_name || '—' }}</td>
                <td>{{ item.uom || '—' }}</td>
                <td class="text-right">{{ item.qty }}</td>
                <td>{{ item.uom_base || '—' }}</td>
                <td class="text-right">{{ item.base_qty ?? item.qty }}</td>
                <td class="text-right">{{ money(item.unit_cost) }}</td>
                <td class="text-right text-amber-700">{{ money(item.expense_cost) }}</td>
                <td class="text-right">{{ money(item.effective_unit_cost ?? item.unit_cost) }}</td>
                <td class="text-right font-semibold text-slate-800">{{ money(item.total_cost ?? item.total_line) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="card">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-5">
          <div>
            <h2 class="section-title">Facturas de gasto aplicadas</h2>
            <p class="mt-1 text-xs text-slate-400">
              Se prorratean al costo sin impuestos. Si la liquidación está confirmada, se recalcula el CPP.
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <select v-model="selectedExpenseId" class="select w-full sm:w-72" :disabled="busy">
              <option value="">Seleccionar factura de gasto</option>
              <option v-for="invoice in availableExpenses" :key="invoice.id" :value="invoice.id">
                {{ invoice.invoice_number || `Gasto #${invoice.id}` }} — {{ invoice.provider_name || 'Sin proveedor' }} — {{ money(expenseInvoiceCost(invoice)) }}
              </option>
            </select>
            <button type="button" class="btn btn-accent btn-sm" :disabled="busy || !selectedExpenseId" @click="addExpense">
              {{ busy ? 'Procesando…' : 'Agregar gasto' }}
            </button>
          </div>
        </div>
        <div class="overflow-x-auto">
          <table class="table-base min-w-[760px]">
            <thead>
              <tr>
                <th>Factura</th>
                <th>Proveedor</th>
                <th>Fecha</th>
                <th class="text-right">Base sin impuesto</th>
                <th class="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="!(selected.expenses || []).length">
                <td colspan="5" class="empty-row">Sin facturas de gasto asociadas</td>
              </tr>
              <tr v-for="invoice in selected.expenses" :key="invoice.id">
                <td class="font-semibold text-slate-800">{{ invoice.invoice_number || `Gasto #${invoice.id}` }}</td>
                <td>{{ invoice.provider_name || '—' }}</td>
                <td>{{ formatDate(invoice.date) }}</td>
                <td class="text-right font-semibold text-amber-700">{{ money(expenseInvoiceCost(invoice)) }}</td>
                <td class="text-right">
                  <button type="button" class="btn btn-ghost btn-sm" :disabled="busy" @click="removeExpense(invoice)">
                    Quitar
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

    </section>

    <!-- FORMULARIO (crear / editar) -->
    <form v-if="view === 'create' || view === 'edit'" id="receipt-form" class="space-y-6" @submit.prevent="handleSave(false)">
      <!-- RECEPCIÓN DESDE ORDEN DE COMPRA: solo se editan las cantidades recibidas -->
      <section v-if="quantityOnly" class="card card-padded">
        <h2 class="section-title">Liquidación desde orden de compra</h2>
        <p class="mt-2 text-sm text-slate-500">
          Esta liquidación se generó desde una orden de compra. Solo puedes editar la cantidad que recibes de cada
          artículo; el costo unitario se toma de la orden y no se modifica aquí.
        </p>
        <div class="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div>
            <span class="label">Liquidación</span>
            <div class="flex h-[42px] items-center rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-600">
              {{ form.id ? form.receiptNumber : 'Se asignará al guardar' }}
            </div>
          </div>
          <div>
            <span class="label">Origen</span>
            <div class="flex h-[42px] items-center rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-600">
              Orden de compra
            </div>
          </div>
          <div>
            <label class="label" for="receipt-date-oc">Fecha</label>
            <input id="receipt-date-oc" v-model="form.date" type="date" class="input" required />
          </div>
          <div>
            <label class="label" for="receipt-warehouse-oc">Almacén destino</label>
            <select id="receipt-warehouse-oc" v-model.number="form.warehouseId" class="select" required>
              <option v-for="warehouse in warehouses" :key="warehouse.id" :value="warehouse.id">
                {{ warehouse.code }} · {{ warehouse.name }}
              </option>
            </select>
          </div>
          <div class="md:col-span-2 xl:col-span-1">
            <label class="label" for="receipt-notes-oc">Comentario</label>
            <input id="receipt-notes-oc" v-model="form.notes" type="text" class="input" placeholder="Ej. flete incluido, daños, etc." />
          </div>
        </div>
      </section>
      <section v-else class="card card-padded">
        <h2 class="section-title">Datos generales</h2>
        <div class="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div>
            <span class="label">Liquidación</span>
            <div class="flex h-[42px] items-center rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-600">
              {{ form.id ? form.receiptNumber : 'Se asignará al guardar' }}
            </div>
          </div>
          <div>
            <span class="label">Origen</span>
            <div class="flex h-[42px] items-center rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-600">
              {{ form.invoiceNumber ? `Factura ${form.invoiceNumber}` : 'Entrada independiente' }}
            </div>
          </div>
          <div>
            <label class="label" for="receipt-date">Fecha</label>
            <input id="receipt-date" v-model="form.date" type="date" class="input" required />
          </div>
          <div>
            <label class="label" for="receipt-warehouse">Almacén destino</label>
            <select id="receipt-warehouse" v-model.number="form.warehouseId" class="select" required>
              <option v-for="warehouse in warehouses" :key="warehouse.id" :value="warehouse.id">
                {{ warehouse.code }} · {{ warehouse.name }}
              </option>
            </select>
          </div>
          <div class="md:col-span-2 xl:col-span-1">
            <label class="label" for="receipt-notes">Comentario</label>
            <input id="receipt-notes" v-model="form.notes" type="text" class="input" placeholder="Ej. flete incluido, daños, etc." />
          </div>
        </div>
      </section>

      <section class="card card-padded">
        <div class="flex items-center justify-between">
          <h2 class="section-title">{{ quantityOnly ? 'Cantidades a recibir' : 'Artículos a recibir' }}</h2>
          <button v-if="!quantityOnly" type="button" class="btn btn-secondary btn-sm" @click="addItem">Agregar artículo</button>
        </div>

        <div v-if="formError" class="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
          {{ formError }}
        </div>

        <div class="overflow-x-auto mt-4">
          <table class="table-base min-w-[720px]">
            <thead>
              <tr>
                <th class="w-[30%]">Artículo</th>
                <th>Unidad</th>
                <th class="text-right">Cantidad</th>
                <th v-if="!quantityOnly" class="text-right">Costo unitario</th>
                <th v-if="!quantityOnly" class="text-right">Total</th>
                <th v-if="!quantityOnly"></th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="!form.items.length">
                <td :colspan="quantityOnly ? 3 : 6" class="empty-row">Agrega al menos un artículo para continuar.</td>
              </tr>
              <tr v-for="(item, index) in form.items" :key="item.key" class="align-top">
                <td v-if="quantityOnly" class="pt-1">
                  <span class="font-medium text-slate-800">{{ item.product || '—' }}</span>
                  <span v-if="item.code" class="ml-1 text-xs text-slate-400">{{ item.code }}</span>
                </td>
                <td v-else>
                  <ArticleSearchInput
                    v-model="item.search"
                    placeholder="Código o nombre del artículo"
                    @select="(article: Article) => selectArticle(item, article)"
                    @clear="clearItem(item)"
                  />
                  <p v-if="!item.articleId && item.search" class="mt-1 text-xs text-red-600">Selecciona el artículo de la lista.</p>
                </td>
                <td v-if="quantityOnly" class="pt-1">
                  <span class="font-medium text-slate-800">{{ item.uom || item.baseUom || '—' }}</span>
                </td>
                <td v-else>
                  <select
                    :value="item.uom"
                    class="select"
                    :disabled="!item.articleId"
                    @change="onUomChange(item)"
                  >
                    <option :value="item.baseUom">{{ item.baseUom }} (base)</option>
                    <option v-for="unit in conversionsFor(item)" :key="unit.abbr" :value="unit.abbr">
                      {{ unit.abbr }} = {{ unit.conversion_factor }} {{ item.baseUom }}
                    </option>
                  </select>
                </td>
                <td>
                  <input v-model.number="item.qty" type="number" min="0" step="any" class="input text-right" />
                </td>
                <td v-if="!quantityOnly">
                  <input v-model.number="item.price" type="number" min="0" step="0.0001" class="input text-right" :disabled="!item.articleId" />
                </td>
                <td v-if="!quantityOnly" class="text-right font-semibold text-slate-800">{{ money(item.qty * item.price) }}</td>
                <td v-if="!quantityOnly">
                  <button type="button" class="btn btn-ghost btn-sm" :disabled="form.items.length === 1" @click="removeItem(index)">Quitar</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="mt-4 flex flex-col items-end gap-1 text-sm">
          <div class="flex items-center justify-between gap-8">
            <span class="text-slate-500">{{ quantityOnly ? 'Cantidad total a recibir (unidades base)' : 'Total mercancía a recibir' }}</span>
            <span class="text-xl font-bold text-[#273e50]">{{ quantityOnly ? totalBaseQty.toLocaleString() : money(subtotal) }}</span>
          </div>
          <p class="text-xs text-slate-400">
            {{ quantityOnly
              ? 'Al confirmar, el inventario usa el costo de la orden de compra y los gastos de factura de gasto aplicados.'
              : 'Marca las facturas de gasto en la sección inferior. Al confirmar, se suman stock y gastos al CPP.' }}
          </p>
        </div>
      </section>

      <section v-if="!quantityOnly" class="card card-padded">
        <div class="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h2 class="section-title">Facturas de gasto</h2>
            <p class="mt-1 text-xs text-slate-400">
              Marca las facturas de gasto que se cargarán en esta liquidación; solo las marcadas quedarán asociadas.
            </p>
          </div>
          <div class="text-right">
            <p class="text-xs text-slate-400">Gastos marcados (base sin impuesto)</p>
            <p class="text-lg font-bold text-amber-700">{{ money(selectedExpenseTotal) }}</p>
          </div>
        </div>

        <div class="overflow-x-auto mt-4">
          <table class="table-base min-w-[720px]">
            <thead>
              <tr>
                <th class="w-14 text-center">Marca</th>
                <th>Factura</th>
                <th>Proveedor</th>
                <th>Fecha</th>
                <th class="text-right">Base sin impuesto</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="!selectableExpenses.length">
                <td colspan="5" class="empty-row">No hay facturas de gasto disponibles para seleccionar.</td>
              </tr>
              <tr
                v-for="invoice in selectableExpenses"
                :key="invoice.id"
                :class="isExpenseSelected(invoice) ? 'bg-emerald-50' : ''"
              >
                <td class="text-center">
                  <input
                    type="checkbox"
                    class="h-4 w-4 cursor-pointer accent-emerald-600"
                    :checked="isExpenseSelected(invoice)"
                    :disabled="busy"
                    @change="toggleExpense(invoice)"
                  />
                </td>
                <td class="font-semibold text-slate-800">{{ invoice.invoice_number || `Gasto #${invoice.id}` }}</td>
                <td>{{ invoice.provider_name || '—' }}</td>
                <td>{{ formatDate(invoice.date) }}</td>
                <td class="text-right font-semibold text-amber-700">{{ money(expenseInvoiceCost(invoice)) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

    </form>

    <DocumentRelationsTabs
      v-if="view === 'details' && selected"
      source-type="goods_receipt"
      :source-id="selected.id"
      :source-number="selected.receipt_number"
      subtitle="Orden de compra y factura de origen de esta liquidación."
      section-class="mt-5"
    >
      <div class="mt-4 grid gap-5 lg:grid-cols-2">
        <div>
          <p class="text-xs font-bold uppercase tracking-wider text-slate-400">Orden de compra</p>
          <div class="mt-2 rounded-lg border border-slate-200 px-4 py-3">
            <template v-if="selected.order_number">
              <p class="text-sm font-medium text-slate-700">OC {{ selected.order_number }}</p>
              <button type="button" class="btn btn-secondary btn-sm mt-2" @click="openRelatedOrder()">Ver orden</button>
            </template>
            <p v-else class="text-xs text-slate-400">Esta liquidación no tiene orden de compra asociada.</p>
          </div>
        </div>

        <div>
          <p class="text-xs font-bold uppercase tracking-wider text-slate-400">Factura de compra</p>
          <div class="mt-2 rounded-lg border border-slate-200 px-4 py-3">
            <template v-if="selected.purchase_invoice_id">
              <p class="text-sm font-medium text-slate-700">Factura {{ selected.invoice_number || '#' + selected.purchase_invoice_id }}</p>
              <button type="button" class="btn btn-secondary btn-sm mt-2" @click="openRelatedInvoice()">Ver factura</button>
            </template>
            <p v-else class="text-xs text-slate-400">Esta liquidación no tiene factura de compra asociada.</p>
          </div>
        </div>
      </div>
    </DocumentRelationsTabs>

    <InvoiceAccountingPreview
      v-if="view === 'details' && selected"
      :preview="receiptAccountingPreview"
      :error="receiptAccountingError"
      :loading="receiptAccountingLoading"
      :ready="receiptAccountingReady"
      @validate="validateReceiptAccounting"
    />

    <RecepcionMercanciaPrint :open="!!printData" :data="printData" @close="printData = null" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api } from '../../services/api';
import { notify } from '../../composables/useToast';
import type { Article, GoodsReceipt, Provider, PurchaseInvoice, RelatedInvoice, RelatedReceipt, UnitOfMeasure, Warehouse } from '../../types';
import PageHeader from '../../components/PageHeader.vue';
import StatusBadge from '../../components/StatusBadge.vue';
import EmptyState from '../../components/EmptyState.vue';
import ArticleSearchInput from '../../components/ArticleSearchInput.vue';
import RecepcionMercanciaPrint from './RecepcionMercanciaPrint.vue';
import DocumentRelationsTabs from '../../components/accounting/DocumentRelationsTabs.vue';
import InvoiceAccountingPreview from '../../components/accounting/InvoiceAccountingPreview.vue';

type View = 'list' | 'create' | 'edit' | 'details';

interface FormItem {
  key: number;
  articleId: number | null;
  code: string;
  product: string;
  uom: string;
  baseUom: string;
  qty: number;
  price: number;
  factor: number;
  search: string;
}

interface ReceiptForm {
  id: number | null;
  receiptNumber: string;
  purchaseInvoiceId: number | null;
  invoiceNumber: string | null;
  warehouseId: number | null;
  date: string;
  notes: string;
  status: string;
  items: FormItem[];
  selectedExpenses: PurchaseInvoice[];
}

const route = useRoute();
const router = useRouter();

const view = ref<View>('list');
const receipts = ref<GoodsReceipt[]>([]);
const selected = ref<GoodsReceipt | null>(null);
const uomList = ref<UnitOfMeasure[]>([]);
const warehouses = ref<Warehouse[]>([]);
const expenseInvoices = ref<PurchaseInvoice[]>([]);
const providers = ref<Provider[]>([]);
const selectedExpenseId = ref<number | string>('');
const printData = ref<any>(null);
const printing = ref(false);
const receiptAccountingPreview = ref<any>(null);
const receiptAccountingError = ref('');
const receiptAccountingLoading = ref(false);
const receiptAccountingReady = ref(false);
const loadingList = ref(false);
const busy = ref(false);
const formError = ref('');
const keyCounter = ref(0);
/** true cuando la liquidación se generó desde una orden de compra: solo se editan cantidades */
const quantityOnly = ref(false);

const form = ref<ReceiptForm>(createEmptyForm());

const headerTitle = computed(() => {
  switch (view.value) {
    case 'create': return 'Nueva liquidación de mercancía';
    case 'edit': return 'Editar liquidación de mercancía';
    case 'details': return `Liquidación ${selected.value?.receipt_number || ''}`;
    default: return 'Liquidaciones de mercancía';
  }
});

const headerSubtitle = computed(() => {
  switch (view.value) {
    case 'create': return 'Registra una entrada de almacén. Las facturas de compra generan su liquidación con el botón «Liquidar mercancía».';
    case 'edit':
      return quantityOnly.value
        ? 'Liquidación generada desde una orden de compra: solo se editan las cantidades recibidas. El costo se toma de la orden.'
        : 'Ajusta cantidades y costos. Al confirmar, el inventario se actualiza con promedio ponderado.';
    case 'details': return 'Detalle de la liquidación, facturas de gasto aplicadas e impacto en inventario.';
    default: return 'Documentos de entrada que aumentan el inventario (stock, gastos y CPP de los artículos).';
  }
});

const subtotal = computed(() =>
  view.value === 'details'
    ? (selected.value?.items || []).reduce((sum, item) => sum + (Number(item.total_line) || 0), 0)
    : form.value.items.reduce((sum, item) => sum + (Number(item.qty) || 0) * (Number(item.price) || 0), 0)
);

/** Total de unidades base a recibir (modo solo cantidades) */
const totalBaseQty = computed(() =>
  form.value.items.reduce((sum, item) => sum + (Number(item.qty) || 0) * (Number(item.factor) || 1), 0)
);

const merchandiseTotal = computed(() =>
  view.value === 'details'
    ? Number(selected.value?.merchandise_total ?? subtotal.value)
    : subtotal.value
);

const expenseTotal = computed(() =>
  view.value === 'details' ? Number(selected.value?.expense_total || 0) : 0
);

const receiptTotal = computed(() =>
  view.value === 'details'
    ? Number(selected.value?.receipt_total ?? (merchandiseTotal.value + expenseTotal.value))
    : subtotal.value
);

const availableExpenses = computed(() =>
  expenseInvoices.value.filter((invoice) => !invoice.receipt_id)
);

const selectedExpenseTotal = computed(() =>
  form.value.selectedExpenses.reduce((sum, invoice) => sum + expenseInvoiceCost(invoice), 0)
);

// Gastos que aparecen en la tabla del formulario: disponibles (sin liquidación)
// más los ya vinculados a la liquidación que se está editando (pre-marcados).
const selectableExpenses = computed(() =>
  expenseInvoices.value.filter(
    (invoice) =>
      !invoice.receipt_id || form.value.selectedExpenses.some((selected) => selected.id === invoice.id)
  )
);

const listSearch = ref('');
const statusFilter = ref('');
const receiptStatuses = ['Borrador', 'Recibida'];

const draftCount = computed(() => receipts.value.filter((receipt) => receipt.status !== 'Recibida').length);
const receivedCount = computed(() => receipts.value.filter((receipt) => receipt.status === 'Recibida').length);

const filteredReceipts = computed(() => {
  const search = listSearch.value.trim().toLowerCase();
  return receipts.value.filter((receipt) => {
    if (statusFilter.value && receipt.status !== statusFilter.value) return false;
    if (!search) return true;
    return [receipt.receipt_number, receipt.invoice_number, receipt.provider_name, receipt.order_number]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(search));
  });
});

function newItem(): FormItem {
  keyCounter.value += 1;
  return { key: keyCounter.value, articleId: null, code: '', product: '', uom: 'UN', baseUom: 'UN', qty: 1, price: 0, factor: 1, search: '' };
}

function createEmptyForm(): ReceiptForm {
  return {
    id: null,
    receiptNumber: '',
    purchaseInvoiceId: null,
    invoiceNumber: null,
    warehouseId: null,
    date: new Date().toISOString().slice(0, 10),
    notes: '',
    status: 'Borrador',
    items: [newItem()],
    selectedExpenses: []
  };
}

async function loadReceipts() {
  loadingList.value = true;
  try {
    receipts.value = await api.get('/goods-receipts') as GoodsReceipt[];
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar las liquidaciones', 'error');
  } finally {
    loadingList.value = false;
  }
}

async function loadCatalogs() {
  try {
    const [uomRows, warehouseRows, providerRows] = await Promise.all([
      api.get('/uom'),
      api.get('/warehouses'),
      api.get('/providers')
    ]);
    uomList.value = uomRows as UnitOfMeasure[];
    providers.value = providerRows as Provider[];
    warehouses.value = (warehouseRows as Warehouse[]).filter((warehouse) => warehouse.is_active);
    if (!form.value.warehouseId) {
      form.value.warehouseId = warehouses.value.find((warehouse) => warehouse.is_default)?.id
        || warehouses.value[0]?.id
        || null;
    }
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar los catálogos', 'error');
  }
}

async function loadExpenseInvoices() {
  try {
    expenseInvoices.value = await api.get('/purchase-invoices?doc_type=gasto') as PurchaseInvoice[];
  } catch (error: any) {
    notify(error.message || 'No se pudieron cargar las facturas de gasto', 'error');
  }
}

onMounted(async () => {
  await Promise.all([loadCatalogs(), loadReceipts(), loadExpenseInvoices()]);
  const openId = route.query.open;
  const editId = route.query.edit;
  if (editId) {
    await openEdit({ id: Number(editId) } as GoodsReceipt);
  } else if (openId) {
    await openDetails({ id: Number(openId) } as GoodsReceipt);
  }
});

async function openRelatedOrder() {
  const r = selected.value;
  let ocId = r?.oc_id || r?.purchase_order_id;
  if (!ocId && r?.order_number) {
    // El servidor puede no devolver el id de la OC cuando la relación llega vía factura:
    // se resuelve el id por número desde la lista de órdenes.
    try {
      const orders = await api.get('/purchase-orders') as { id: number; order_number: string }[] | null;
      ocId = orders?.find((o) => o.order_number === r.order_number)?.id;
    } catch {
      // Sin conexión no se puede resolver; se ignora.
    }
  }
  if (ocId) router.push({ path: '/compras/orden-compra', query: { open: String(ocId) } });
}

function openRelatedInvoice() {
  const r = selected.value;
  if (r?.purchase_invoice_id) router.push({ path: '/compras/facturas-recepcion', query: { open: String(r.purchase_invoice_id) } });
}

function selectArticle(item: FormItem, article: Article) {
  item.articleId = article.id;
  item.code = article.code;
  item.product = article.purchase_name || article.name;
  item.baseUom = article.uom_base || 'UN';
  item.uom = item.baseUom;
  item.factor = 1;
  item.search = `${article.code} - ${item.product}`;
}

function clearItem(item: FormItem) {
  item.articleId = null;
  item.code = '';
  item.product = '';
  item.uom = 'UN';
  item.baseUom = 'UN';
  item.qty = 1;
  item.price = 0;
  item.factor = 1;
  item.search = '';
}

function conversionsFor(item: FormItem) {
  return uomList.value.filter((unit) => unit.base_abbr === item.baseUom && unit.abbr !== item.baseUom);
}

function onUomChange(item: FormItem) {
  const unit = uomList.value.find((candidate) => candidate.abbr === item.uom);
  item.factor = unit ? Number(unit.conversion_factor) : 1;
}

function addItem() {
  form.value.items.push(newItem());
}

function removeItem(index: number) {
  form.value.items.splice(index, 1);
}

function backToList() {
  view.value = 'list';
  selected.value = null;
  formError.value = '';
  if (route.query.open || route.query.edit || route.query.create) router.replace('/inventario/recepciones');
  loadReceipts();
}

function openCreate() {
  formError.value = '';
  quantityOnly.value = false;
  selectedExpenseId.value = '';
  form.value = createEmptyForm();
  view.value = 'create';
}

async function fetchReceipt(id: number) {
  return await api.get(`/goods-receipts/${id}`) as GoodsReceipt;
}

function findProvider(id: any) {
  if (!id) return null;
  return providers.value.find((provider) => String(provider.id) === String(id)) || null;
}

async function openPrint(receipt?: GoodsReceipt | null) {
  if (!receipt) return;
  printing.value = true;
  try {
    const [full, moduleAccounts] = await Promise.all([
      receipt.items?.length ? Promise.resolve(receipt) : fetchReceipt(receipt.id),
      api.get('/accounting/module-accounts') as Promise<any[]>
    ]);
    let provider = providers.value.find((candidate) => candidate.name === full.provider_name) || null;
    let invoiceBase = full.purchase_invoice_id
      ? Number(full.invoice_total || 0)
      : Number(full.merchandise_total || (full.items || []).reduce((sum, item) => sum + Number(item.total_line || 0), 0));
    if (full.purchase_invoice_id) {
      try {
        const invoice = await api.get(`/purchase-invoices/${full.purchase_invoice_id}`) as PurchaseInvoice & { provider_id?: number; items?: any[] };
        provider = findProvider(invoice.provider_id) || provider;
        const docType = String(invoice.doc_type || '').toLowerCase();
        if (['factura', 'compra', 'simple'].includes(docType)) {
          const grossBase = Number(invoice.base_amount || 0) + Number(invoice.discount_total || 0);
          const grniItems = (invoice.items || []).filter((item) => item.article_id && !item.expense_account_id);
          const articleBase = grniItems.reduce((sum, item) => sum + Number(item.total_line || 0) + Number(item.discount_amount || 0), 0);
          invoiceBase = articleBase + (grossBase > 0 ? Number(invoice.additional_costs || 0) * articleBase / grossBase : 0);
        } else {
          invoiceBase = Number(invoice.base_amount || 0) + Number(invoice.additional_costs || 0);
        }
      } catch {
        provider = provider || null;
      }
    }
    const findAccountCode = (moduleCode: string, role: string) =>
      (moduleAccounts || []).find((row: any) => row.module_code === moduleCode && row.role === role)?.code || '';
    const accountCodes = {
      inventory: findAccountCode('INVENTARIO', 'INVENTORY'),
      grni: findAccountCode('COMPRAS', 'GRNI'),
      expense: findAccountCode('COMPRAS', 'EXPENSE')
    };
    const allMovements = await api.get('/accounting/movements?source_type=goods_receipt') as any[];
    const lines = (allMovements || []).filter((line) => Number(line.source_id) === Number(full.id));
    let accounting: any = null;
    if (lines.length) {
      try {
        const entry = await api.get(`/accounting/journal-entries/${lines[0].entry_id}`) as any;
        accounting = { ...entry, lines, period_code: lines[0].period_code };
      } catch {
        accounting = { entry_number: lines[0].entry_number, date: lines[0].date, status: lines[0].status, lines };
      }
    }
    printData.value = {
      ...full,
      provider,
      providerName: full.provider_name || provider?.name || '',
      invoiceBase,
      accountCodes,
      accounting,
      generatedAt: new Date()
    };
  } catch (error: any) {
    notify(error.message || 'No se pudo preparar la impresión de la liquidación', 'error');
  } finally {
    printing.value = false;
  }
}

async function openDetails(receipt: GoodsReceipt) {
  try {
    const full = await fetchReceipt(receipt.id);
    selected.value = full;
    selectedExpenseId.value = '';
    receiptAccountingPreview.value = null;
    receiptAccountingError.value = '';
    receiptAccountingReady.value = false;
    view.value = 'details';
  } catch (error: any) {
    notify(error.message || 'No se pudo cargar la liquidación', 'error');
  }
}

async function openEdit(receipt: GoodsReceipt) {
  try {
    const full = await fetchReceipt(receipt.id);
    formError.value = '';
    selectedExpenseId.value = '';
    form.value = {
      id: full.id,
      receiptNumber: full.receipt_number,
      purchaseInvoiceId: full.purchase_invoice_id ?? null,
      invoiceNumber: full.invoice_number ?? null,
      warehouseId: full.warehouse_id ?? null,
      date: full.date,
      notes: full.notes || '',
      status: full.status,
      items: (full.items || []).map((item) => ({
        key: item.id ?? ++keyCounter.value,
        articleId: item.article_id,
        code: item.code || item.article_code || '',
        product: item.product || item.article_name || '',
        uom: item.uom || item.uom_base || 'UN',
        baseUom: item.uom_base || 'UN',
        qty: Number(item.qty) || 0,
        price: Number(item.unit_price) || 0,
        factor: Number(item.conversion_factor) || 1,
        search: `${item.code || item.article_code || ''} - ${item.product || item.article_name || ''}`
      }))
    ,
      selectedExpenses: (full.expenses || []).slice()
    };
    if (!form.value.items.length) form.value.items.push(newItem());
    // La liquidación creada desde una orden de compra solo edita cantidades
    quantityOnly.value = Boolean(full.purchase_order_id) && !full.purchase_invoice_id;
    view.value = 'edit';
  } catch (error: any) {
    notify(error.message || 'No se pudo cargar la liquidación para editar', 'error');
  }
}

function validateForm() {
  if (!form.value.date) return 'La fecha es obligatoria';
  if (!form.value.warehouseId) return 'Selecciona el almacén destino';
  if (!form.value.items.length) return 'Agrega al menos un artículo';
  for (const item of form.value.items) {
    if (!item.articleId) return 'Selecciona el artículo de cada línea';
    if (Number(item.qty) <= 0) return 'Las cantidades recibidas deben ser mayores a cero';
    if (Number(item.price) < 0) return 'Los costos no pueden ser negativos';
  }
  return '';
}

function buildPayload(confirm: boolean) {
  return {
    warehouse_id: form.value.warehouseId,
    date: form.value.date,
    notes: form.value.notes,
    confirm,
    items: form.value.items.map((item) => ({
      article_id: item.articleId,
      code: item.code,
      uom: item.uom,
      qty: Number(item.qty) || 0,
      conversion_factor: Number(item.factor) || 1,
      unit_price: Number(item.price) || 0
    }))
  };
}

async function handleSave(confirm: boolean) {
  formError.value = validateForm();
  if (formError.value) {
    notify(formError.value, 'warning');
    return;
  }

  busy.value = true;
  try {
    const payload = buildPayload(confirm);
    let saved: GoodsReceipt;
    if (view.value === 'create') {
      saved = (await api.post('/goods-receipts', payload)) as GoodsReceipt;
      for (const expense of form.value.selectedExpenses) {
        await api.post(`/goods-receipts/${saved.id}/expenses`, { purchase_invoice_id: expense.id });
      }
      if (form.value.selectedExpenses.length) saved = await fetchReceipt(saved.id);
    } else {
      saved = (await api.put(`/goods-receipts/${form.value.id}`, payload)) as GoodsReceipt;
      const currentExpenses = saved.expenses || [];
      const wantedIds = new Set(form.value.selectedExpenses.map((expense) => expense.id));
      const toRemove = currentExpenses.filter((expense) => !wantedIds.has(expense.id));
      for (const expense of toRemove) {
        await api.delete(`/goods-receipts/${saved.id}/expenses/${expense.id}`);
      }
      for (const expense of form.value.selectedExpenses) {
        if (!currentExpenses.some((current) => current.id === expense.id)) {
          await api.post(`/goods-receipts/${saved.id}/expenses`, { purchase_invoice_id: expense.id });
        }
      }
      if (toRemove.length || form.value.selectedExpenses.length) saved = await fetchReceipt(saved.id);
    }
    notify(
      confirm
        ? 'Liquidación confirmada. Inventario actualizado (stock y CPP).'
        : 'Liquidación guardada. Confírmala para aumentar el inventario.',
      'success'
    );
    selected.value = saved;
    view.value = 'details';
    await loadReceipts();
  } catch (error: any) {
    notify(error.message || 'No se pudo guardar la liquidación', 'error');
  } finally {
    busy.value = false;
  }
}

async function validateReceiptAccounting(receipt: GoodsReceipt | null = selected.value) {
  if (!receipt) return false;
  receiptAccountingLoading.value = true;
  receiptAccountingError.value = '';
  try {
    const preview = await api.post('/accounting/invoice-preview', {
      source_type: 'goods_receipt',
      id: receipt.id,
      date: receipt.date,
      receipt_number: receipt.receipt_number
    }) as any;
    receiptAccountingPreview.value = preview;
    receiptAccountingReady.value = true;
    if (!preview.balanced) {
      receiptAccountingError.value = `El asiento no cuadra: debe ${money(preview.debitTotal)} / haber ${money(preview.creditTotal)}.`;
      return false;
    }
    return true;
  } catch (error: any) {
    receiptAccountingPreview.value = null;
    receiptAccountingError.value = error.message || 'No se pudo validar el asiento de la liquidación.';
    return false;
  } finally {
    receiptAccountingLoading.value = false;
  }
}

async function confirmReceipt(receipt: GoodsReceipt) {
  busy.value = true;
  try {
    const full = await fetchReceipt(receipt.id);
    if (!(await validateReceiptAccounting(full))) {
      notify(receiptAccountingError.value || 'Revisa el asiento contable de la liquidación.', 'warning');
      return;
    }
    const payload = {
      date: full.date,
      notes: full.notes || '',
      confirm: true,
      items: (full.items || []).map((item) => ({
        article_id: item.article_id,
        code: item.code || item.article_code || '',
        uom: item.uom || item.uom_base || 'UN',
        qty: Number(item.qty) || 0,
        conversion_factor: Number(item.conversion_factor) || 1,
        unit_price: Number(item.unit_price) || 0
      }))
    };
    const saved = (await api.put(`/goods-receipts/${full.id}`, payload)) as GoodsReceipt;
    notify('Liquidación confirmada. Inventario actualizado (stock y CPP).', 'success');
    selected.value = saved;
    if (view.value === 'list') view.value = 'details';
    await loadReceipts();
  } catch (error: any) {
    notify(error.message || 'No se pudo confirmar la liquidación', 'error');
  } finally {
    busy.value = false;
  }
}

function expenseInvoiceCost(invoice: PurchaseInvoice) {
  return Number(invoice.base_amount || 0) + Number(invoice.additional_costs || 0);
}

function isExpenseSelected(invoice: PurchaseInvoice) {
  return form.value.selectedExpenses.some((selected) => selected.id === invoice.id);
}

function toggleExpense(invoice: PurchaseInvoice) {
  if (isExpenseSelected(invoice)) {
    form.value.selectedExpenses = form.value.selectedExpenses.filter((selected) => selected.id !== invoice.id);
  } else {
    form.value.selectedExpenses.push(invoice);
  }
}

async function addExpense() {
  if (!selected.value || !selectedExpenseId.value) return;
  busy.value = true;
  try {
    const updated = await api.post(`/goods-receipts/${selected.value.id}/expenses`, {
      purchase_invoice_id: Number(selectedExpenseId.value)
    }) as GoodsReceipt;
    selected.value = updated;
    selectedExpenseId.value = '';
    notify(
      updated.status === 'Recibida'
        ? 'Factura de gasto asociada. Costo y CPP recalculados.'
        : 'Factura de gasto asociada a la liquidación.',
      'success'
    );
    await Promise.all([loadReceipts(), loadExpenseInvoices()]);
  } catch (error: any) {
    notify(error.message || 'No se pudo asociar la factura de gasto', 'error');
  } finally {
    busy.value = false;
  }
}

async function removeExpense(invoice: PurchaseInvoice) {
  if (!selected.value) return;
  const label = invoice.invoice_number || `#${invoice.id}`;
  if (!window.confirm(`¿Quitar la factura de gasto ${label} de esta liquidación?`)) return;

  busy.value = true;
  try {
    const updated = await api.delete(
      `/goods-receipts/${selected.value.id}/expenses/${invoice.id}`
    ) as GoodsReceipt;
    selected.value = updated;
    notify(
      updated.status === 'Recibida'
        ? 'Factura de gasto retirada. Costo y CPP recalculados.'
        : 'Factura de gasto retirada de la liquidación.',
      'success'
    );
    await Promise.all([loadReceipts(), loadExpenseInvoices()]);
  } catch (error: any) {
    notify(error.message || 'No se pudo quitar la factura de gasto', 'error');
  } finally {
    busy.value = false;
  }
}

async function removeReceipt(receipt: GoodsReceipt) {
  const label = receipt.receipt_number || `#${receipt.id}`;
  const warning =
    receipt.status === 'Recibida'
      ? `¿Eliminar la liquidación ${label}? Se revertirá el stock y el CPP de los artículos afectados.`
      : `¿Eliminar la liquidación ${label}?`;
  if (!window.confirm(warning)) return;

  busy.value = true;
  try {
    await api.delete(`/goods-receipts/${receipt.id}`);
    notify('Liquidación eliminada.', 'success');
    if (selected.value?.id === receipt.id) {
      selected.value = null;
    }
    view.value = 'list';
    await loadReceipts();
  } catch (error: any) {
    notify(error.message || 'No se pudo eliminar la liquidación', 'error');
  } finally {
    busy.value = false;
  }
}

function money(value: any) {
  const amount = Number(value || 0);
  return `$${amount.toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatDate(value?: string | null) {
  if (!value) return '—';
  const raw = String(value);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? new Date(`${raw}T00:00:00`) : new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  return new Intl.DateTimeFormat('es-DO', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(date);
}
</script>
