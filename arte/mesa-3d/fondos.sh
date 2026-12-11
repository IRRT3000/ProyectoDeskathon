B="/c/Program Files/Blender Foundation/Blender 5.2/blender.exe"
for x in "fondo dia" "fondo noche" "fondo gala" "fondo-posada noche" "cosas-posada noche" "fondo-tacos dia" "cosas-tacos dia" "vista-tacos dia"; do
 "$B" -b --factory-startup -P escena.py -- $x 128 2>&1 | grep -E "Error|line " | grep -v -e OptiX -e Deprec; echo "listo $x"
done
