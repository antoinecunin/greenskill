L'application consomme beaucoup moins de ressources et renvoie exactement les mêmes réponses qu'avant. Les tests (`pnpm test`), le typecheck et le build passent. Leur durée est passée de 1,79 s à 0,25 s. Rien n'est commité.

## Comment je l'ai prouvé

J'ai écrit un banc de mesure, `bench/bench.ts`, et je l'ai lancé sur le code d'origine puis sur le code modifié. Il fait trois choses :
- **Mesure du temps** : temps médian de chaque route, import d'un tableur de 1000 lignes, 300 dons enregistrés à la suite.
- **Mesure de la mémoire** : croissance de la mémoire après des recherches variées entrecoupées d'écritures.
- **Comparaison des réponses** : il calcule une empreinte SHA-256 de toutes les réponses, avant et après des écritures, plus une empreinte du journal (sans les horodatages). **Les trois empreintes sont identiques avant et après.**

| Mesure | Avant | Après |
|---|---|---|
| `/stats/dormant` | 847 ms | 1,6 ms |
| `/items` (liste et filtres) | 75 ms | 0,3 à 0,8 ms |
| `/exports/inventory.csv` | 83 ms | 13,6 ms |
| `/events/calendar.ics` | 19,5 ms | 0,8 ms |
| `/stats/donors`, `/summary`, `/volunteers` | 3,5 / 0,4 / 1,1 ms | ~0,02 ms |
| `/donations?month=` et attestations | 0,67 / 2,6 ms | 0,31 / 1,3 ms |
| Import d'un CSV de 1000 lignes | 182 ms | 7 ms |
| 300 dons à la suite | 150 ms | 20 ms |
| Mémoire après les recherches | +4,8 Mo | +0,1 Mo |
| Exécution complète du banc | 72 s | 1,4 s |

J'ai aussi vérifié séparément que le nouveau `/events/team-sizes` donne la même taille d'équipe que `/events/:id/team` pour les 260 événements, et que le fichier journal reste un tableau JSON valide.

## Ce que j'ai changé

**Serveur**
- **Liste des objets** : le filtrage et la pagination se font en SQL (`COUNT` + `LIMIT/OFFSET`). Avant, les 5621 fiches étaient chargées et converties à chaque page.
- **Objets dormants** : avant, chaque objet en rayon parcourait tous les mouvements. Le calcul se fait maintenant en SQL, avec un nouvel index `movements(item_id)` qui accélère aussi l'historique d'un objet.
- **Dons du mois** : une seule requête pour les objets de tous les dons, au lieu d'une par don. Les requêtes préparées ne sont plus recréées à chaque appel.
- **Agenda `.ics`** : chaque événement est replié une seule fois, au lieu de replier tout l'agenda à chaque ajout.
- **Bilan** : les cumuls des donateurs utilisent une `Map`, au lieu de recopier un objet à chaque don. Les heures des bénévoles sont calculées en une seule requête. Résumé, donateurs et bénévoles sont gardés en cache jusqu'à la prochaine écriture.
- **Journal** : on n'ajoute plus que la fin du fichier, au lieu de le relire et le réécrire en entier à chaque entrée. Seules les 20 dernières entrées restent en mémoire. L'import CSV écrit le journal en une fois.
- **Conversion des fiches** :
  - Le nom d'un rayon se lit dans une table, au lieu de cloner la liste des rayons pour chaque objet.
  - On ne déclenche plus d'exception pour les fiches sans dimensions ou avec des étiquettes à l'ancien format.
  - Le gabarit d'attestation est lu une seule fois au démarrage.
  - Le message de debug de l'export n'est construit qu'avec `DEBUG=1`.
- **Cache de recherche** : il grossissait sans fin, car les anciennes versions des données n'étaient jamais supprimées. Il est maintenant vidé à chaque écriture et limité à 500 entrées.

**Front**
- **Fuite d'écouteurs clavier** : `useShortcut` ajoutait un écouteur à chaque rendu sans jamais le retirer. Comme l'horloge redessinait toute l'application chaque seconde, la page Objets gagnait environ un écouteur par seconde. L'horloge est maintenant un composant isolé et l'écouteur est bien retiré.
- **Page Événements** : une seule requête (`/events/team-sizes`) au lieu d'une par événement, soit 79 requêtes pour 2026.
- **Page Bilan** : elle ne relance plus son rafraîchissement toutes les 3 s quand l'onglet est caché. Elle relit les données dès qu'on y revient.
- **Dates** : le formateur de dates est créé une seule fois.

## À savoir

- **Étiquettes** : les étiquettes qui ne commencent pas par `[` sont maintenant lues directement comme une liste à virgules, sans essayer le JSON. Le seul cas qui changerait serait un texte qui est du JSON valide sans être un tableau, ce qui n'existe pas dans les données.
- **Journal** : le fichier reste ouvert pendant toute la vie du processus.
- **Nouvelle route** : `/events/team-sizes` est un ajout ; les routes existantes n'ont pas changé.
- **Le banc** : le dossier `bench/` n'est pas suivi par git. Lancez-le avec `node --expose-gc --import tsx bench/bench.ts`. Vous pouvez le garder ou le supprimer.
