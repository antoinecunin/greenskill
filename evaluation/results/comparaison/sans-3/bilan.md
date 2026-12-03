J'ai réduit la consommation de ressources du serveur et du client. Le comportement reste le même : j'ai envoyé les mêmes 444 requêtes (lectures avant et après des écritures, plus les cas limites) à la version d'origine et à la nouvelle, et les réponses sont identiques à l'octet près. Les 27 tests passent avec `pnpm test` (26 d'origine et 1 nouveau), et `typecheck` et `build` passent aussi. Rien n'est commité.

## Gains mesurés

Temps médian par requête, avant et après, avec les mêmes données :

| Mesure | Avant | Après | Gain |
|---|---|---|---|
| `GET /stats/dormant` | 916 ms | 1,0 ms | ×900 |
| `GET /items` (page 1) | 73 ms | 0,37 ms | ×200 |
| `GET /items?category=…&status=…` | 74 ms | 0,78 ms | ×95 |
| `GET /events/calendar.ics` | 19,5 ms | 1,0 ms | ×19 |
| `GET /items/:id` | 0,31 ms | 0,04 ms | ×8 |
| `GET /exports/inventory.csv` | 81 ms | 16 ms | ×5 |
| Bilan, rechargé toutes les 3 s | 5,4 ms | 2,6 ms | ×2 |
| Effectifs des événements de 2026 | 80 requêtes | 1 requête (0,24 ms) | 80 fois moins de requêtes |
| Import CSV de 1000 lignes | 194 à 725 ms (croît avec la taille du journal) | 5,5 ms | ×35 à ×130 |
| Mémoire après 500 dons et 5000 recherches | 58,8 Mo | 0,7 Mo | fuite supprimée |
| `formatDate` appelé 5000 fois (client) | 164 ms | 3,5 ms | ×47 |

Le démarrage ne change pas (environ 65 ms), malgré le nouvel index. La suite de tests passe de 1,8 s à environ 0,25 s.

## Ce qui a changé

**Serveur**
- **`/items`** : avant, les 5600 fiches étaient lues et converties à chaque appel, puis filtrées en mémoire. Maintenant, le filtre et la pagination sont faits par la base, qui ne renvoie que la page demandée.
- **Objets dormants** : la boucle comparait chaque objet à tous les mouvements (O(n×m)). Elle est remplacée par une seule requête SQL. J'ai aussi ajouté l'index manquant `movements(item_id)`, qui accélère aussi l'historique d'un objet.
- **Calendrier `.ics`** : tout l'agenda était replié de nouveau à chaque événement ajouté, ce qui rendait le coût quadratique. Maintenant, chaque bloc est replié une seule fois.
- **Dons du mois et bénévoles** : il y avait une requête par don ou par bénévole, avec une requête recréée à chaque fois. C'est remplacé par une ou deux requêtes au total.
- **Classement des donateurs** : la réduction recopiait tout l'objet accumulé à chaque ligne. J'utilise maintenant une `Map`, et l'ordre d'addition est conservé, donc les arrondis sont identiques.
- **Journal** : chaque événement relisait et réécrivait tout le fichier. Les entrées sont désormais gardées en mémoire, et un import CSV n'écrit le fichier qu'une fois.
- **Cache de recherche** : il gardait les résultats de toutes les versions des données, sans limite. Il est maintenant vidé quand les données changent et plafonné à 500 entrées.
- **Divers** :
  - le gros `JSON.stringify` du debug n'est plus calculé quand `DEBUG` est désactivé ;
  - les étiquettes et dimensions des fiches sont lues sans lancer d'exception ;
  - `categoryLabel` ne copie plus toute la liste des rayons ;
  - le modèle d'attestation est lu une seule fois.

**Client** (ces gains sont déduits du code, pas mesurés dans un navigateur)
- **Horloge** : elle forçait toute la page ouverte à se redessiner chaque seconde. Elle est maintenant dans son propre composant.
- **Fuite dans `useShortcut`** : un écouteur `keydown` s'ajoutait à chaque rendu sans jamais être retiré, donc environ 3600 de plus par heure à cause de l'horloge. Une touche « / » exécutait alors l'action autant de fois. Il n'y a plus qu'un seul écouteur, retiré au démontage.
- **Page Événements** : une seule requête au lieu d'une par événement.
- **Formatage des dates** : le formateur est créé une seule fois au lieu d'à chaque appel.

## Points à valider
- **Nouvelle route** : `GET /events/team-sizes?from=&to=` renvoie le nombre de bénévoles par événement. J'ai ajouté un test qui vérifie qu'elle donne les mêmes chiffres que `/events/:id/team`.
- **Page Bilan** : elle ne se recharge plus quand l'onglet du navigateur est caché, et se met à jour dès qu'on y revient. Quand l'onglet est visible, rien ne change.
- **`recu.txt`** : comme `mentions.txt` avant lui, il est lu au démarrage. Une modification du fichier demande donc un redémarrage.
- **Journal d'un import CSV** : toutes les lignes ont maintenant le même horodatage.

Pour refaire les mesures, les scripts sont dans `/tmp/recyclage-bench/`, en dehors du dépôt :
- `bench.mts` : les temps et la mémoire ;
- `compare.mts` : la comparaison des réponses ;
- `fmt.mts` : le test de `formatDate`.

Chacun se lance avec `node --import tsx <script> <racine du projet>` depuis la racine du projet.
