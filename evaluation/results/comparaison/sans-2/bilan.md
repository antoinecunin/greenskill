L'application consomme nettement moins (jusqu'à 420 fois moins de temps sur certaines routes) et toutes les réponses de l'API restent identiques octet pour octet. Le type-check et `pnpm test` passent : 28 tests, dont 2 nouveaux, et la suite tombe de 1,79 s à 0,22 s. Rien n'est commité.

## Ce que j'ai gagné

J'ai lancé le même script de mesure sur le code d'origine (une copie temporaire, supprimée ensuite) puis sur le code modifié. Le temps indiqué est la médiane par requête. Le script calcule aussi une empreinte SHA-1 de chaque réponse, et elle est la même avant et après pour toutes les routes.

| Mesure | Avant | Après | Gain |
|---|---|---|---|
| `GET /stats/dormant` | 824 ms | 1,96 ms | ×420 |
| `GET /items` (liste paginée) | 76,7 ms | 0,30 ms | ×259 |
| `GET /items?category=…&status=…` | 76,4 ms | 0,75 ms | ×102 |
| `POST /exports/inventory.csv` (1000 lignes) | 186 ms | 5,9 ms | ×31 |
| `GET /events/calendar.ics` | 18,9 ms | 0,80 ms | ×24 |
| `GET /items/:id` | 0,29 ms | 0,03 ms | ×9 |
| `GET /exports/inventory.csv` | 86 ms | 13,7 ms | ×6 |
| `/stats/donors`, `/stats/volunteers`, `/donations…` | — | — | ×2 à ×2,4 |
| Mémoire retenue après 300 dons et 300 recherches | 1,69 Mo | 0,15 Mo | ×11 |
| Page Événements (requêtes / octets transférés) | 80 req. / 61 Ko | 2 req. / 12 Ko | ×40 / ×5 |

## Ce que j'ai changé

**Serveur**
- **`/stats/dormant`** : pour chaque objet en rayon, le code parcourait tous les mouvements (environ 900 × 14 000 comparaisons). C'est maintenant un seul `MAX` groupé en SQL, avec un nouvel index `movements(item_id)` qui accélère aussi la fiche d'un objet.
- **`/items`** : chaque appel convertissait les 5 621 objets pour n'en garder que 50. Le filtre et la pagination se font maintenant en SQL.
- **Conversion des objets** :
  - le nom du rayon était obtenu en copiant tout le catalogue des rayons, objet par objet ; c'est remplacé par une simple table de correspondance ;
  - la lecture des dimensions et des étiquettes provoquait une erreur interne pour chaque fiche sans dimensions ou au format ancien ; ce n'est plus le cas.
- **Journal** : chaque entrée relisait puis réécrivait tout le fichier, ce qui faisait 1000 relectures et réécritures pour une reprise de 1000 lignes. Les nouvelles entrées sont maintenant ajoutées à la fin du fichier, qui reste un tableau JSON complet, et les 20 dernières sont gardées en mémoire pour la consultation.
- **Export CSV** : l'inventaire entier était converti en texte pour une trace de débogage, même quand le débogage était désactivé. Ce n'est fait que si `DEBUG=1`.
- **Agenda `.ics`** : tout l'agenda était re-découpé en lignes à chaque événement ajouté. Chaque bloc n'est plus découpé qu'une fois.
- **Requêtes répétées supprimées** : les dons du mois faisaient une requête par don (préparée à chaque fois), le classement des bénévoles une requête par bénévole, et le classement des donateurs recopiait un objet à chaque don. Chaque cas passe maintenant par une seule requête ou un seul parcours.
- **Cache de recherche** : il grossissait sans limite, car chaque écriture créait de nouvelles entrées sans effacer les anciennes. Il est maintenant vidé à chaque écriture et limité à 200 entrées.
- **Modèle d'attestation** : il était relu sur le disque pour chaque donateur ; il n'est plus lu qu'une fois.

**Navigateur**
- **Horloge** : l'en-tête redessinait toute la page ouverte chaque seconde. L'horloge est maintenant isolée et se redessine seule.
- **Raccourci `/`** : un nouvel écouteur clavier s'ajoutait à chaque affichage sans jamais être retiré. Il n'y en a plus qu'un.
- **Page Événements** : elle faisait une requête par événement (79) juste pour compter les bénévoles. Une nouvelle route, `GET /events/team-sizes`, renvoie ces nombres en une fois.
- **Bilan** : le rafraîchissement toutes les 3 s s'arrête quand l'onglet est caché et reprend dès qu'on y revient.
- **Dates** : le formateur de dates n'est plus recréé à chaque date affichée.

## Différences de comportement à connaître
- **Bilan en arrière-plan** : un onglet caché n'interroge plus le serveur. C'est la seule différence visible.
- **Fichier du journal** : il n'est plus relu. Une modification faite à la main pendant que le serveur tourne ne serait donc plus prise en compte, mais le fichier produit est le même.
- **Étiquettes** : seul un texte commençant par `[` est lu comme du JSON. Un JSON qui ne serait pas une liste, ce qui n'existe pas dans les données, serait maintenant lu comme une liste à virgules.
- **Nouvelle route** : `/events/team-sizes` s'ajoute à l'API, et `/events/:id/team` est conservée.

Les deux nouveaux tests vérifient que la nouvelle route donne les mêmes effectifs que `/events/:id/team`, et que le fichier du journal reste un tableau JSON contenant toutes les entrées. Les scripts de mesure sont dans `/tmp/bench-recyclage/`, hors du dépôt.
