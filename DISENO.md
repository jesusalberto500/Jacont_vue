# Manual de Identidad Visual - Proyecto JACONT (Inspiración Alegra)

Este documento define las reglas de diseño, colores y tipografía para el sistema JACONT, basándose en la identidad visual de Alegra Cloud para lograr un aspecto profesional, limpio y moderno.

## 1. Paleta de Colores
Se utiliza una combinación de azules profundos para transmitir confianza y colores brillantes para acentos y acciones.

### Colores Primarios
- **Azul Corporativo (Pickled Bluewood)**: `#273e50`
  - Uso: Barras de navegación principales, textos de encabezado, fondos de contraste.
- **Azul Accento (Robin's Egg Blue)**: `#00e0c7`
  - Uso: Botones de acción principal, indicadores de estado activo, enlaces destacados.

### Colores Secundarios y Apoyo
- **Verde Menta (Ice Cold)**: `#b0f7d5`
  - Uso: Fondos suaves, etiquetas de éxito o confirmación.
- **Gris Fondo**: `#f9fafb`
  - Uso: Fondo general de la aplicación para reducir la fatiga visual.
- **Blanco Puro**: `#ffffff`
  - Uso: Tarjetas (Cards), contenedores de formularios, fondos de menú.
- **Gris Texto**: `#4b5563`
  - Uso: Cuerpo de texto y descripciones.

## 2. Tipografía
Para garantizar la legibilidad y el aspecto moderno, se utilizan fuentes Sans Serif.

- **Títulos (Headlines)**: `Inter`
  - Estilo: Semibold / Bold
- **Cuerpo de Texto (Body)**: `Roboto` o `Inter`
  - Estilo: Regular

## 3. Reglas de Diseño (UI/UX)

### Elementos de Interfaz
- **Bordes**: Redondeados suaves (`rounded-md` o `rounded-lg`) para evitar esquinas agresivas.
- **Sombras**: Sombras muy tenues (`shadow-sm`) para dar profundidad a las tarjetas sin saturar la vista.
- **Navegación**: Barra superior fija con menús desplegables limpios.
- **Iconografía**: Uso de iconos lineales y minimalistas. No se utilizan emojis en la interfaz final.

### Interacciones
- **Hover**: Los elementos interactivos deben cambiar ligeramente de color (ej. de azul oscuro a un tono más claro) para indicar que son clickeables.
- **Espaciado**: Uso generoso de márgenes y rellenos (padding) para evitar la sensación de amontonamiento de datos.

## 4. Implementación Actual en el Código

### Tokens de Tailwind (`tailwind.config.js`)
- `brand`: `#273e50` con escala `50`–`900`.
- `accent`: `#00e0c7`; `accent-strong`: `#00b3a0`.
- `canvas`: `#f9fafb`.
- Fuentes: `Inter` para títulos y cuerpo.
- Sombras: `card`, `card-hover`, `dropdown`.

### Componentes y Utilidades (`src/style.css`)
- Botones: `.btn`, `.btn-primary`, `.btn-accent`, `.btn-secondary`, `.btn-ghost`, `.btn-danger`, `.btn-sm`, `.icon-btn`.
- Formularios: `.input`, `.select`, `.textarea`, `.label`, `.field-error`, `.field-hint`.
- Contenedores: `.card`, `.card-padded`, `.section-title`, `.stat-card`.
- Tablas y estados: `.table-base`, `.badge`, `.empty-row`, `.skeleton`.
- Navegación: `.nav-link`.
- Impresión: cada vista de impresión incluye su propio reset A4 y oculta la interfaz en `@media print`.

### Componentes Compartidos
- `PageHeader.vue`: título, descripción, breadcrumb y acciones.
- `StatusBadge.vue`: estado unificado para documentos y catálogos.
- `EmptyState.vue`: estados vacíos consistentes.
- `ArticleSearchInput.vue`: búsqueda remota con debounce contra `/api/articles/search`.
- `ToastHost.vue` + `useToast.ts`: notificaciones globales de éxito/error.

## 5. Patron de seleccion de impuestos

### 5.1 TaxSearchInput
- Componente compartido: `src/components/TaxSearchInput.vue`.
- Se usa en las lineas de OC y factura de compra.
- Muestra nombre y codigo del impuesto, con la tasa como referencia.
- Carga todos los impuestos activos al enfocar y busca contra `/api/taxes/search?q=` con debounce de 200 ms.
- Permite teclado (flechas, Enter, Escape), boton de limpiar y estado deshabilitado.
- El boton de limpiar permite dejar la linea explicitamente sin impuesto.

### 5.2 Presentacion en tablas
- La columna **Impuesto** se ubica antes del total de linea.
- En modo lectura se muestra el nombre del impuesto o "Sin impuesto".
- Debajo del selector se muestra el monto calculado cuando la tasa es mayor que cero.
- El total de linea y los resumenes de subtotal, impuestos y total se actualizan en tiempo real con dos decimales y formato `es-DO`.

### 5.3 Configuracion de impuestos
- La vista `src/views/configuracion/Impuestos.vue` usa el mismo lenguaje visual del sistema: `.card`, `.stat-card`, `.table-base`, `.badge`, `.btn` y `.input`.
- El formulario se presenta en un panel lateral/modal con codigo, nombre, porcentaje y estado activo.
- La eliminacion se bloquea con un mensaje claro cuando el impuesto esta en uso.

### 5.4 Impresion
- Las plantillas A4 de OC y factura agregan la columna de impuesto y el desglose de impuestos en el bloque de totales.
- Se mantiene la regla de no imprimir la barra de herramientas y conservar colores con `print-color-adjust: exact`.

## 6. Pantallas de inventario multi-almacén

### 6.1 Inventario de mercancía (`/inventario/mercancia`)
- Filtros por almacén y búsqueda remota con debounce.
- Tarjetas de resumen: artículos, unidades y valor del inventario.
- Tabla con código, artículo, unidad, stock, CPP, valor y almacén.
- La vista consolidada muestra “Todos los almacenes” y usa el stock/CPP global.

### 6.2 Movimientos de almacén (`/inventario/movimientos`)
- Filtros por almacén, tipo de movimiento, rango de fechas y búsqueda.
- Tarjetas de resumen: movimientos, unidades netas y costo neto.
- Tabla con número de movimiento, fecha, almacén, artículo, tipo, cantidad, costo unitario, costo total, origen y notas.
- Las cantidades y costos negativos se muestran en rojo; las entradas en verde.
- Tipos visibles: entrada por liquidación, saldo inicial, salida de inventario y transferencia de entrada/salida.
- Las cantidades y costos se expresan en unidades base para conciliar con el stock.

### 6.3 Salidas de inventario (`/inventario/salidas`)
- Formulario con almacén, fecha, motivo, notas y líneas de artículos.
- El selector de artículos busca por código o nombre y consulta el stock y CPP del almacén elegido.
- Cada línea permite elegir la UM base o una conversión equivalente; la cantidad se convierte a unidades base.
- La cantidad convertida no puede exceder el stock disponible; el costo unitario corresponde a la UM elegida y es de solo lectura.
- Al confirmar se descuenta stock en unidades base y se genera un movimiento negativo.
- Listado filtrable por almacén, fechas y texto, con detalle y eliminación con reversión.

### 6.4 Transferencias entre almacenes (`/inventario/transferencias`)
- Formulario con almacén origen, almacén destino, fecha, notas y líneas.
- El selector de artículos busca por código o nombre; el origen y el destino deben ser distintos.
- Cada línea permite elegir la UM base o una conversión equivalente; la cantidad se convierte a unidades base antes de validar el stock de origen.
- El costo se toma del CPP de origen por unidad base y se convierte a la UM elegida.
- El listado muestra origen, destino, unidades base, costo y acciones de detalle/eliminación.
- La eliminación revierte el stock en destino y lo restaura en origen.
- Las vistas comparten el editor `InventoryFlowLines.vue` para seleccionar artículos, UM, validar stock y calcular el total.

### 6.5 Almacenes (`/inventario/almacenes`)
- CRUD en panel lateral con código, nombre y dirección.
- Acciones para activar/desactivar y marcar como predeterminado.
- Eliminación protegida cuando el almacén tiene liquidaciones, stock o movimientos, o cuando es predeterminado.
- Se usan badges con `bg-emerald-50 text-emerald-700` y `bg-slate-100 text-slate-600`.

### 6.6 Liquidación de mercancía
- Selector **Almacén destino** en los formularios de creación y edición.
- Se preselecciona el almacén predeterminado.
- La tabla y el detalle muestran el almacén asociado.
- se peude mejorar 
