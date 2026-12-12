# Saca todas las piezas del partido. Uso: bash partido.sh  (unos 20 minutos con la GPU)
B="/c/Program Files/Blender Foundation/Blender 5.2/blender.exe"
corre() { "$B" -b --factory-startup -P partido.py -- "$@" 2>&1 | grep -E "Error|line |Traceback" | grep -v -e OptiX -e Deprec; echo "listo $1 $(date +%H:%M:%S)"; }
corre prueba 64
corre fondo 160
corre cosas 64
corre gente 64
corre vista 128
