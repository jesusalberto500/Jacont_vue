# SQL — Módulo Liquidaciones de Mercancía (próximo paso)

Documento de trabajo para el próximo paso del módulo de inventario/liquidaciones:
hacer que el listado de liquidaciones soporte **búsqueda, filtro por estado y
indicadores (stat cards)** a nivel de base de datos (hoy se hace en el
frontend sobre el listado completo).

- Proyecto frontend: `C:\Users\jesusa\Documents\programa\jacont_vue`
- Backend: `C:\Users\jesusa\Documents\PruebaHermes\jacont_backend\index.js`
  (Express, puerto **3006**, MySQL `jacont` en localhost, `dateStrings: true`).
- Referencia de diseño: módulo Compras → `src/views/compras/OrdenCompra.vue`
  (skill `jacont-ui-design`).

---

## 1. Estado actual

### Tablas (esquema real verificado en MySQL)

```sql
CREATE TABLE goods_receipts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  receipt_number VARCHAR(50) NOT NULL,
  purchase_invoice_id INT,
  date DATE NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'Borrador',
  notes VARCHAR(500),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  purchase_order_id INT
);

CREATE TABLE goods_receipt_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  goods_receipt_id INT NOT NULL,
  article_id INT NOT NULL,
  code VARCHAR(50) NOT NULL,
  product VARCHAR(255) NOT NULL,
  uom VARCHAR(20) NOT NULL,
  qty DECIMAL(15,2) NOT NULL,
  conversion_factor DECIMAL(15,2) NOT NULL,
  base_qty DECIMAL(15,2) NOT NULL,
  unit_price DECIMAL(15,2) NOT NULL,
  unit_cost DECIMAL(15,2),
  total_line DECIMAL(15,2) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expense_cost DECIMAL(15,2) NOT NULL DEFAULT 0
);
```

### Endpoint actual (sin filtros)

`GET /api/goods-receipts` →

```sql
SELECT
  r.*,
  pi.invoice_number,
  p.name AS provider_name,
  (SELECT COUNT(*) FROM goods_receipt_items i WHERE i.goods_receipt_id = r.id) AS item_count,
  (SELECT COUNT(*)
     FROM purchase_invoice_items x
    WHERE x.purchase_invoice_id = r.purchase_invoice_id
      AND COALESCE(x.expense_cost, 0) > 0) AS expense_count
FROM goods_receipts r
LEFT JOIN purchase_invoices pi ON pi.id = r.purchase_invoice_id
LEFT JOIN providers p ON p.id = pi.provider_id
ORDER BY r.date DESC, r.id DESC;
```

Problemas:
- Sin búsqueda (`q`) ni filtro por estado (`status`): el frontend filtra el
  listado completo en memoria.
- Sin endpoint de indicadores: las stat cards del listado calculan
  `total` / `pendientes` / `costo total` en el frontend.
- Sin índices sobre `status`, `date` ni `goods_receipt_items(goods_receipt_id)`.

---

## 2. Migración (idempotente)

MySQL 8 no soporta `CREATE INDEX IF NOT EXISTS`; usar la misma convención
defensiva del backend (`ensureColumn`): ejecutar y capturar el error
`ER_DUP_KEYNAME (1061)`, o usar el siguiente bloque (seguro de re-ejecución):

```sql
-- Índices para el listado/filtro de liquidaciones
CREATE INDEX idx_goods_receipts_status ON goods_receipts (status);
CREATE INDEX idx_goods_receipts_date   ON goods_receipts (date);
CREATE INDEX idx_gri_goods_receipt_id  ON goods_receipt_items (goods_receipt_id);
```

En Node (patrón recomendado, igual a `ensureColumn`):

```js
async function ensureIndex(table, name, columnList) {
  try {
    await pool.query(`CREATE INDEX ${name} ON ${table} (${columnList})`);
  } catch (error) {
    if (error.errno !== 1061) throw error; // 1061 = ya existe
  }
}

await ensureIndex('goods_receipts', 'idx_goods_receipts_status', 'status');
await ensureIndex('goods_receipts', 'idx_goods_receipts_date', 'date');
await ensureIndex('goods_receipt_items', 'idx_gri_goods_receipt_id', 'goods_receipt_id');
```

### Rollback

```sql
DROP INDEX idx_goods_receipts_status   ON goods_receipts;
DROP INDEX idx_goods_receipts_date     ON goods_receipts;
DROP INDEX idx_gri_goods_receipt_id    ON goods_receipt_items;
```

---

## 3. Endpoint nuevo: `GET /api/goods-receipts/stats`

Alimenta las stat cards del listado (Recepciones / Pendientes / Costo total):

```sql
SELECT
  COUNT(*) AS total_receipts,
  SUM(CASE WHEN r.status = 'Borrador' THEN 1 ELSE 0 END) AS pending_receipts,
  (
    SELECT COALESCE(SUM(COALESCE(i.total_line, 0) + COALESCE(i.expense_cost, 0)), 0)
      FROM goods_receipt_items i
      JOIN goods_receipts r2 ON r2.id = i.goods_receipt_id
  ) AS total_cost
FROM goods_receipts r;
```

Respuesta esperada:

```json
{
  "total_receipts": 3,
  "pending_receipts": 1,
  "total_cost": 1234.56
}
```

Notas:
- `total_cost` suma mercancía + gastos de todas las liquidaciones (igual que
  `costoTotal` del frontend).
- `COUNT(*)`/`SUM` llegan como strings en el pool actual (`decimalNumbers` no
  está activo); el frontend ya usa `Number()` donde hace matemáticas.

---

## 4. Endpoint actualizado: `GET /api/goods-receipts?q=&status=`

Parámetros opcionales:
- `q` — búsqueda por `receipt_number`, `invoice_number` o nombre de proveedor.
- `status` — valor exacto de `goods_receipts.status`
  (`Borrador`, `Confirmada`, `Cancelada`).

```sql
SELECT
  r.*,
  pi.invoice_number,
  p.name AS provider_name,
  (SELECT COUNT(*) FROM goods_receipt_items i WHERE i.goods_receipt_id = r.id) AS item_count,
  (SELECT COUNT(*)
     FROM purchase_invoice_items x
    WHERE x.purchase_invoice_id = r.purchase_invoice_id
      AND COALESCE(x.expense_cost, 0) > 0) AS expense_count
FROM goods_receipts r
LEFT JOIN purchase_invoices pi ON pi.id = r.purchase_invoice_id
LEFT JOIN providers p          ON p.id = pi.provider_id
WHERE (? IS NULL
       OR r.receipt_number LIKE CONCAT('%', ?, '%')
       OR pi.invoice_number LIKE CONCAT('%', ?, '%')
       OR p.name LIKE CONCAT('%', ?, '%'))
  AND (? IS NULL OR r.status = ?)
ORDER BY r.date DESC, r.id DESC;
```

Implementación Node (placeholders dinámicos, sin concatenar el input):

```js
app.get('/api/goods-receipts', async (req, res) => {
  const { q, status } = req.query;
  const params = [];
  const clauses = [];
  if (q) {
    clauses.push('(r.receipt_number LIKE ? OR pi.invoice_number LIKE ? OR p.name LIKE ?)');
    const like = `%${q}%`;
    params.push(like, like, like);
  }
  if (status) {
    clauses.push('r.status = ?');
    params.push(status);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const [rows] = await pool.query(
    `SELECT r.*, pi.invoice_number, p.name AS provider_name,
            (SELECT COUNT(*) FROM goods_receipt_items i WHERE i.goods_receipt_id = r.id) AS item_count,
            (SELECT COUNT(*) FROM purchase_invoice_items x
              WHERE x.purchase_invoice_id = r.purchase_invoice_id
                AND COALESCE(x.expense_cost,0) > 0) AS expense_count
     FROM goods_receipts r
     LEFT JOIN purchase_invoices pi ON pi.id = r.purchase_invoice_id
     LEFT JOIN providers p ON p.id = pi.provider_id
     ${where}
     ORDER BY r.date DESC, r.id DESC`,
    params
  );
  res.json(rows);
});
```

El frontend (`RecepcionMercancia.vue`) dejaría de filtrar en memoria y pasaría
los query params en `api.goodsReceipts.list()`:

```ts
list: (params?: { q?: string; status?: string }) => {
  const query = new URLSearchParams();
  if (params?.q) query.set('q', params.q);
  if (params?.status) query.set('status', params.status);
  const qs = query.toString();
  return api.get<GoodsReceipt[]>(`/goods-receipts${qs ? `?${qs}` : ''}`);
}
```

---

## 5. Verificación

```sql
-- Índices creados
SHOW INDEX FROM goods_receipts WHERE Key_name IN ('idx_goods_receipts_status','idx_goods_receipts_date');
SHOW INDEX FROM goods_receipt_items WHERE Key_name = 'idx_gri_goods_receipt_id';

-- Smoke test del stats
SELECT COUNT(*) AS total_receipts,
       SUM(CASE WHEN status = 'Borrador' THEN 1 ELSE 0 END) AS pending_receipts
FROM goods_receipts;

-- Smoke test del listado con filtro
SELECT r.receipt_number, r.status, pi.invoice_number, p.name AS provider_name
FROM goods_receipts r
LEFT JOIN purchase_invoices pi ON pi.id = r.purchase_invoice_id
LEFT JOIN providers p ON p.id = pi.provider_id
WHERE r.status = 'Borrador'
ORDER BY r.date DESC, r.id DESC;
```

Criterios de aceptación:
1. `GET /api/goods-receipts?q=<texto>&status=<estado>` devuelve solo las
   liquidaciones que coinciden (y el listado completo sin parámetros, sin
   regresión).
2. `GET /api/goods-receipts/stats` devuelve `total_receipts`,
   `pending_receipts` y `total_cost` consistentes con el listado.
3. `EXPLAIN` del listado filtrado usa `idx_goods_receipts_status` cuando hay
   filtro por estado.
4. La interfaz de liquidaciones (mismas stat cards, búsqueda y filtro que
   Compras) carga desde el servidor en < 500 ms con ~1.000 liquidaciones.

## 6. Alcance fuera de este paso

- La lógica de **confirmación** (asiento a inventario + recálculo de CPP) ya
  existe en `POST /api/goods-receipts/:id/confirm` — no se toca.
- El detalle (`GET /api/goods-receipts/:id`) ya devuelve `items`, gastos y
  datos vinculados — no se toca.
- El rediseño de la vista (`RecepcionMercancia.vue`) ya quedó alineado al
  patrón del módulo Compras (ver skill `jacont-ui-design`); con este paso solo
  se cambia la fuente de `q`/`status`/stats de cliente a servidor.
