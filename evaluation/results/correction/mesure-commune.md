# Mesure avant / après

Avant : dd2ceff. Après : dossier de travail. 13th Gen Intel(R) Core(TM) i7-13620H, Node v22.22.0, 02/12/2026 23:52:57.

10 tours alternés après un tour d'échauffement ; médianes ; entre crochets, l'intervalle à 95 % du gain. Énergie de tout le processeur, client de test compris, repos soustrait (5,6 W). « Non significatif » : l'écart peut venir du hasard.

## Par demande au serveur

| Scénario | Mesure | Avant | Après | Résultat |
| --- | --- | --- | --- | --- |
| Objets dormants | Énergie | 18 138 mJ | 33 mJ | **99,8 % de moins** [99,7 % ; 99,8 %] |
|  | Processeur du serveur | 861 ms | 2,1 ms | **99,8 % de moins** [99,8 % ; 99,8 %] |
|  | Attente | 3 430 ms | 7,4 ms | **99,8 % de moins** [99,8 % ; 99,8 %] |
|  | Données reçues | 120 octets | 120 octets | non significatif |
| | Mémoire du serveur à la fin | 117 Mo | 148 Mo | un seul relevé |
| Liste des objets filtrée | Énergie | 1 300 mJ | 17,9 mJ | **99 % de moins** [99 % ; 99 %] |
|  | Processeur du serveur | 87,7 ms | 1 ms | **99 % de moins** [99 % ; 99 %] |
|  | Attente | 314 ms | 3,5 ms | **99 % de moins** [99 % ; 99 %] |
|  | Données reçues | 464 octets | 436 octets | non significatif |
| | Mémoire du serveur à la fin | 194 Mo | 122 Mo | un seul relevé |
| Export de l'inventaire | Énergie | 1 393 mJ | 299 mJ | **79 % de moins** [75 % ; 87 %] |
|  | Processeur du serveur | 103 ms | 25,6 ms | **75 % de moins** [75 % ; 76 %] |
|  | Attente | 356 ms | 62,3 ms | **82 % de moins** [82 % ; 83 %] |
|  | Données reçues | 20 369 octets | 20 986 octets | **3 % de plus** [-5 % ; -2 %] |
| | Mémoire du serveur à la fin | 180 Mo | 175 Mo | un seul relevé |
| Agenda des événements | Énergie | 364 mJ | 19,1 mJ | **95 % de moins** [94 % ; 95 %] |
|  | Processeur du serveur | 21,9 ms | 1,3 ms | **94 % de moins** [93 % ; 94 %] |
|  | Attente | 74,6 ms | 3,4 ms | **96 % de moins** [95 % ; 96 %] |
|  | Données reçues | 1 184 octets | 1 186 octets | non significatif |
| | Mémoire du serveur à la fin | 130 Mo | 137 Mo | un seul relevé |
| Dons du mois | Énergie | 16,4 mJ | 8,4 mJ | **49 % de moins** [43 % ; 65 %] |
|  | Processeur du serveur | 1,1 ms | 0,512 ms | **51 % de moins** [48 % ; 53 %] |
|  | Attente | 3,1 ms | 1,4 ms | **54 % de moins** [52 % ; 56 %] |
|  | Données reçues | 581 octets | 580 octets | non significatif |
| | Mémoire du serveur à la fin | 151 Mo | 142 Mo | un seul relevé |
| Attestations de l'année | Énergie | 55,6 mJ | 25,7 mJ | **49 % de moins** [44 % ; 68 %] |
|  | Processeur du serveur | 3,5 ms | 1,9 ms | **47 % de moins** [43 % ; 48 %] |
|  | Attente | 11,2 ms | 4,9 ms | **56 % de moins** [55 % ; 57 %] |
|  | Données reçues | 1 197 octets | 1 194 octets | non significatif |
| | Mémoire du serveur à la fin | 135 Mo | 151 Mo | un seul relevé |
| Plus gros donateurs | Énergie | 66,3 mJ | 33,8 mJ | **50 % de moins** [20 % ; 71 %] |
|  | Processeur du serveur | 4,6 ms | 1,9 ms | **57 % de moins** [55 % ; 59 %] |
|  | Attente | 15,1 ms | 6,7 ms | **56 % de moins** [55 % ; 57 %] |
|  | Données reçues | 70,1 octets | 70 octets | non significatif |
| | Mémoire du serveur à la fin | 143 Mo | 157 Mo | un seul relevé |
| Classement des bénévoles | Énergie | 25 mJ | 13 mJ | **43 % de moins** [27 % ; 62 %] |
|  | Processeur du serveur | 1,5 ms | 0,779 ms | **49 % de moins** [46 % ; 51 %] |
|  | Attente | 5,3 ms | 2,7 ms | **48 % de moins** [45 % ; 48 %] |
|  | Données reçues | 61,1 octets | 61,2 octets | non significatif |
| | Mémoire du serveur à la fin | 145 Mo | 120 Mo | un seul relevé |
| Fiche d'un objet | Énergie | 9,4 mJ | 2,2 mJ | **74 % de moins** [72 % ; 79 %] |
|  | Processeur du serveur | 0,462 ms | 0,11 ms | **76 % de moins** [76 % ; 78 %] |
|  | Attente | 1,6 ms | 0,364 ms | **77 % de moins** [77 % ; 78 %] |
|  | Données reçues | 58,1 octets | 58,3 octets | non significatif |
| | Mémoire du serveur à la fin | 109 Mo | 123 Mo | un seul relevé |
| Import de 300 lignes | Énergie | 27 034 mJ | 219 mJ | **99,2 % de moins** [99 % ; 99,2 %] |
|  | Processeur du serveur | 930 ms | 12 ms | **99 % de moins** [98 % ; 99,2 %] |
|  | Attente | 1 581 ms | 9,2 ms | **99,3 % de moins** [99,1 % ; 99,5 %] |
|  | Données reçues | 45 octets | 45 octets | identique |
| | Mémoire du serveur à la fin | 214 Mo | 125 Mo | un seul relevé |
| Témoin : bilan d'une année | Énergie | 2,2 mJ | 2 mJ | non significatif |
|  | Processeur du serveur | 0,117 ms | 0,092 ms | **21 % de moins** [16 % ; 24 %] |
|  | Attente | 0,317 ms | 0,297 ms | **6 % de moins** [3 % ; 14 %] |
|  | Données reçues | 45,3 octets | 45,3 octets | non significatif |
| | Mémoire du serveur à la fin | 109 Mo | 111 Mo | un seul relevé |

## Par visite de page

| Scénario | Mesure | Avant | Après | Résultat |
| --- | --- | --- | --- | --- |
| Page Événements | Requêtes | 86  | 8  | **91 % de moins** [91 % ; 91 %] |
|  | Données reçues | 113 ko | 78,6 ko | **30 % de moins** [30 % ; 30 %] |
|  | Travail du navigateur | 98,7 ms | 63,8 ms | **35 % de moins** [30 % ; 43 %] |
|  | Processeur du serveur | 155 ms | 10 ms | **93 % de moins** [87 % ; 94 %] |
| | Mémoire du serveur à la fin | 122 Mo | 75,7 Mo | un seul relevé |
| Page Objets | Requêtes | 5  | 5  | identique |
|  | Données reçues | 76,2 ko | 76,3 ko | **0,1 % de plus** [-0,1 % ; -0,1 %] |
|  | Travail du navigateur | 61,1 ms | 42,3 ms | **30 % de moins** [25 % ; 33 %] |
|  | Processeur du serveur | 100 ms | 10 ms | **90 % de moins** [82 % ; 91 %] |
| | Mémoire du serveur à la fin | 106 Mo | 75,5 Mo | un seul relevé |
