#!/bin/bash
echo "⚠️ ADVERTENCIA: Esto eliminará TODOS los datos de la base de datos (PostgreSQL en Podman)."
read -p "¿Estás seguro de que deseas continuar? (s/n): " -n 1 -r
echo
if [[ $REPLY =~ ^[Ss]$ ]]; then
    echo "🧹 Limpiando base de datos..."
    podman exec -it postgre-SWCD psql -U swcd_user -d swcd_db -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"
    echo "✅ Base de datos limpia. Todas las tablas han sido eliminadas."
else
    echo "❌ Operación cancelada."
fi
