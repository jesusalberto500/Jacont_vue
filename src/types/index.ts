export interface Tax {
  id: number;
  code: string;
  name: string;
  rate: number;
  is_active: number;
}

export interface BusinessLine {
  id: number;
  code: string;
  name: string;
  is_active: number;
  created_at?: string | null;
  updated_at?: string | null;
  deleted_at?: string | null;
}

export interface Article {
  id: number;
  code: string;
  name: string;
  alias?: string | null;
  sales_name?: string | null;
  purchase_name?: string | null;
  lote?: string | null;
  linea_negocio_id?: number | null;
  linea_negocio_code?: string | null;
  linea_negocio_name?: string | null;
  uom_base: string;
  stock?: number;
  cpp?: number;
  sale_price?: number;
  tax_id?: number | null;
  tax_code?: string | null;
  tax_name?: string | null;
  tax_rate?: number | null;
  item_type?: 'mercancia' | 'materia_prima' | 'producto_proceso' | 'producto_terminado';
  is_active: number;
}

export interface BomLine {
  id?: number;
  bom_id?: number;
  component_article_id: number;
  component_code?: string | null;
  component_name?: string | null;
  component_uom?: string | null;
  component_item_type?: string | null;
  qty: number;
  uom?: string | null;
  conversion_factor?: number;
  base_qty?: number;
  notes?: string | null;
}

export interface Bom {
  id: number;
  article_id: number;
  article_code?: string | null;
  article_name?: string | null;
  article_uom?: string | null;
  name?: string | null;
  notes?: string | null;
  line_count?: number;
  lines?: BomLine[];
}

export interface ProductionOrderMaterial {
  id?: number;
  article_id: number;
  article_code?: string | null;
  article_name?: string | null;
  item_type?: string | null;
  uom?: string | null;
  qty: number;
  base_qty: number;
  unit_cost: number;
  total_cost: number;
}

export interface ProductionOrderCost {
  id?: number;
  kind: 'labor' | 'overhead';
  description?: string | null;
  amount: number;
  account_id?: number | null;
  account_code?: string | null;
}

export interface ProductionOrder {
  id: number;
  order_number: string;
  article_id: number;
  article_code?: string | null;
  article_name?: string | null;
  article_uom?: string | null;
  warehouse_id: number;
  warehouse_code?: string | null;
  warehouse_name?: string | null;
  bom_id?: number | null;
  qty: number;
  base_qty: number;
  date: string;
  status: string;
  notes?: string | null;
  total_materials: number;
  total_labor: number;
  total_overhead: number;
  total_cost: number;
  unit_cost: number;
  finished_at?: string | null;
  material_count?: number;
  materials?: ProductionOrderMaterial[];
  costs?: ProductionOrderCost[];
}

export interface Warehouse {
  id: number;
  code: string;
  name: string;
  address?: string | null;
  is_active: number;
  is_default: number;
  created_at?: string;
  article_count?: number;
  stock?: number;
  stock_value?: number;
}

export interface InventoryRow {
  warehouse_id: number | null;
  warehouse_name: string;
  article_id: number;
  code: string;
  name: string;
  alias?: string | null;
  uom_base: string;
  consolidated_stock: number;
  consolidated_cpp: number;
  stock: number;
  cpp: number;
  stock_value: number;
  updated_at?: string;
}

export interface InventoryMovement {
  id: number;
  movement_number: string;
  warehouse_id: number;
  warehouse_code: string;
  warehouse_name: string;
  article_id: number;
  article_code: string;
  article_name: string;
  uom_base: string;
  movement_type: string;
  date: string;
  qty: number;
  unit_cost: number;
  total_cost: number;
  source_type?: string | null;
  source_id?: number | null;
  source_number?: string | null;
  notes?: string | null;
  created_at?: string;
}

export interface InventoryFlowLine {
  article_id: number | null;
  search: string;
  code: string;
  name: string;
  base_uom: string;
  uom: string;
  conversion_factor: number;
  available: number;
  base_unit_cost: number;
  unit_cost: number;
  qty: number | string;
  loading?: boolean;
  error?: string;
}

export interface InventoryExitItem {
  id?: number;
  exit_id?: number;
  article_id: number;
  article_code?: string | null;
  article_name?: string | null;
  base_uom?: string | null;
  uom?: string | null;
  qty: number;
  conversion_factor?: number;
  base_qty?: number;
  unit_cost: number;
  base_unit_cost?: number;
  total_cost: number;
}

export interface InventoryExit {
  id: number;
  exit_number: string;
  warehouse_id: number;
  warehouse_code?: string | null;
  warehouse_name?: string | null;
  date: string;
  reason?: string | null;
  notes?: string | null;
  status: string;
  total_cost: number;
  created_at?: string;
  item_count?: number;
  total_qty?: number;
  total_document_qty?: number;
  items?: InventoryExitItem[];
}

export interface InventoryTransferItem {
  id?: number;
  transfer_id?: number;
  article_id: number;
  article_code?: string | null;
  article_name?: string | null;
  base_uom?: string | null;
  uom?: string | null;
  qty: number;
  conversion_factor?: number;
  base_qty?: number;
  unit_cost: number;
  base_unit_cost?: number;
  total_cost: number;
}

export interface InventoryTransfer {
  id: number;
  transfer_number: string;
  from_warehouse_id: number;
  from_warehouse_code?: string | null;
  from_warehouse_name?: string | null;
  to_warehouse_id: number;
  to_warehouse_code?: string | null;
  to_warehouse_name?: string | null;
  date: string;
  notes?: string | null;
  status: string;
  total_cost: number;
  created_at?: string;
  item_count?: number;
  total_qty?: number;
  total_document_qty?: number;
  items?: InventoryTransferItem[];
}

export interface Provider {
  id: number;
  name: string;
  rif?: string | null;
  rnc_rut?: string | null;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  person_type?: string | null;
  tax_regime?: string | null;
  payment_term?: number | null;
  province?: string | null;
  municipality?: string | null;
  city_sector?: string | null;
  street_number?: string | null;
  zip_code?: string | null;
  contact_name?: string | null;
  supplier_type?: string | null;
  default_warehouse_id?: number | null;
}

export interface Customer {
  id: number;
  name: string;
  rnc?: string | null;
  person_type?: string | null;
  tax_regime?: string | null;
  comprobante_type?: string | null;
  has_credit: number;
  credit_limit: number;
  payment_term?: number | null;
  address?: string | null;
  province?: string | null;
  municipality?: string | null;
  city_sector?: string | null;
  street_number?: string | null;
  zip_code?: string | null;
  contact_name?: string | null;
  phone?: string | null;
  email?: string | null;
  is_active: number;
}

export interface UnitOfMeasure {
  id: number;
  name: string;
  abbr: string;
  base_abbr?: string | null;
  conversion_factor: number;
}

export interface PurchaseOrderItem {
  id?: number;
  order_id?: number;
  article_code?: string | null;
  product_name?: string | null;
  uom?: string | null;
  qty: number;
  price: number;
  conversion_factor?: number;
  base_qty?: number;
  total?: number;
  tax_id?: number | null;
  tax_code?: string | null;
  tax_name?: string | null;
  tax_rate?: number | null;
  tax_amount?: number | null;
}

export interface RelatedInvoice {
  id: number;
  invoice_number?: string | null;
  doc_type?: string | null;
  date?: string;
  total_amount?: number;
  status?: string;
}

export interface RelatedReceipt {
  id: number;
  receipt_number: string;
  date?: string;
  status?: string;
  receipt_total?: number;
}

export interface PurchaseOrder {
  id: number;
  order_number: string;
  provider_id: number;
  provider_name?: string;
  date: string;
  subtotal?: number;
  tax_amount?: number;
  total: number;
  status: string;
  notes?: string | null;
  created_at?: string;
  item_count?: number;
  items?: PurchaseOrderItem[];
  /** Vínculos generados desde la OC (backend) */
  invoice_id?: number | null;
  invoice_number?: string | null;
  invoice_doc_type?: string | null;
  receipt_id?: number | null;
  receipt_number?: string | null;
  related_invoices?: RelatedInvoice[];
  related_receipts?: RelatedReceipt[];
}

export interface PurchaseInvoiceItem {
  id?: number;
  invoice_id?: number;
  article_id?: number;
  article_code?: string;
  article_name?: string;
  uom?: string | null;
  uom_base?: string;
  qty_purchased: number;
  unit_price: number;
  conversion_factor?: number;
  cue?: number;
  discount_amount?: number;
  expense_account_id?: number | null;
  total_line?: number;
  tax_id?: number | null;
  tax_code?: string | null;
  tax_name?: string | null;
  tax_rate?: number | null;
  tax_amount?: number | null;
}

export interface PurchaseInvoice {
  id: number;
  provider_id: number;
  provider_name?: string;
  invoice_number?: string | null;
  date: string;
  notes?: string | null;
  due_date?: string | null;
  base_amount: number;
  discount_total?: number;
  tax_amount: number;
  additional_costs: number;
  expense_account_id?: number | null;
  total_amount: number;
  paid_total?: number;
  status: string;
  oc_id?: number | null;
  order_number?: string | null;
  doc_type?: 'mercancia' | 'gasto' | 'factura' | string;
  receipt_id?: number | null;
  item_count?: number;
  items?: PurchaseInvoiceItem[];
  related_receipts?: RelatedReceipt[];
  payments?: SupplierPaymentLine[];
  is_active?: number | boolean;
  void_reason?: string | null;
  voided_at?: string | null;
}

export interface GoodsReceiptItem {
  id?: number;
  goods_receipt_id?: number;
  article_id: number;
  code?: string | null;
  product?: string | null;
  article_code?: string | null;
  article_name?: string | null;
  uom?: string | null;
  uom_base?: string | null;
  qty: number;
  conversion_factor?: number;
  base_qty?: number;
  unit_price?: number;
  unit_cost?: number;
  total_line?: number;
  expense_cost?: number;
  effective_unit_cost?: number;
  total_cost?: number;
}

export interface GoodsReceipt {
  id: number;
  receipt_number: string;
  purchase_invoice_id?: number | null;
  purchase_order_id?: number | null;
  warehouse_id?: number | null;
  warehouse_name?: string | null;
  warehouse_code?: string | null;
  from_purchase_order?: boolean;
  invoice_number?: string | null;
  invoice_date?: string | null;
  invoice_total?: number | null;
  invoice_additional_costs?: number | null;
  invoice_doc_type?: string | null;
  provider_name?: string | null;
  order_number?: string | null;
  oc_id?: number | null;
  date: string;
  status: string;
  notes?: string | null;
  created_at?: string;
  item_count?: number;
  merchandise_total?: number;
  expense_count?: number;
  expense_total?: number;
  receipt_total?: number;
  expenses?: PurchaseInvoice[];
  items?: GoodsReceiptItem[];
}

export interface DgiiRncResult {
  found: boolean;
  rnc: string;
  message?: string;
  cedula_rnc?: string;
  nombre_razon_social?: string;
  nombre_comercial?: string;
  estado?: string;
  regimen_de_pagos?: string;
  administracion_local?: string;
  actividad_economica?: string;
  facturador_electronico?: string;
}

export interface DashboardSummary {
  orders: { total_orders: number; total_amount: number; open_orders: number };
  articles: { total_articles: number };
  providers: { total_providers: number };
  invoices: { total_invoices: number; invoice_total: number };
  sales?: { total_invoices: number; invoice_total: number; receivable_total: number };
  recent: Array<Pick<PurchaseOrder, 'id' | 'order_number' | 'date' | 'total' | 'status' | 'provider_name'>>;
}

export interface Branch {
  id: number;
  code: string;
  name: string;
  address?: string | null;
  rnc?: string | null;
  is_active: number;
  created_at?: string;
  updated_at?: string;
}

export interface CompanySettings {
  id: number;
  rnc?: string | null;
  name: string;
  trade_name?: string | null;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  currency: string;
  invoice_footer?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface ComprobanteType {
  id: number;
  code: string;
  name: string;
  direction: string;
  is_electronic: number;
  is_active: number;
  created_at?: string;
}

export interface DocumentSequence {
  id: number;
  comprobante_type_id: number;
  branch_id: number;
  prefix: string;
  start_number: number;
  end_number: number;
  next_number: number;
  valid_from?: string | null;
  valid_until?: string | null;
  is_demo: number;
  is_active: number;
  comprobante_code?: string;
  comprobante_name?: string;
  branch_code?: string;
  branch_name?: string;
  next_ncf?: string;
  created_at?: string;
  updated_at?: string;
}

export interface PaymentMethod {
  id: number;
  code: string;
  name: string;
  kind: string;
  affects_cash: number;
  affects_bank: number;
  requires_reference: number;
  is_active: number;
  created_at?: string;
}

export interface SaleInvoiceItem {
  id?: number;
  sales_invoice_id?: number;
  article_id?: number | null;
  code?: string | null;
  name?: string | null;
  uom?: string | null;
  base_uom?: string | null;
  conversion_factor?: number;
  qty: number;
  base_qty?: number;
  unit_price: number;
  discount_amount?: number;
  tax_id?: number | null;
  tax_code?: string | null;
  tax_name?: string | null;
  tax_rate?: number | null;
  tax_amount?: number | null;
  total_line?: number;
  unit_cost?: number;
}

export interface SaleInvoice {
  id: number;
  internal_number?: string | null;
  ncf?: string | null;
  doc_type?: 'factura' | 'entrega' | string;
  pedido_id?: number | null;
  pedido_number?: string | null;
  quote_id?: number | null;
  quote_number?: string | null;
  source_type?: string | null;
  source_id?: number | null;
  source_number?: string | null;
  delivery_id?: number | null;
  delivery_number?: string | null;
  delivery_date?: string | null;
  delivered_to?: string | null;
  delivery_notes?: string | null;
  comprobante_type_id?: number | null;
  comprobante_code?: string | null;
  comprobante_name?: string | null;
  branch_id?: number | null;
  branch_code?: string | null;
  branch_name?: string | null;
  customer_id: number;
  customer_name?: string | null;
  customer_rnc?: string | null;
  date: string;
  due_date?: string | null;
  warehouse_id?: number | null;
  warehouse_code?: string | null;
  warehouse_name?: string | null;
  sale_type: 'contado' | 'credito' | string;
  status: string;
  subtotal: number;
  discount_total: number;
  tax_total: number;
  total: number;
  paid_total: number;
  balance: number;
  notes?: string | null;
  created_at?: string;
  updated_at?: string;
  item_count?: number;
  items?: SaleInvoiceItem[];
  payments?: CustomerPaymentLine[];
}

export interface SaleDocumentLine {
  id?: number;
  article_id?: number | null;
  code?: string | null;
  name?: string | null;
  uom?: string | null;
  base_uom?: string | null;
  conversion_factor?: number;
  base_qty?: number;
  base_unit_price?: number;
  unit_cost?: number;
  qty: number;
  unit_price?: number;
  discount_amount?: number;
  tax_id?: number | null;
  tax_name?: string | null;
  tax_rate?: number | null;
  tax_amount?: number | null;
  total_line?: number;
  qty_facturada?: number;
  qty_despachada?: number;
  qty_pendiente_facturar?: number;
  qty_pendiente_despachar?: number;
}

export interface SaleDocumentLineForm extends SaleDocumentLine {
  key: number;
  search: string;
  available?: number;
  error?: string;
}

export interface SaleQuote {
  id: number;
  internal_number?: string | null;
  customer_id: number;
  customer_name?: string | null;
  date: string;
  valid_until?: string | null;
  branch_id?: number | null;
  warehouse_id?: number | null;
  sale_type?: string;
  status: string;
  subtotal: number;
  discount_total: number;
  tax_total: number;
  total: number;
  notes?: string | null;
  order_id?: number | null;
  order_number?: string | null;
  invoice_id?: number | null;
  invoice_number?: string | null;
  item_count?: number;
  items?: SaleDocumentLine[];
  confirmed_at?: string | null;
  void_reason?: string | null;
  voided_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface SaleOrder {
  id: number;
  internal_number?: string | null;
  quote_id?: number | null;
  quote_number?: string | null;
  customer_id: number;
  customer_name?: string | null;
  date: string;
  delivery_date?: string | null;
  branch_id?: number | null;
  warehouse_id?: number | null;
  sale_type?: string;
  status: string;
  subtotal: number;
  discount_total: number;
  tax_total: number;
  total: number;
  notes?: string | null;
  invoice_id?: number | null;
  invoice_number?: string | null;
  delivery_id?: number | null;
  delivery_number?: string | null;
  item_count?: number;
  items?: SaleDocumentLine[];
  confirmed_at?: string | null;
  void_reason?: string | null;
  voided_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface SaleDelivery {
  id: number;
  delivery_number?: string | null;
  sale_order_id?: number | null;
  order_number?: string | null;
  sales_invoice_id?: number | null;
  invoice_number?: string | null;
  customer_id: number | null;
  customer_name?: string | null;
  date: string;
  warehouse_id?: number | null;
  warehouse_code?: string | null;
  warehouse_name?: string | null;
  status: string;
  delivered_to?: string | null;
  notes?: string | null;
  movement_number?: string | null;
  total_cost?: number;
  item_count?: number;
  items?: SaleDocumentLine[];
  confirmed_at?: string | null;
  void_reason?: string | null;
  voided_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface CustomerPaymentLine {
  id?: number;
  payment_id?: number;
  method_id?: number | null;
  method_code?: string | null;
  method_name?: string | null;
  method_kind?: string | null;
  amount: number;
  applied_amount?: number;
  receipt_number?: string | null;
  payment_date?: string | null;
  bank_account_id?: number | null;
  cash_session_id?: number | null;
  reference?: string | null;
}

export interface CustomerPayment {
  id: number;
  receipt_number?: string | null;
  customer_id: number;
  customer_name?: string | null;
  date: string;
  total_amount: number;
  status: string;
  notes?: string | null;
  created_at?: string;
  line_count?: number;
  line_total?: number;
  applied_total?: number;
  lines?: CustomerPaymentLine[];
  is_active?: number | boolean;
  void_reason?: string | null;
  voided_at?: string | null;
  allocations?: Array<{
    id?: number;
    sales_invoice_id: number;
    internal_number?: string | null;
    ncf?: string | null;
    invoice_number?: string | null;
    invoice_date?: string | null;
    due_date?: string | null;
    total_amount?: number;
    paid_total?: number;
    balance?: number;
    status?: string | null;
    amount: number;
  }>;
}

export interface SupplierPaymentLine {
  id?: number;
  payment_id?: number;
  method_id?: number | null;
  method_code?: string | null;
  method_name?: string | null;
  method_kind?: string | null;
  amount: number;
  applied_amount?: number;
  payment_number?: string | null;
  payment_date?: string | null;
  bank_account_id?: number | null;
  cash_session_id?: number | null;
  reference?: string | null;
  bank_name?: string | null;
  account_number?: string | null;
}

export interface SupplierPayment {
  id: number;
  payment_number?: string | null;
  provider_id: number;
  provider_name?: string | null;
  provider_rnc?: string | null;
  date: string;
  total_amount: number;
  status: string;
  notes?: string | null;
  created_at?: string;
  line_count?: number;
  line_total?: number;
  applied_total?: number;
  lines?: SupplierPaymentLine[];
  is_active?: number | boolean;
  void_reason?: string | null;
  voided_at?: string | null;
  allocations?: Array<{
    id?: number;
    purchase_invoice_id: number;
    invoice_number?: string | null;
    doc_type?: string | null;
    invoice_date?: string | null;
    total_amount?: number;
    paid_total?: number;
    balance?: number;
    status?: string | null;
    amount: number;
  }>;
}

export interface AgingSummary {
  invoice_count: number;
  total_balance: number;
  current_balance: number;
  overdue_balance: number;
  bucket_1_30: number;
  bucket_31_60: number;
  bucket_61_90: number;
  bucket_90_plus: number;
}

export interface Receivable {
  id: number;
  internal_number?: string | null;
  ncf?: string | null;
  customer_id: number;
  customer_name: string;
  date: string;
  due_date?: string | null;
  total: number;
  paid_total: number;
  balance: number;
  days_overdue: number;
  aging_bucket: string;
}

export interface Payable {
  id: number;
  invoice_number?: string | null;
  doc_type?: 'mercancia' | 'gasto' | 'factura' | string;
  receipt_id?: number | null;
  status?: string | null;
  provider_id: number;
  provider_name: string;
  date: string;
  due_date?: string | null;
  total_amount: number;
  paid_total: number;
  balance: number;
  days_overdue: number;
  aging_bucket: string;
  updated_at?: string | null;
}

export interface CashRegister {
  id: number;
  code: string;
  name: string;
  is_active: number;
  created_at?: string;
}

export interface CashSession {
  id: number;
  cash_register_id: number;
  register_code?: string;
  cash_register_name?: string;
  opened_by?: string | null;
  opened_at: string;
  opening_amount: number;
  closed_by?: string | null;
  closed_at?: string | null;
  expected_amount: number;
  counted_amount: number;
  difference: number;
  status: string;
  notes?: string | null;
}

export interface CashSaleInvoice {
  id: number;
  internal_number?: string | null;
  ncf?: string | null;
  sale_type?: string;
  date: string;
  total: number;
  customer_name?: string | null;
  customer_rnc?: string | null;
  cash_amount: number;
}

export interface CashSessionCashSales {
  session: CashSession;
  invoices: CashSaleInvoice[];
  cash_sales_total: number;
  invoice_cash_total: number;
  cash_sales_difference: number;
  movements_total: number;
  other_movements_total: number;
  expected_cash: number;
}

export interface CashMovement {
  id: number;
  cash_session_id: number;
  date: string;
  type: string;
  amount: number;
  customer_payment_line_id?: number | null;
  supplier_payment_line_id?: number | null;
  deposit_id?: number | null;
  description?: string | null;
  created_at?: string;
  register_code?: string | null;
  cash_register_name?: string | null;
  payment_number?: string | null;
  payment_id?: number | null;
  payment_provider_id?: number | null;
  payment_provider_name?: string | null;
}

export interface BankAccount {
  id: number;
  bank_name: string;
  alias?: string | null;
  account_number?: string | null;
  currency: string;
  opening_balance: number;
  current_balance?: number;
  is_active: number;
  created_at?: string;
}

export interface BankDeposit {
  id: number;
  deposit_number?: string | null;
  bank_account_id: number;
  bank_account_name?: string | null;
  bank_name?: string | null;
  account_number?: string | null;
  date: string;
  amount: number;
  source: string;
  cash_session_id?: number | null;
  reference?: string | null;
  notes?: string | null;
  created_at?: string;
}

export interface BankTransaction {
  id: number;
  bank_account_id: number;
  date: string;
  description?: string | null;
  reference?: string | null;
  amount: number;
  direction: 'credito' | 'debito' | string;
  source: string;
  source_id?: number | null;
  is_statement?: number;
  external_id?: string | null;
  reconciled: number;
  created_at?: string;
  bank_name?: string | null;
  account_number?: string | null;
  source_register?: string | null;
  source_receipt?: string | null;
  source_label?: string | null;
  side?: 'banco' | 'sistema' | string;
  document_number?: string | null;
  party_name?: string | null;
  invoice_numbers?: string | null;
  detail_label?: string | null;
  match_id?: number | null;
  matched_type?: string | null;
  matched_id?: number | null;
  counterpart_id?: number | null;
  counterpart_label?: string | null;
  payment_number?: string | null;
  payment_id?: number | null;
  payment_provider_id?: number | null;
  payment_provider_name?: string | null;
}

export interface BankReconciliation {
  id: number;
  bank_account_id: number;
  period_start: string;
  period_end: string;
  statement_opening: number;
  statement_closing: number;
  book_balance: number;
  difference: number;
  opening_balance: number;
  closing_balance: number;
  transit_amount: number;
  total_credits: number;
  total_debits: number;
  movement_count: number;
  item_count?: number;
  notes?: string | null;
  status: string;
  closed_at?: string | null;
  created_at?: string;
  updated_at?: string;
  bank_name?: string | null;
  account_number?: string | null;
  currency?: string | null;
  pending_statement?: number;
  pending_system?: number;
  pending_count?: number;
}

export interface BankReconciliationItem {
  id: number;
  bank_reconciliation_id: number;
  bank_transaction_id: number;
  date: string;
  source?: string | null;
  source_label?: string | null;
  document_number?: string | null;
  party_name?: string | null;
  description?: string | null;
  reference?: string | null;
  direction: 'credito' | 'debito' | string;
  amount: number;
}

export interface BankReconciliationPreview {
  bank_account_id: number;
  bank_name: string;
  account_number?: string | null;
  currency?: string | null;
  period_start: string;
  period_end: string;
  opening_balance: number;
  closing_balance: number;
  total_credits: number;
  total_debits: number;
  total_net: number;
  movement_count: number;
  pending_count: number;
  movements: BankTransaction[];
}

export interface BankReconciliationDetail extends BankReconciliation {
  items: BankReconciliationItem[];
  pending_movements: BankTransaction[];
}

export interface ReceivableByCustomer {
  customer_id: number;
  customer_name: string;
  credit_limit?: number | null;
  has_credit?: number;
  balance: number;
  days_overdue?: number;
  next_due_date?: string | null;
}

export interface CreditNoteItem {
  id?: number;
  credit_note_id?: number;
  sales_invoice_item_id?: number | null;
  article_id?: number | null;
  code?: string | null;
  name?: string | null;
  uom?: string | null;
  qty: number;
  unit_price?: number;
  discount_amount?: number;
  tax_id?: number | null;
  tax_code?: string | null;
  tax_name?: string | null;
  tax_rate?: number | null;
  tax_amount?: number | null;
  base_amount?: number;
  total_line?: number;
}

export interface CreditNote {
  id: number;
  internal_number?: string | null;
  ncf?: string | null;
  note_number?: string | null;
  sales_invoice_id: number;
  invoice_number?: string | null;
  invoice_ncf?: string | null;
  customer_id: number;
  customer_name?: string | null;
  customer_rnc?: string | null;
  date: string;
  reason?: string | null;
  notes?: string | null;
  comprobante_type_id?: number | null;
  comprobante_code?: string | null;
  comprobante_name?: string | null;
  branch_code?: string | null;
  warehouse_code?: string | null;
  warehouse_name?: string | null;
  subtotal?: number;
  tax_total?: number;
  total?: number;
  item_count?: number;
  created_at?: string;
  items?: CreditNoteItem[];
}

export interface AccountingAccount {
  id: number;
  code: string;
  name: string;
  account_type: string;
  niif_category?: string;
  statement_section?: string;
  nature: 'debit' | 'credit' | string;
  parent_id?: number | null;
  parent_code?: string | null;
  parent_name?: string | null;
  level?: number;
  is_postable: number;
  is_active: number;
  deleted_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface AccountingModuleAccount {
  id: number;
  module_code: string;
  module_name: string;
  role: string;
  role_name: string;
  account_id: number;
  account_code?: string;
  account_name?: string;
  account_type?: string;
  nature?: string;
  cost_center_id?: number | null;
  cost_center_code?: string | null;
  cost_center_name?: string | null;
  is_active: number;
}

export interface AccountingPeriod {
  id: number;
  code: string;
  name: string;
  start_date: string;
  end_date: string;
  status: string;
  is_active: number;
  closed_at?: string | null;
}

export interface AccountingPeriodStats extends AccountingPeriod {
  journal_entries: number;
  sales_invoices: number;
  purchase_invoices: number;
  customer_payments: number;
  supplier_payments: number;
}

export interface JournalEntryLine {
  id?: number;
  journal_entry_id?: number;
  line_no?: number;
  account_id: number;
  account_code?: string;
  account_name?: string;
  cost_center_id?: number | null;
  description?: string | null;
  debit: number;
  credit: number;
  party_type?: string | null;
  party_id?: number | null;
  related_accounts?: string | null;
}

export interface JournalEntry {
  id: number;
  entry_number: string;
  date: string;
  period_id?: number | null;
  period_code?: string | null;
  description?: string | null;
  source_type?: string | null;
  source_id?: number | null;
  source_number?: string | null;
  status: 'Borrador' | 'Contabilizado' | 'Anulado' | string;
  total_debit: number;
  total_credit: number;
  posted_at?: string | null;
  void_reason?: string | null;
  voided_at?: string | null;
  lines?: JournalEntryLine[];
}

export interface AccountingSettings {
  id: number;
  enabled: number;
  framework: string;
  country: string;
  currency: string;
  journal_prefix: string;
  cash_account_id?: number | null;
  bank_account_id?: number | null;
  ar_account_id?: number | null;
  ap_account_id?: number | null;
  revenue_account_id?: number | null;
  returns_account_id?: number | null;
  itbis_payable_account_id?: number | null;
  itbis_receivable_account_id?: number | null;
  inventory_account_id?: number | null;
  cogs_account_id?: number | null;
  expense_account_id?: number | null;
  bank_fee_account_id?: number | null;
  default_cost_center_id?: number | null;
}
