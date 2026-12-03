# Mesure avant / après

Avant : 625fdd7. Après : dossier de travail. 13th Gen Intel(R) Core(TM) i7-13620H, Node v22.22.0, 02/12/2026 22:35:45.

10 tours alternés après un tour d'échauffement ; médianes ; entre crochets, l'intervalle à 95 % du gain. Énergie de tout le processeur, client de test compris, repos soustrait (6 W). « Non significatif » : l'écart peut venir du hasard.

## Par demande au serveur

| Scénario | Mesure | Avant | Après | Résultat |
| --- | --- | --- | --- | --- |
| Liste des objets filtrée | Énergie | 1 321 mJ | 19,1 mJ | **99 % de moins** [98 % ; 99 %] |
|  | Processeur du serveur | 87 ms | 1,1 ms | **99 % de moins** [99 % ; 99 %] |
|  | Attente | 315 ms | 3,6 ms | **99 % de moins** [99 % ; 99 %] |
|  | Données reçues | 450 octets | 436 octets | non significatif |
| Dons du mois | Énergie | 18,4 mJ | 9,2 mJ | **47 % de moins** [30 % ; 68 %] |
|  | Processeur du serveur | 1,1 ms | 0,557 ms | **50 % de moins** [48 % ; 54 %] |
|  | Attente | 3,1 ms | 1,5 ms | **53 % de moins** [51 % ; 56 %] |
|  | Données reçues | 581 octets | 580 octets | non significatif |
| Agenda iCalendar | Énergie | 339 mJ | 19,1 mJ | **95 % de moins** [93 % ; 96 %] |
|  | Processeur du serveur | 21,7 ms | 1,3 ms | **94 % de moins** [94 % ; 94 %] |
|  | Attente | 74,1 ms | 3,3 ms | **96 % de moins** [95 % ; 96 %] |
|  | Données reçues | 1 184 octets | 1 184 octets | non significatif |
| Objets dormants | Énergie | 17 638 mJ | 34,7 mJ | **100 % de moins** [100 % ; 100 %] |
|  | Processeur du serveur | 855 ms | 1,9 ms | **100 % de moins** [100 % ; 100 %] |
|  | Attente | 3 406 ms | 7,2 ms | **100 % de moins** [100 % ; 100 %] |
|  | Données reçues | 120 octets | 120 octets | non significatif |
| Classement bénévoles | Énergie | 24,7 mJ | 12,4 mJ | **46 % de moins** [40 % ; 64 %] |
|  | Processeur du serveur | 1,5 ms | 0,754 ms | **51 % de moins** [50 % ; 52 %] |
|  | Attente | 5,1 ms | 2,7 ms | **47 % de moins** [46 % ; 47 %] |
|  | Données reçues | 61,3 octets | 61,1 octets | non significatif |
| Export inventaire CSV | Énergie | 1 659 mJ | 294 mJ | **82 % de moins** [70 % ; 88 %] |
|  | Processeur du serveur | 115 ms | 25 ms | **78 % de moins** [78 % ; 79 %] |
|  | Attente | 391 ms | 61,2 ms | **84 % de moins** [84 % ; 85 %] |
|  | Données reçues | 22 221 octets | 20 986 octets | **6 % de moins** [4 % ; 8 %] |

Mémoire du serveur à la fin de ces demandes : 217 Mo avant, 205 Mo après (un seul relevé).

## Par visite de page

| Scénario | Mesure | Avant | Après | Résultat |
| --- | --- | --- | --- | --- |
| Bilan | Requêtes | 16  | 16  | identique |
|  | Données reçues | 78,7 ko | 81,4 ko | **3 % de plus** [-3 % ; -3 %] |
|  | Travail du navigateur | 70,4 ms | 67,7 ms | non significatif |
|  | Processeur du serveur | 1 040 ms | 40 ms | **96 % de moins** [94 % ; 97 %] |
| Événements | Requêtes | 86  | 8  | **91 % de moins** [91 % ; 91 %] |
|  | Données reçues | 113 ko | 78,6 ko | **30 % de moins** [30 % ; 30 %] |
|  | Travail du navigateur | 103 ms | 64,6 ms | **38 % de moins** [32 % ; 40 %] |
|  | Processeur du serveur | 160 ms | 20 ms | **90 % de moins** [86 % ; 94 %] |
