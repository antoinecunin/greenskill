# Mesure avant / après

Avant : c0f2664. Après : dossier de travail. 13th Gen Intel(R) Core(TM) i7-13620H, Node v22.22.0, 02/12/2026 22:53:03.

10 tours alternés après un tour d'échauffement ; médianes ; entre crochets, l'intervalle à 95 % du gain. Énergie de tout le processeur, client de test compris, repos soustrait (8,6 W). « Non significatif » : l'écart peut venir du hasard.

## Par demande au serveur

| Scénario | Mesure | Avant | Après | Résultat |
| --- | --- | --- | --- | --- |
| Reprise d'un tableur (une ligne) | Énergie | 45 mJ | 41,3 mJ | non significatif |
|  | Processeur du serveur | 2,5 ms | 2,5 ms | non significatif |
|  | Attente | 2,2 ms | 2,1 ms | **3 % de moins** [0,1 % ; 5 %] |
|  | Données reçues | 43 octets | 43 octets | identique |
| | Mémoire du serveur à la fin | 139 Mo | 131 Mo | un seul relevé |
| Attestations de l'année | Énergie | 44,8 mJ | 25,8 mJ | **42 % de moins** [25 % ; 58 %] |
|  | Processeur du serveur | 3,5 ms | 1,9 ms | **47 % de moins** [44 % ; 49 %] |
|  | Attente | 11,3 ms | 4,9 ms | **56 % de moins** [55 % ; 57 %] |
|  | Données reçues | 1 195 octets | 1 195 octets | non significatif |
| | Mémoire du serveur à la fin | 141 Mo | 141 Mo | un seul relevé |
| Plus gros donateurs | Énergie | 60,2 mJ | 28,3 mJ | **53 % de moins** [34 % ; 71 %] |
|  | Processeur du serveur | 4,6 ms | 1,9 ms | **58 % de moins** [56 % ; 60 %] |
|  | Attente | 15,4 ms | 6,7 ms | **56 % de moins** [55 % ; 58 %] |
|  | Données reçues | 69,9 octets | 69,8 octets | non significatif |
| | Mémoire du serveur à la fin | 145 Mo | 155 Mo | un seul relevé |
| Fiche d'un objet | Énergie | 8 mJ | 2,1 mJ | **73 % de moins** [69 % ; 80 %] |
|  | Processeur du serveur | 0,464 ms | 0,115 ms | **76 % de moins** [75 % ; 77 %] |
|  | Attente | 1,6 ms | 0,379 ms | **77 % de moins** [76 % ; 78 %] |
|  | Données reçues | 58,2 octets | 58,3 octets | non significatif |
| | Mémoire du serveur à la fin | 109 Mo | 122 Mo | un seul relevé |
| Recherche | Énergie | 2,7 mJ | 2,3 mJ | non significatif |
|  | Processeur du serveur | 0,191 ms | 0,148 ms | **22 % de moins** [20 % ; 25 %] |
|  | Attente | 0,46 ms | 0,395 ms | **14 % de moins** [13 % ; 16 %] |
|  | Données reçues | 295 octets | 295 octets | non significatif |
| | Mémoire du serveur à la fin | 107 Mo | 112 Mo | un seul relevé |
| Bilan d'une année (code non corrigé) | Énergie | 1,9 mJ | 1,7 mJ | non significatif |
|  | Processeur du serveur | 0,109 ms | 0,092 ms | **16 % de moins** [15 % ; 19 %] |
|  | Attente | 0,301 ms | 0,3 ms | **1 % de moins** [0,9 % ; 6 %] |
|  | Données reçues | 45,3 octets | 45,2 octets | non significatif |
| | Mémoire du serveur à la fin | 107 Mo | 112 Mo | un seul relevé |

## Par visite de page

| Scénario | Mesure | Avant | Après | Résultat |
| --- | --- | --- | --- | --- |
| Objets | Requêtes | 5  | 5  | identique |
|  | Données reçues | 76,2 ko | 76,3 ko | **0,1 % de plus** [-0,1 % ; -0,1 %] |
|  | Travail du navigateur | 59,5 ms | 44,5 ms | **26 % de moins** [22 % ; 28 %] |
|  | Processeur du serveur | 100 ms | 10 ms | **89 % de moins** [83 % ; 91 %] |
| | Mémoire du serveur à la fin | 127 Mo | 75,5 Mo | un seul relevé |
