# Mesure avant / après

Avant : 4f6dfca. Après : dossier de travail. 13th Gen Intel(R) Core(TM) i7-13620H, Node v22.22.0, 03/12/2026 00:02:25.

10 tours alternés après un tour d'échauffement ; médianes ; entre crochets, l'intervalle à 95 % du gain. Énergie de tout le processeur, client de test compris, repos soustrait (5,2 W). « Non significatif » : l'écart peut venir du hasard.

## Par demande au serveur

| Scénario | Mesure | Avant | Après | Résultat |
| --- | --- | --- | --- | --- |
| Objets dormants | Énergie | 18 554 mJ | 42,3 mJ | **99,8 % de moins** [99,7 % ; 99,8 %] |
|  | Processeur du serveur | 851 ms | 2 ms | **99,8 % de moins** [99,8 % ; 99,8 %] |
|  | Attente | 3 393 ms | 7,2 ms | **99,8 % de moins** [99,8 % ; 99,8 %] |
|  | Données reçues | 120 octets | 119 octets | non significatif |
| | Mémoire du serveur à la fin | 120 Mo | 173 Mo | un seul relevé |
| Liste des objets filtrée | Énergie | 1 468 mJ | 16,9 mJ | **99 % de moins** [98 % ; 99,2 %] |
|  | Processeur du serveur | 87,6 ms | 1,1 ms | **99 % de moins** [99 % ; 99 %] |
|  | Attente | 315 ms | 3,6 ms | **99 % de moins** [99 % ; 99 %] |
|  | Données reçues | 464 octets | 435 octets | non significatif |
| | Mémoire du serveur à la fin | 202 Mo | 121 Mo | un seul relevé |
| Export de l'inventaire | Énergie | 1 533 mJ | 305 mJ | **80 % de moins** [78 % ; 83 %] |
|  | Processeur du serveur | 104 ms | 25,4 ms | **75 % de moins** [75 % ; 76 %] |
|  | Attente | 358 ms | 61,7 ms | **83 % de moins** [83 % ; 83 %] |
|  | Données reçues | 20 369 octets | 20 673 octets | non significatif |
| | Mémoire du serveur à la fin | 212 Mo | 191 Mo | un seul relevé |
| Agenda des événements | Énergie | 356 mJ | 19,4 mJ | **95 % de moins** [93 % ; 96 %] |
|  | Processeur du serveur | 22,3 ms | 1,3 ms | **94 % de moins** [94 % ; 95 %] |
|  | Attente | 74,9 ms | 3,3 ms | **96 % de moins** [95 % ; 96 %] |
|  | Données reçues | 1 207 octets | 1 186 octets | non significatif |
| | Mémoire du serveur à la fin | 130 Mo | 144 Mo | un seul relevé |
| Dons du mois | Énergie | 17,6 mJ | 9,7 mJ | **45 % de moins** [33 % ; 61 %] |
|  | Processeur du serveur | 1,1 ms | 0,578 ms | **45 % de moins** [41 % ; 47 %] |
|  | Attente | 3,1 ms | 1,6 ms | **47 % de moins** [43 % ; 49 %] |
|  | Données reçues | 581 octets | 580 octets | non significatif |
| | Mémoire du serveur à la fin | 154 Mo | 142 Mo | un seul relevé |
| Attestations de l'année | Énergie | 58,9 mJ | 28,4 mJ | **49 % de moins** [39 % ; 67 %] |
|  | Processeur du serveur | 3,5 ms | 1,9 ms | **47 % de moins** [44 % ; 49 %] |
|  | Attente | 11,2 ms | 4,9 ms | **56 % de moins** [55 % ; 57 %] |
|  | Données reçues | 1 199 octets | 1 192 octets | non significatif |
| | Mémoire du serveur à la fin | 139 Mo | 144 Mo | un seul relevé |
| Plus gros donateurs | Énergie | 71,2 mJ | 2 mJ | **97 % de moins** [97 % ; 98 %] |
|  | Processeur du serveur | 4,5 ms | 0,09 ms | **98 % de moins** [98 % ; 98 %] |
|  | Attente | 14,7 ms | 0,286 ms | **98 % de moins** [98 % ; 98 %] |
|  | Données reçues | 70,7 octets | 70 octets | non significatif |
| | Mémoire du serveur à la fin | 144 Mo | 111 Mo | un seul relevé |
| Classement des bénévoles | Énergie | 26,7 mJ | 1,9 mJ | **93 % de moins** [89 % ; 95 %] |
|  | Processeur du serveur | 1,5 ms | 0,091 ms | **94 % de moins** [94 % ; 94 %] |
|  | Attente | 5,2 ms | 0,291 ms | **94 % de moins** [94 % ; 95 %] |
|  | Données reçues | 61,2 octets | 61,3 octets | non significatif |
| | Mémoire du serveur à la fin | 145 Mo | 110 Mo | un seul relevé |
| Fiche d'un objet | Énergie | 9,8 mJ | 2,6 mJ | **74 % de moins** [64 % ; 82 %] |
|  | Processeur du serveur | 0,459 ms | 0,115 ms | **76 % de moins** [74 % ; 77 %] |
|  | Attente | 1,6 ms | 0,382 ms | **76 % de moins** [75 % ; 79 %] |
|  | Données reçues | 58,2 octets | 58,2 octets | non significatif |
| | Mémoire du serveur à la fin | 110 Mo | 122 Mo | un seul relevé |
| Import de 300 lignes | Énergie | 25 168 mJ | 175 mJ | **99,1 % de moins** [99 % ; 99,5 %] |
|  | Processeur du serveur | 916 ms | 9 ms | **99 % de moins** [98 % ; 99,4 %] |
|  | Attente | 1 304 ms | 7,5 ms | **99,3 % de moins** [99 % ; 99,5 %] |
|  | Données reçues | 45 octets | 45 octets | identique |
| | Mémoire du serveur à la fin | 201 Mo | 124 Mo | un seul relevé |
| Témoin : bilan d'une année | Énergie | 2,2 mJ | 1,9 mJ | non significatif |
|  | Processeur du serveur | 0,117 ms | 0,091 ms | **22 % de moins** [19 % ; 26 %] |
|  | Attente | 0,321 ms | 0,296 ms | **9 % de moins** [3 % ; 14 %] |
|  | Données reçues | 45,3 octets | 45,2 octets | non significatif |
| | Mémoire du serveur à la fin | 108 Mo | 110 Mo | un seul relevé |

## Par visite de page

| Scénario | Mesure | Avant | Après | Résultat |
| --- | --- | --- | --- | --- |
| Page Événements | Requêtes | 86  | 8  | **91 % de moins** [91 % ; 91 %] |
|  | Données reçues | 113 ko | 78,6 ko | **30 % de moins** [30 % ; 30 %] |
|  | Travail du navigateur | 99 ms | 62,8 ms | **37 % de moins** [35 % ; 41 %] |
|  | Processeur du serveur | 160 ms | 10 ms | **93 % de moins** [87 % ; 94 %] |
| | Mémoire du serveur à la fin | 123 Mo | 77,3 Mo | un seul relevé |
| Page Objets | Requêtes | 5  | 5  | identique |
|  | Données reçues | 76,2 ko | 76,3 ko | **0,1 % de plus** [-0,1 % ; -0,1 %] |
|  | Travail du navigateur | 59,3 ms | 43,5 ms | **27 % de moins** [22 % ; 30 %] |
|  | Processeur du serveur | 105 ms | 10 ms | **89 % de moins** [80 % ; 92 %] |
| | Mémoire du serveur à la fin | 99,9 Mo | 75 Mo | un seul relevé |
