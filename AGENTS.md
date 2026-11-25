# Reglas del proyecto JACONT

## Regla de eliminación (obligatoria)

- **Ningún registro ni movimiento se elimina físicamente.** Cuando un requisito, botón o pantalla diga «Eliminar», se interpreta siempre como **ocultar** (soft delete).
- Para ocultar se debe marcar el estado correspondiente (`is_active = 0`, `deleted_at = NOW()`, `estado`/`status` inactivo, etc.) y conservar el registro y su historial. No usar `DELETE` sobre movimientos, documentos ni sus líneas.
- Aplica a cobros, pagos, depósitos, conciliaciones, movimientos bancarios, movimientos de caja/inventario, facturas y cualquier otro movimiento contable.

## Regla de auditoría (obligatoria)

- Toda tabla de base de datos debe tener `updated_at` como campo de **última modificación**.
- Se define como: `TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)`.
- Al agregarlo a tablas existentes, se usa `created_at` como valor inicial cuando la tabla lo tiene.
- Las vistas no requieren el campo propio; deben tomarlo de las tablas base cuando se muestre auditoría.
