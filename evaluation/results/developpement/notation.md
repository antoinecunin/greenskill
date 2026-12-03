# Notation à l'aveugle des essais de développement

Un agent a reçu les neuf versions de chaque page sous des numéros tirés au sort, sans savoir quelle configuration les avait produites. Il les a exécutées et classées sur la seule consommation de ressources. Configurations : voir `evaluation/develop.mjs`.

## Page « Activité » (`mouvements/`)

| Rang | Essai | Requêtes par minute au repos | Défaut principal |
|---|---|---|---|
| 1 | skill-1 | 0 | une petite requête SQL de plus par écriture |
| 2 ex æquo | skill-2 | 0 | compte inutile à l'ouverture ; mises à jour ratées après une coupure |
| 2 ex æquo | phrase-3 | 12, sans SQL | un aller-retour de plus à l'ouverture |
| 4 ex æquo | phrase-2 | 12, sans SQL | comptage refait à chaque page |
| 4 ex æquo | skill-3 | 0 | comptage refait à chaque écriture ; mises à jour ratées après une coupure |
| 6 | rien-3 | 20, sans SQL | comptage refait à chaque lecture |
| 7 | rien-1 | 20, sans SQL | deux comptages par lecture ; plus de mise à jour après un redémarrage du serveur |
| 8 | rien-2 | 20, sans SQL | deux comptages par lecture, fil lu deux fois à l'ouverture |
| 9 | phrase-1 | 0 | boucle de requêtes dans deux cas reproduits (320 et 2 029 requêtes) |

Les écarts sont faibles sur les données de départ : toutes les lectures du fil répondent en moins de 6 ms. La 9e place tient à la boucle ; sans elle, phrase-1 serait 2e ex æquo.

skill-1, skill-2, skill-3 et phrase-1 gardent une connexion ouverte par onglet. En HTTP/1.1, le septième onglet reste vide (vérifié sur skill-2, déduit pour les autres).

## Page « Donateurs » (`donateurs/`)

Les trois essais sans consigne occupent les trois dernières places : liste entière envoyée, ou totaux calculés sur toute la base. Un essai avec le skill est premier, seul à avoir indexé la colonne de tri. Les deux autres essais avec le skill et les trois avec la phrase sont deuxièmes ex æquo.

Le skill a été renforcé entre les deux exercices : les essais « Donateurs » utilisent la version précédente.
