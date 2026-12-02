/*
 * rapl-read : affiche les compteurs d'énergie RAPL (en microjoules), sans être root.
 *
 * Linux réserve la lecture de /sys/class/powercap/intel-rapl:*\/energy_uj à root.
 * Ce programme reçoit un seul droit, `cap_dac_read_search` (lire un fichier malgré
 * ses permissions), et ne s'en sert que pour ces compteurs :
 *   - il n'accepte aucun argument ;
 *   - il ne lit que les dossiers dont le nom est exactement « intel-rapl » suivi de
 *     « :chiffres » (par ex. intel-rapl:0, intel-rapl:0:1), donc aucun chemin
 *     ne peut sortir de /sys/class/powercap ;
 *   - il n'exécute rien et n'écrit rien.
 *
 * Sortie : une ligne par domaine, « <domaine> <microjoules> », par ex.
 *   intel-rapl:0 123456789
 * Le nom du domaine (package-0, core, psys…) et la valeur de rebouclage
 * (max_energy_range_uj) sont lisibles par tous : l'appelant les lit lui-même.
 *
 * Installation : voir installer.sh.
 */
#include <dirent.h>
#include <stdio.h>
#include <string.h>

#define BASE "/sys/class/powercap"
#define PREFIX "intel-rapl"

/* « intel-rapl » suivi d'au moins un « :chiffres », et rien d'autre. */
static int is_domain(const char *name) {
  size_t n = strlen(PREFIX);
  if (strncmp(name, PREFIX, n) != 0) return 0;
  const char *p = name + n;
  if (*p == '\0') return 0;
  while (*p) {
    if (*p++ != ':') return 0;
    if (*p < '0' || *p > '9') return 0;
    while (*p >= '0' && *p <= '9') p++;
  }
  return 1;
}

int main(int argc, char **argv) {
  (void)argv;
  if (argc != 1) {
    fputs("rapl-read : aucun argument accepté\n", stderr);
    return 2;
  }
  DIR *dir = opendir(BASE);
  if (!dir) {
    perror("rapl-read : " BASE);
    return 1;
  }
  int found = 0;
  struct dirent *e;
  while ((e = readdir(dir))) {
    if (!is_domain(e->d_name) || strlen(e->d_name) > 64) continue;
    char path[128];
    snprintf(path, sizeof path, BASE "/%s/energy_uj", e->d_name);
    FILE *f = fopen(path, "r");
    if (!f) continue;
    unsigned long long uj;
    if (fscanf(f, "%llu", &uj) == 1) {
      printf("%s %llu\n", e->d_name, uj);
      found++;
    }
    fclose(f);
  }
  closedir(dir);
  if (!found) {
    fputs("rapl-read : aucun compteur lisible (droit manquant ou machine sans RAPL)\n", stderr);
    return 1;
  }
  return 0;
}
