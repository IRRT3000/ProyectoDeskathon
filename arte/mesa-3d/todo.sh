B="/c/Program Files/Blender Foundation/Blender 5.2/blender.exe"
for a in dia noche gala; do
 "$B" -b --factory-startup -P escena.py -- fondo $a 160 2>&1 | grep -E "Error|line " | grep -v -e OptiX -e Deprec
 "$B" -b --factory-startup -P escena.py -- cosas $a 64 2>&1 | grep -E "Error|line " | grep -v -e OptiX -e Deprec
 "$B" -b --factory-startup -P escena.py -- gente $a 64 2>&1 | grep -E "Error|line " | grep -v -e OptiX -e Deprec
 echo "listo $a $(ls sal/$a | wc -l)"
done
