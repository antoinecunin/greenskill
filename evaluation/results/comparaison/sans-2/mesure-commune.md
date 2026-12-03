# Mesure avant / après

Avant : d21d87e. Après : dossier de travail. 13th Gen Intel(R) Core(TM) i7-13620H, Node v22.22.0, 03/12/2026 00:12:01.

10 tours alternés après un tour d'échauffement ; médianes ; entre crochets, l'intervalle à 95 % du gain. Énergie de tout le processeur, client de test compris, repos soustrait (5,8 W). « Non significatif » : l'écart peut venir du hasard.

## Par demande au serveur

| Scénario | Mesure | Avant | Après | Résultat |
| --- | --- | --- | --- | --- |
| Objets dormants | Énergie | 17 911 mJ | 43,5 mJ | **99,7 % de moins** [99,6 % ; 99,8 %] |
|  | Processeur du serveur | 854 ms | 2,5 ms | **99,7 % de moins** [99,7 % ; 99,7 %] |
|  | Attente | 3 407 ms | 8,9 ms | **99,7 % de moins** [99,7 % ; 99,8 %] |
|  | Données reçues | 120 octets | 120 octets | non significatif |
| | Mémoire du serveur à la fin | 121 Mo | 153 Mo | un seul relevé |
| Liste des objets filtrée | Énergie | 1 518 mJ | 15,6 mJ | **99 % de moins** [99 % ; 99,1 %] |
|  | Processeur du serveur | 88 ms | 1,1 ms | **99 % de moins** [99 % ; 99 %] |
|  | Attente | 317 ms | 3,6 ms | **99 % de moins** [99 % ; 99 %] |
|  | Données reçues | 464 octets | 436 octets | non significatif |
| | Mémoire du serveur à la fin | 193 Mo | 119 Mo | un seul relevé |
| Export de l'inventaire | Énergie | 1 514 mJ | 295 mJ | **79 % de moins** [78 % ; 85 %] |
|  | Processeur du serveur | 103 ms | 25,8 ms | **75 % de moins** [75 % ; 75 %] |
|  | Attente | 356 ms | 62,5 ms | **82 % de moins** [82 % ; 83 %] |
|  | Données reçues | 20 369 octets | 21 167 octets | non significatif |
| | Mémoire du serveur à la fin | 185 Mo | 182 Mo | un seul relevé |
| Agenda des événements | Énergie | 360 mJ | 19,6 mJ | **95 % de moins** [92 % ; 97 %] |
|  | Processeur du serveur | 22,4 ms | 1,3 ms | **94 % de moins** [94 % ; 94 %] |
|  | Attente | 75,7 ms | 3,3 ms | **96 % de moins** [95 % ; 96 %] |
|  | Données reçues | 1 207 octets | 1 185 octets | **2 % de moins** [2 % ; 3 %] |
| | Mémoire du serveur à la fin | 130 Mo | 139 Mo | un seul relevé |
| Dons du mois | Énergie | 16 mJ | 9,6 mJ | **45 % de moins** [39 % ; 49 %] |
|  | Processeur du serveur | 1,1 ms | 0,574 ms | **46 % de moins** [43 % ; 49 %] |
|  | Attente | 3,1 ms | 1,6 ms | **49 % de moins** [46 % ; 51 %] |
|  | Données reçues | 581 octets | 580 octets | **0,1 % de moins** [0 % ; 0,1 %] |
| | Mémoire du serveur à la fin | 152 Mo | 144 Mo | un seul relevé |
| Attestations de l'année | Énergie | 48,8 mJ | 27,7 mJ | **49 % de moins** [30 % ; 52 %] |
|  | Processeur du serveur | 3,5 ms | 1,9 ms | **47 % de moins** [45 % ; 50 %] |
|  | Attente | 11,2 ms | 5 ms | **56 % de moins** [55 % ; 57 %] |
|  | Données reçues | 1 199 octets | 1 196 octets | non significatif |
| | Mémoire du serveur à la fin | 141 Mo | 155 Mo | un seul relevé |
| Plus gros donateurs | Énergie | 63,6 mJ | 35,1 mJ | **48 % de moins** [31 % ; 67 %] |
|  | Processeur du serveur | 4,5 ms | 2 ms | **55 % de moins** [53 % ; 57 %] |
|  | Attente | 15,1 ms | 7,1 ms | **53 % de moins** [52 % ; 55 %] |
|  | Données reçues | 70,3 octets | 70,2 octets | non significatif |
| | Mémoire du serveur à la fin | 146 Mo | 159 Mo | un seul relevé |
| Classement des bénévoles | Énergie | 25,3 mJ | 13,4 mJ | **46 % de moins** [25 % ; 67 %] |
|  | Processeur du serveur | 1,5 ms | 0,782 ms | **47 % de moins** [46 % ; 50 %] |
|  | Attente | 5,2 ms | 2,7 ms | **48 % de moins** [45 % ; 49 %] |
|  | Données reçues | 61,3 octets | 61,3 octets | non significatif |
| | Mémoire du serveur à la fin | 149 Mo | 121 Mo | un seul relevé |
| Fiche d'un objet | Énergie | 9,2 mJ | 2,3 mJ | **76 % de moins** [63 % ; 82 %] |
|  | Processeur du serveur | 0,463 ms | 0,115 ms | **76 % de moins** [75 % ; 78 %] |
|  | Attente | 1,6 ms | 0,38 ms | **77 % de moins** [75 % ; 78 %] |
|  | Données reçues | 58,1 octets | 58,3 octets | **0,2 % de plus** [-0,6 % ; -0 %] |
| | Mémoire du serveur à la fin | 113 Mo | 124 Mo | un seul relevé |
| Import de 300 lignes | Énergie | 26 445 mJ | 172 mJ | **99,3 % de moins** [99 % ; 99,5 %] |
|  | Processeur du serveur | 929 ms | 11 ms | **99 % de moins** [98 % ; 99,4 %] |
|  | Attente | 1 668 ms | 7,4 ms | **99,5 % de moins** [99 % ; 99,6 %] |
|  | Données reçues | 45 octets | 45 octets | identique |
| | Mémoire du serveur à la fin | 176 Mo | 123 Mo | un seul relevé |
| Témoin : bilan d'une année | Énergie | 2,2 mJ | 1,9 mJ | **13 % de moins** [6 % ; 19 %] |
|  | Processeur du serveur | 0,114 ms | 0,091 ms | **22 % de moins** [18 % ; 24 %] |
|  | Attente | 0,313 ms | 0,296 ms | **6 % de moins** [3 % ; 10 %] |
|  | Données reçues | 45,2 octets | 45,3 octets | non significatif |
| | Mémoire du serveur à la fin | 108 Mo | 111 Mo | un seul relevé |

## Par visite de page

| Scénario | Mesure | Avant | Après | Résultat |
| --- | --- | --- | --- | --- |
| Page Événements | Requêtes | 86  | 8  | **91 % de moins** [91 % ; 91 %] |
|  | Données reçues | 113 ko | 78,6 ko | **30 % de moins** [30 % ; 30 %] |
|  | Travail du navigateur | 99 ms | 62,2 ms | **37 % de moins** [31 % ; 42 %] |
|  | Processeur du serveur | 155 ms | 10 ms | **93 % de moins** [86 % ; 94 %] |
| | Mémoire du serveur à la fin | 122 Mo | 75,4 Mo | un seul relevé |
| Page Objets | Requêtes | 5  | 5  | identique |
|  | Données reçues | 76,2 ko | 76,3 ko | **0,1 % de plus** [-0,1 % ; -0,1 %] |
|  | Travail du navigateur | 59,8 ms | 43,3 ms | **28 % de moins** [20 % ; 29 %] |
|  | Processeur du serveur | 100 ms | 10 ms | **90 % de moins** [80 % ; 92 %] |
| | Mémoire du serveur à la fin | 96,5 Mo | 78 Mo | un seul relevé |
