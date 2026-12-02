#!/bin/sh
# Installe rapl-read dans /usr/local/bin avec le seul droit de lire les compteurs.
# À lancer une fois : sudo sh installer.sh
# Pour désinstaller : sudo rm /usr/local/bin/rapl-read
set -eu

if [ "$(id -u)" -ne 0 ]; then
  echo "À lancer avec sudo : sudo sh $0" >&2
  exit 1
fi

SRC="$(cd "$(dirname "$0")" && pwd)/rapl-read.c"
DEST=/usr/local/bin/rapl-read

# compilé par root depuis la source relue, puis installé en lecture seule pour les autres
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
cp "$SRC" "$TMP/rapl-read.c"
gcc -O2 -Wall -Wextra -Werror -o "$TMP/rapl-read" "$TMP/rapl-read.c"
install -o root -g root -m 0755 "$TMP/rapl-read" "$DEST"

# un seul droit : lire un fichier malgré ses permissions (pas de SUID, pas de root)
setcap cap_dac_read_search=ep "$DEST"

echo "Installé : $(getcap "$DEST")"
