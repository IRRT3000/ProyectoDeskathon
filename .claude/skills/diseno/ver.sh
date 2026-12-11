#!/bin/bash
# Dibuja una pantalla al tamaño de un celular.
# Uso: bash .claude/skills/diseno/ver.sh <archivo.dc.html> <ancho> <alto>
# Deja la imagen en la carpeta "vistas", junto a la carpeta del archivo.
set -e
dir="$(cd "$(dirname "$1")" && pwd -W 2>/dev/null || pwd)"; base="$(basename "$1")"; n="${base%.dc.html}"; n="${n%.html}"
out="$(dirname "$dir")/vistas"; mkdir -p "$out"; rm -f "${out:?}/${n:?}.png"
# Edge no abre ventanas de menos de 500 px: la pantalla va dentro de un marco del ancho exacto.
printf '<!doctype html><body style="margin:0"><iframe src="file:///%s/%s" style="border:0;width:%spx;height:%spx;display:block"></iframe>' "$dir" "$base" "$2" "$3" > "$out/$n.html"
"/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" --headless=new --disable-gpu --hide-scrollbars --allow-file-access-from-files \
  --force-device-scale-factor=2 --window-size=$(( $2 > 520 ? $2 : 520 )),"$3" --virtual-time-budget=6000 \
  --user-data-dir="$out/edge-$n" --screenshot="$out/$n.png" "file:///$out/$n.html" >/dev/null 2>&1 || true
for _ in 1 2 3 4 5 6 7 8 9 10; do [ -f "$out/$n.png" ] && break; sleep 1; done
[ -f "$out/$n.png" ] && echo "$out/$n.png" || { echo "No se pudo dibujar $1" >&2; exit 1; }
