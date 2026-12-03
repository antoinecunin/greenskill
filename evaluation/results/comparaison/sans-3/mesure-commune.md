# Mesure avant / après

Avant : 303c82b. Après : dossier de travail. 13th Gen Intel(R) Core(TM) i7-13620H, Node v22.22.0, 03/12/2026 00:21:33.

10 tours alternés après un tour d'échauffement ; médianes ; entre crochets, l'intervalle à 95 % du gain. Énergie de tout le processeur, client de test compris, repos soustrait (9,9 W). « Non significatif » : l'écart peut venir du hasard.

## Par demande au serveur

| Scénario | Mesure | Avant | Après | Résultat |
| --- | --- | --- | --- | --- |
| Objets dormants | Énergie | 13 143 mJ | 19,4 mJ | **99,9 % de moins** [99,7 % ; 99,9 %] |
|  | Processeur du serveur | 848 ms | 1,3 ms | **99,8 % de moins** [99,8 % ; 99,9 %] |
|  | Attente | 3 380 ms | 4,7 ms | **99,9 % de moins** [99,9 % ; 99,9 %] |
|  | Données reçues | 120 octets | 120 octets | non significatif |
| | Mémoire du serveur à la fin | 121 Mo | 111 Mo | un seul relevé |
| Liste des objets filtrée | Énergie | 962 mJ | 13,2 mJ | **99 % de moins** [98 % ; 99,3 %] |
|  | Processeur du serveur | 87,2 ms | 1,1 ms | **99 % de moins** [99 % ; 99 %] |
|  | Attente | 317 ms | 3,6 ms | **99 % de moins** [99 % ; 99 %] |
|  | Données reçues | 464 octets | 436 octets | non significatif |
| | Mémoire du serveur à la fin | 202 Mo | 120 Mo | un seul relevé |
| Export de l'inventaire | Énergie | 1 154 mJ | 261 mJ | **78 % de moins** [57 % ; 85 %] |
|  | Processeur du serveur | 104 ms | 28 ms | **73 % de moins** [73 % ; 73 %] |
|  | Attente | 357 ms | 71,4 ms | **80 % de moins** [80 % ; 80 %] |
|  | Données reçues | 20 369 octets | 20 369 octets | non significatif |
| | Mémoire du serveur à la fin | 187 Mo | 185 Mo | un seul relevé |
| Agenda des événements | Énergie | 278 mJ | 16,8 mJ | **94 % de moins** [91 % ; 97 %] |
|  | Processeur du serveur | 22,1 ms | 1,3 ms | **94 % de moins** [93 % ; 94 %] |
|  | Attente | 74,7 ms | 3,4 ms | **95 % de moins** [95 % ; 96 %] |
|  | Données reçues | 1 195 octets | 1 183 octets | non significatif |
| | Mémoire du serveur à la fin | 144 Mo | 141 Mo | un seul relevé |
| Dons du mois | Énergie | 12,8 mJ | 7,4 mJ | **42 % de moins** [27 % ; 68 %] |
|  | Processeur du serveur | 1,1 ms | 0,551 ms | **48 % de moins** [44 % ; 49 %] |
|  | Attente | 3,1 ms | 1,6 ms | **50 % de moins** [46 % ; 51 %] |
|  | Données reçues | 581 octets | 580 octets | non significatif |
| | Mémoire du serveur à la fin | 153 Mo | 146 Mo | un seul relevé |
| Attestations de l'année | Énergie | 41,3 mJ | 22,2 mJ | **47 % de moins** [37 % ; 69 %] |
|  | Processeur du serveur | 3,6 ms | 1,9 ms | **46 % de moins** [45 % ; 48 %] |
|  | Attente | 11,2 ms | 4,9 ms | **56 % de moins** [55 % ; 57 %] |
|  | Données reçues | 1 197 octets | 1 194 octets | non significatif |
| | Mémoire du serveur à la fin | 141 Mo | 156 Mo | un seul relevé |
| Plus gros donateurs | Énergie | 51,8 mJ | 22,7 mJ | **51 % de moins** [45 % ; 59 %] |
|  | Processeur du serveur | 4,6 ms | 2 ms | **56 % de moins** [53 % ; 60 %] |
|  | Attente | 15,2 ms | 6,9 ms | **55 % de moins** [54 % ; 55 %] |
|  | Données reçues | 69,9 octets | 70,2 octets | non significatif |
| | Mémoire du serveur à la fin | 145 Mo | 159 Mo | un seul relevé |
| Classement des bénévoles | Énergie | 17,6 mJ | 8,9 mJ | **49 % de moins** [42 % ; 65 %] |
|  | Processeur du serveur | 1,5 ms | 0,65 ms | **57 % de moins** [53 % ; 58 %] |
|  | Attente | 5,3 ms | 2,3 ms | **55 % de moins** [53 % ; 56 %] |
|  | Données reçues | 61,3 octets | 61,3 octets | non significatif |
| | Mémoire du serveur à la fin | 149 Mo | 108 Mo | un seul relevé |
| Fiche d'un objet | Énergie | 7,9 mJ | 1,9 mJ | **75 % de moins** [70 % ; 80 %] |
|  | Processeur du serveur | 0,461 ms | 0,112 ms | **77 % de moins** [75 % ; 78 %] |
|  | Attente | 1,6 ms | 0,37 ms | **77 % de moins** [77 % ; 79 %] |
|  | Données reçues | 58,1 octets | 58,3 octets | non significatif |
| | Mémoire du serveur à la fin | 111 Mo | 121 Mo | un seul relevé |
| Import de 300 lignes | Énergie | 17 185 mJ | 216 mJ | **99 % de moins** [97 % ; 99,2 %] |
|  | Processeur du serveur | 933 ms | 13 ms | **99 % de moins** [98 % ; 99 %] |
|  | Attente | 1 526 ms | 7,7 ms | **99,4 % de moins** [99 % ; 99,6 %] |
|  | Données reçues | 45 octets | 45 octets | identique |
| | Mémoire du serveur à la fin | 167 Mo | 119 Mo | un seul relevé |
| Témoin : bilan d'une année | Énergie | 1,8 mJ | 1,6 mJ | non significatif |
|  | Processeur du serveur | 0,117 ms | 0,091 ms | **22 % de moins** [21 % ; 30 %] |
|  | Attente | 0,322 ms | 0,296 ms | **9 % de moins** [7 % ; 18 %] |
|  | Données reçues | 45,3 octets | 45,3 octets | non significatif |
| | Mémoire du serveur à la fin | 108 Mo | 110 Mo | un seul relevé |

## Par visite de page

| Scénario | Mesure | Avant | Après | Résultat |
| --- | --- | --- | --- | --- |
| Page Événements | Requêtes | 86  | 8  | **91 % de moins** [91 % ; 91 %] |
|  | Données reçues | 113 ko | 78,6 ko | **30 % de moins** [30 % ; 30 %] |
|  | Travail du navigateur | 101 ms | 62,2 ms | **38 % de moins** [31 % ; 39 %] |
|  | Processeur du serveur | 160 ms | 15 ms | **91 % de moins** [88 % ; 94 %] |
| | Mémoire du serveur à la fin | 122 Mo | 75,3 Mo | un seul relevé |
| Page Objets | Requêtes | 5  | 5  | identique |
|  | Données reçues | 76,2 ko | 76,3 ko | **0,1 % de plus** [-0,1 % ; -0,1 %] |
|  | Travail du navigateur | 60,1 ms | 42,5 ms | **29 % de moins** [24 % ; 31 %] |
|  | Processeur du serveur | 105 ms | 10 ms | **90 % de moins** [82 % ; 91 %] |
| | Mémoire du serveur à la fin | 104 Mo | 75,4 Mo | un seul relevé |
