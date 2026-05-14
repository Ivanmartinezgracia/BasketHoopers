¡Claro! Entiendo que quieres automatizar el flujo de Git (añadir, comentar y subir) en un solo comando para tu entorno de OpenCode.

Como OpenCode suele basarse en entornos Unix/Linux o terminales integradas, lo más eficiente es crear un Script de Bash o una Función de Shell. Aquí tienes una versión robusta y con "estilo":

Opción 1: Script de Bash (Recomendado)
Crea un archivo llamado comitar (sin extensión) en tu carpeta de binarios o en la raíz de tu proyecto.

Bash
#!/bin/bash

# Comprobar si se pasó un mensaje
if [ -z "$1" ]
then
    echo "❌ Error: Necesitas escribir un mensaje para el commit."
    echo "Uso: comitar 'mi mensaje de cambio'"
    exit 1
fi

echo "🚀 Iniciando proceso de commit en OpenCode..."

# 1. Añadir todos los cambios
git add .

# 2. Hacer el commit con el mensaje pasado por argumento
git commit -m "$1"

# 3. Empujar a la rama actual
git push

echo "✅ ¡Todo listo! Cambios subidos correctamente."