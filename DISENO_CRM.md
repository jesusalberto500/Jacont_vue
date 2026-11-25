# Manual de Diseño UI/UX — JACONT

## Enfoque CRM moderno aplicado a Compras y Orden de Compra

> **Alcance:** documento de referencia visual y de interacción. No cambia reglas de negocio, endpoints, cálculos ni flujos funcionales. Las mejoras propuestas son de presentación, jerarquía, accesibilidad y consistencia.

------------------------------------------------------------------------

## 1. Resumen ejecutivo

JACONT ya tiene una base visual coherente (azul corporativo `#273e50`, acento turquesa `#00e0c7`, tarjetas blancas, fondo gris claro). El siguiente salto de calidad no consiste en cambiar la paleta, sino en **sistematizar los componentes**, reducir el ruido visual y hacer que cada pantalla responda una pregunta concreta del usuario.

Este manual define:

- Principios de diseño para un CRM/ERP moderno.
- Tokens de color, tipografía, espaciado, radios, sombras y movimiento.
- Sistema de botones y acciones.
- Patrones de tablas, formularios, estados y navegación.
- Reglas de accesibilidad WCAG 2.2 AA.
- Especificación de la pantalla de Orden de Compra.
- Especificación de la plantilla de impresión A4 implementada.

------------------------------------------------------------------------

## 2. Diagnóstico de la pantalla actual (Orden de Compra)

| Hallazgo | Impacto | Recomendación |
|:---|:---|:---|
| Cuatro acciones de texto por fila (Ver, Imprimir, Cotización, Factura) | Ruido y baja jerarquía; el usuario duda cuál es la acción principal | Dejar 1 acción primaria visible + menú de acciones secundarias |
| Estado siempre con el mismo color azul | No comunica avance real del documento | Badge semántico por estado (Abierta, Aprobada, Recibida, Anulada) |
| Sin estados vacíos, de carga o de error | La pantalla parece "rota" si la API no responde | Bloques explícitos para loading, vacío y error |
| Sin búsqueda, filtros ni paginación en la lista | Escala mal con muchas órdenes | Barra de herramientas + paginación |
| Uso de `alert()` para feedback | Interrumpe el flujo y no es accesible | Toasts no bloqueantes + validación inline |
| Botón de volver solo con icono | Falla accesibilidad si no tiene nombre accesible | `aria-label="Volver a la lista"` |
| Tabla con muchas columnas y acciones | Dificulta lectura en pantallas pequeñas | Priorizar 4–6 columnas + panel de detalle |
| Impresión inexistente | El usuario no puede compartir la OC | Plantilla A4 implementada con `window.print()` |
| Números sin formato tabular | Totales difíciles de comparar | Alineación derecha + cifras tabulares |

------------------------------------------------------------------------

## 3. Principios rectores

1.  **Una pantalla, una decisión.** Cada vista debe dejar claro cuál es la siguiente acción del usuario.
2.  **Jerarquía antes que decoración.** El tamaño, el peso y el espacio comunican importancia; no los colores llamativos.
3.  **Consistencia radical.** Un mismo patrón (botón, badge, tabla, formulario) se ve y se comporta igual en todos los módulos.
4.  **Divulgación progresiva.** Mostrar primero lo esencial; el detalle vive en el panel lateral, el expandible o la vista de detalle.
5.  **Feedback inmediato.** Toda acción debe responder: cargando, éxito, error o cambio de estado.
6.  **Densidad controlada.** Mostrar datos suficientes sin convertir la pantalla en una hoja de cálculo.
7.  **Accesibilidad por defecto.** Contraste, foco visible, teclado y nombres accesibles no son extras.
8.  **Impresión como ciudadano de primera.** Un documento imprimible debe verse como un documento, no como una captura de la app.

------------------------------------------------------------------------

## 4. Sistema de diseño (tokens)

### 4.1 Color

| Token | Valor | Uso |
|:---|:---|:---|
| `--color-primary` | `#273e50` | Marca, encabezados, barra superior, botón de confirmación |
| `--color-accent` | `#00e0c7` | Acción principal de creación, focos de marca, detalles |
| `--color-accent-strong` | `#00b3a0` | Texto/íconos sobre blanco cuando se necesita contraste |
| `--color-surface` | `#ffffff` | Tarjetas, tablas, formularios |
| `--color-canvas` | `#f9fafb` | Fondo general |
| `--color-border` | `#e5e7eb` | Bordes de tarjetas, tablas e inputs |
| `--color-text` | `#1f2937` | Texto principal |
| `--color-text-muted` | `#6b7280` | Texto secundario y metadatos |
| `--color-success` | `#16a34a` | Éxito, pagado, recibido |
| `--color-warning` | `#d97706` | Pendiente, por vencer, stock bajo |
| `--color-danger` | `#dc2626` | Error, anulación, eliminación |
| `--color-info` | `#2563eb` | Información, en proceso, abierta |

**Reglas de contraste**

- Texto normal: mínimo `4.5:1` contra su fondo.
- Texto grande (18 px+ o 14 px bold): mínimo `3:1`.
- Componentes e íconos: mínimo `3:1`.
- El turquesa `#00e0c7` **no se usa como color de texto sobre blanco**; se usa como fondo con texto `#273e50` o como acento.
- El estado nunca se comunica solo con color: siempre texto + punto/ícono.

### 4.2 Tipografía

| Nivel | Tamaño | Peso | Uso |
|:---|:---|:---|:---|
| Título de página | 24 px / 1.3 | 700 | `h1` de la vista |
| Título de sección | 18 px / 1.4 | 600 | Encabezado de tarjeta o formulario |
| Subtítulo | 14 px / 1.4 | 600 | Metadatos, etiquetas de tabla |
| Cuerpo | 14 px / 1.5 | 400 | Texto general |
| Secundario | 12 px / 1.4 | 400 | Ayudas, fechas, notas |
| Micro | 10–11 px / 1.3 | 700 + tracking | Badges, overlines |

Fuente recomendada: **Inter** (ya declarada en `style.css`), con fallback a `system-ui`.

### 4.3 Espaciado

Escala base de 4 px: `4, 8, 12, 16, 20, 24, 32, 40, 48, 64`.

- Padding interno de tarjeta: `24 px`.
- Separación entre secciones: `24–32 px`.
- Gap entre campos: `16–20 px`.
- Altura de fila de tabla: `40–48 px` (modo cómodo), `32–36 px` (modo compacto).

### 4.4 Radios, sombras y movimiento

| Elemento      | Radio    | Sombra                           |
|:--------------|:---------|:---------------------------------|
| Botón / input | `6–8 px` | ninguna                          |
| Tarjeta       | `12 px`  | `0 1px 2px rgba(0,0,0,.05)`      |
| Modal / hoja  | `16 px`  | `0 20px 40px rgba(15,23,42,.18)` |
| Badge         | `999 px` | ninguna                          |

- Transiciones: `150–200 ms`, `ease-out`.
- Respetar `prefers-reduced-motion`: desactivar animaciones no esenciales.
- Evitar animaciones de más de 300 ms en acciones frecuentes.

------------------------------------------------------------------------

## 5. Sistema de botones

### 5.1 Jerarquía

| Variante | Cuándo usarla | Estilo base |
|:---|:---|:---|
| **Primario (acento)** | Acción principal de la pantalla: crear, iniciar flujo | Fondo `#00e0c7`, texto `#273e50`, sin borde |
| **Confirmación (oscuro)** | Guardar/actualizar dentro de un formulario | Fondo `#273e50`, texto blanco |
| **Secundario** | Acción alternativa: imprimir, exportar, cancelar | Fondo blanco, borde `#d1d5db`, texto `#374151` |
| **Ghost / terciario** | Acciones de bajo peso dentro de filas o encabezados | Sin fondo, texto `#4b5563`, hover gris claro |
| **Peligro** | Eliminar, anular, revertir | Fondo blanco o rojo suave, texto `#dc2626`; confirmación obligatoria |
| **Enlace** | Navegación contextual | Texto con color de marca, subrayado solo en hover/focus |

**Regla de oro:** máximo **un botón primario** y **un botón de confirmación** por vista. Si hay dos acciones igual de importantes, una de ellas debe ser secundaria.

### 5.2 Tamaños

| Tamaño | Alto  | Padding X | Tipografía | Uso                                     |
|:-------|:------|:----------|:-----------|:----------------------------------------|
| `sm`   | 32 px | 12 px     | 12–13 px   | Filas de tabla, badges accionables      |
| `md`   | 40 px | 16 px     | 14 px      | Estándar de la app                      |
| `lg`   | 48 px | 20 px     | 15–16 px   | Cabecera de página, formularios móviles |

En móvil, el área táctil mínima debe ser **44 × 44 px**.

### 5.3 Estados obligatorios

| Estado | Comportamiento |
|:---|:---|
| Default | Color base |
| Hover | Oscurecer 8–10 % o fondo gris suave; nunca cambiar de familia de color |
| Active | Oscurecer un paso más o `scale(.98)` sutil |
| Focus visible | Anillo de 2 px con offset de 2 px, color de marca |
| Disabled | Opacidad 40–50 %, `cursor: not-allowed`, sin hover |
| Loading | Spinner + texto "Guardando…", conservar el ancho para evitar saltos |
| Éxito/Error | Feedback fuera del botón (toast o mensaje inline), no cambiar el botón permanentemente |

### 5.4 Contenido de botones

- Verbo + objeto: **"Nueva orden"**, **"Guardar cambios"**, **"Imprimir orden"**.
- Evitar "Aceptar", "OK", "Enviar" sin contexto.
- Icono a la izquierda del texto; en botones solo-icono, usar `aria-label`.
- No usar emojis en la interfaz final.
- Acciones destructivas separadas visual y espacialmente del resto.

### 5.5 Acciones en filas de tabla

Patrón recomendado:

1.  **Acción primaria visible** (ej. "Ver detalles" o el nombre del registro como enlace).
2.  **Menú de acciones** (⋯) para el resto: Imprimir, Cotización, Factura, Duplicar, Anular.
3.  **Nunca** más de 2–3 controles visibles por fila.
4.  Toda acción debe identificar el registro en su nombre accesible: `aria-label="Acciones para OC-0012"`.

> En la implementación actual se conservaron las acciones existentes y se añadió **Imprimir** como acción adicional, sin retirar ninguna funcionalidad.

------------------------------------------------------------------------

## 6. Formularios

- Etiqueta **arriba** del campo, asociada con `for`/`id`.
- Marcar campos requeridos con asterisco visual y `aria-required="true"`.
- Errores **inline**, debajo del campo, con `aria-invalid` y `aria-describedby`.
- Agrupar campos por bloques semánticos (Proveedor, Fechas, Artículos, Totales).
- Usar `read-only` para datos que se muestran pero no se editan; `disabled` solo cuando la acción no aplica.
- El botón de guardar debe estar siempre visible (footer sticky en formularios largos).
- No borrar lo que el usuario escribió ante un error de red.
- Confirmar antes de descartar cambios sin guardar.
- En tablas editables, validar en la celda y no solo al enviar.

------------------------------------------------------------------------

## 7. Tablas de datos

### 7.1 Estructura

| Parte | Regla |
|:---|:---|
| Título | Nombre del dataset + ventana de tiempo o filtro activo |
| Toolbar | Búsqueda, filtros, exportar y acciones masivas en una sola línea |
| Encabezado | `th scope="col"`, texto en sentence case, unidades visibles |
| Filas | Primera columna identifica el registro; acciones al final |
| Totales | Alineados a la derecha, cifras tabulares |
| Paginación | Visible si hay más de una página; indicar rango y total |

### 7.2 Reglas de usabilidad

- **4–6 columnas visibles** para la decisión principal; el resto va al detalle.
- La fila completa puede abrir el detalle; no obligar a buscar un enlace diminuto.
- Una acción primaria por fila; el resto en menú.
- Acciones masivas solo cuando hay selección; mostrar barra contextual.
- Estado con **texto + color + punto/ícono**.
- Encabezado fijo al hacer scroll en listas largas.
- Distinguir claramente: "no existen registros", "no hay resultados para el filtro" y "error al cargar".
- No usar filas alternas de color si la selección/hover ya comunica estado.
- Números a la derecha; textos a la izquierda; fechas en formato local consistente.

### 7.3 Densidad

| Modo     | Altura   | Uso                                  |
|:---------|:---------|:-------------------------------------|
| Compacto | 32–36 px | Monitoreo, muchas filas              |
| Cómodo   | 40–48 px | Administración general (recomendado) |
| Táctil   | 48–56 px | Móvil/tablet                         |

------------------------------------------------------------------------

## 8. Navegación y layout

- Barra superior fija con logo, módulos y acciones globales.
- Menús desplegables accesibles por teclado y clic (no depender solo de `hover`).
- Búsqueda global visible o accesible con atajo (`Ctrl/Cmd + K`).
- Breadcrumbs en vistas de detalle: `Compras / Órdenes de compra / OC-0012`.
- El detalle de un registro debe abrir en panel lateral o página propia, no en un modal gigante.
- Mantener la posición de la lista al volver del detalle.
- En móvil, priorizar acciones principales y usar tarjetas en lugar de tablas densas.

------------------------------------------------------------------------

## 9. Estados y feedback

| Estado | Regla visual |
|:---|:---|
| Cargando | Skeletons o spinner centrado; nunca pantalla en blanco |
| Vacío inicial | Ilustración/ícono + explicación + acción "Crear" |
| Sin resultados | Mensaje específico + botón "Limpiar filtros" |
| Error | Mensaje claro + acción "Reintentar" |
| Éxito | Toast de 3–5 s, no bloqueante |
| Error de formulario | Resumen + errores inline; foco en el primer campo inválido |
| Confirmación destructiva | Modal con nombre del registro y consecuencia explícita |

Microcopy: claro, en español, sin jerga técnica. Ejemplos:

- "No se pudieron cargar las órdenes de compra. Reintentar."
- "OC-0012 eliminada. Deshacer" (solo si es reversible).
- "Guardando cambios…"

------------------------------------------------------------------------

## 10. Accesibilidad (WCAG 2.2 AA)

- Contraste mínimo `4.5:1` en texto y `3:1` en componentes.
- Foco visible en todos los elementos interactivos; nunca `outline: none` sin reemplazo.
- Navegación completa por teclado; orden de tabulación lógico.
- Un solo `h1` por página y jerarquía de encabezados sin saltos.
- Etiquetas asociadas a todos los campos.
- Botones solo-icono con `aria-label`.
- Tablas con `thead`, `th scope="col"` y `aria-sort` si se ordena.
- Estados y errores anunciados con regiones `aria-live`.
- No depender del color para transmitir información.
- Respetar `prefers-reduced-motion`.
- Áreas táctiles mínimas de 44 × 44 px.
- Texto ampliable al 200 % sin pérdida de contenido.

------------------------------------------------------------------------

## 11. Aplicación a la Orden de Compra

### 11.1 Vista de lista

- Título: **Órdenes de Compra** + subtítulo con el alcance ("Planificación de adquisiciones").
- Acción primaria: **Nueva orden**.
- Toolbar: búsqueda por OC/proveedor, filtro por estado y rango de fechas.
- Columnas recomendadas: **OC #, Proveedor, Fecha, Total, Estado, Acciones**.
- Estado con badge semántico:

| Estado   | Estilo                          |
|:---------|:--------------------------------|
| Abierta  | Azul suave + punto azul         |
| Aprobada | Turquesa suave + punto turquesa |
| Recibida | Verde suave + punto verde       |
| Anulada  | Rojo suave + punto rojo         |

- Acciones: **Ver detalles** (primaria) + menú (Imprimir, Cotización, Factura).
- Totales con `tabular-nums` y dos decimales.

### 11.2 Vista de detalle

- Encabezado con OC #, estado y total destacado.
- Acciones: **Imprimir**, **Editar**, **Siguiente documento**.
- Datos del proveedor en tarjeta lateral o bloque superior.
- Tabla de artículos con código, descripción, U/M, cantidad, cantidad base, precio y total.
- Si hay conversión de unidades, mostrar la equivalencia debajo de la cantidad.
- Totales alineados a la derecha y separados visualmente.
- Bloque de trazabilidad: fecha de creación, usuario, documento origen.

### 11.3 Vista de creación/edición

- Mantener el workspace actual de una sola columna.
- Secciones: Proveedor y fecha → Artículos → Totales.
- Validar proveedor y al menos un artículo con cantidad/precio mayor a cero.
- Confirmar al cancelar si hay cambios sin guardar.

------------------------------------------------------------------------

## 12. Plantilla de impresión de Orden de Compra

### 12.1 Especificación

| Aspecto | Definición |
|:---|:---|
| Formato | A4 vertical |
| Márgenes | 12 mm |
| Fuente | Inter / system sans |
| Paleta | Azul `#273e50`, turquesa `#00b3a0` como acento, grises neutros |
| Salida | Impresión directa o "Guardar como PDF" del navegador |
| Dependencias | Ninguna; usa `window.print()` |
| Archivo | `src/views/compras/OrdenCompraPrint.vue` |

### 12.2 Bloques del documento

1.  **Encabezado:** marca JACONT, título "Orden de Compra", número `OC-####` y badge de estado.
2.  **Proveedor:** nombre, RNC, contacto, teléfono, email y dirección.
3.  **Metadatos:** fecha de emisión, estado, condiciones de pago, moneda y número de líneas.
4.  **Detalle de artículos:** #, código, descripción, U/M, cantidad, precio unitario y total.
    - Si hay factor de conversión, se muestra como nota secundaria.
5.  **Totales:** subtotal y total general destacado.
6.  **Observaciones:** condiciones estándar de confirmación de disponibilidad, precio y entrega.
7.  **Firmas:** elaborado por y autorizado por.
8.  **Pie:** leyenda de documento generado electrónicamente + fecha/hora de generación.

### 12.3 Reglas de impresión

- Ocultar toda la interfaz de la app (`body * { visibility: hidden }`) y mostrar solo la hoja.
- `@page { size: A4; margin: 12mm; }`.
- `print-color-adjust: exact` para conservar encabezados y badges.
- Evitar cortes dentro de filas y totales (`break-inside: avoid`).
- No incluir botones, menús, scrollbars ni sombras en la impresión.
- Probar con textos largos de proveedor y descripciones de artículos.
- Verificar que una orden con muchas líneas continúe correctamente en la página siguiente.

### 12.4 Flujo de uso implementado

1.  El usuario pulsa **Imprimir** en la lista o en el detalle.
2.  Se abre una vista previa A4 con barra de acciones.
3.  Pulsa **Imprimir / Guardar PDF**.
4.  El navegador abre el diálogo de impresión; puede imprimir o guardar como PDF.
5.  **Cerrar** vuelve a la pantalla sin modificar la orden.

> La implementación es aditiva: no altera el guardado, la búsqueda de artículos, las conversiones de unidad, los totales ni los botones de Cotización/Factura existentes.

------------------------------------------------------------------------

## 13. Microcopy recomendado

| Contexto | Texto |
|:---|:---|
| Acción principal de lista | Nueva orden |
| Guardar formulario | Guardar orden / Actualizar orden |
| Imprimir | Imprimir orden |
| Confirmación de impresión | Vista previa · Orden de Compra OC-0012 |
| Estado vacío | Aún no hay órdenes de compra. Crea la primera para iniciar el flujo de adquisición. |
| Sin resultados | No encontramos órdenes con ese filtro. Limpiar filtros. |
| Error de carga | No se pudieron cargar las órdenes. Reintentar. |
| Confirmación destructiva | ¿Anular la OC-0012? Esta acción no se puede deshacer. |

------------------------------------------------------------------------

## 14. Checklist de implementación

- [x] Paleta y tipografía base definidas.
- [x] Plantilla de impresión A4 de Orden de Compra.
- [x] Acción "Imprimir" en lista y detalle.
- [ ] Unificar badges de estado por semántica.
- [ ] Reemplazar `alert()` por toasts y errores inline.
- [ ] Añadir búsqueda, filtros y paginación a la lista.
- [ ] Añadir estados de carga, vacío y error.
- [ ] Convertir acciones secundarias de fila en menú `⋯`.
- [ ] Añadir `aria-label` a botones solo-icono.
- [ ] Implementar foco visible global.
- [ ] Crear componentes reutilizables: `BaseButton`, `BaseBadge`, `BaseTable`, `BaseInput`.
- [ ] Definir tokens en `tailwind.config.js` o variables CSS.
- [ ] Probar con teclado, lector de pantalla y zoom al 200 %.

------------------------------------------------------------------------

## 15. Fuentes y referencias consultadas

- Nielsen Norman Group — *Data Tables: Four Major User Tasks*.
- Eleken — *CRM UX Design: Principles, Examples, and What to Fix First*.
- RevoChamp — *CRM UI/UX Design (2026): Dashboards & Best Practices*.
- eSEOspace — *Accessibility Best Practices for CRM Design* (WCAG 2.2 AA).
- TheFrontkit — *CRM Dashboard Kit: Accessibility* (tablas, formularios, badges).
- Dworkz — *Data Table UX for B2B SaaS Products* (acciones masivas y estados).
- Figr — *Data Table Design: Layout, States and Accessibility* (densidad y jerarquía).
- Salesforce Help — *Design Accessible CRM Analytics Dashboards*.
- WebAIM Contrast Checker — verificación de contraste.

------------------------------------------------------------------------

**Mantenimiento:** este documento es la referencia de diseño para nuevos módulos. Cualquier componente nuevo debe reutilizar los tokens, botones y patrones aquí definidos antes de introducir variantes propias.
