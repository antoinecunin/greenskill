# Bilan

J'ai corrigé 14 fichiers, sans commit. Les 26 tests (`pnpm test`), le typecheck et le build passent. J'ai comparé 21 réponses de l'API entre `HEAD` et la nouvelle version : elles sont identiques octet par octet. Le nouveau comptage des bénévoles donne les mêmes nombres que l'ancien calcul équipe par équipe sur les 260 événements, sans aucun écart.

## Gains mesurés

Mesure avant/après dans `.green/mesure.md` : 10 tours, médianes, intervalle de confiance à 95 %.

| Scénario | Énergie | Processeur serveur | Attente |
|---|---|---|---|
| Objets dormants | 17 638 → 34,7 mJ (**100 % de moins**) | 855 → 1,9 ms | 3 406 → 7,2 ms |
| Liste des objets filtrée | 1 321 → 19,1 mJ (**99 % de moins**) | 87 → 1,1 ms | 315 → 3,6 ms |
| Agenda iCalendar | 339 → 19,1 mJ (**95 % de moins**) | 21,7 → 1,3 ms | 74,1 → 3,3 ms |
| Export inventaire CSV | 1 659 → 294 mJ (**82 % de moins**) | 115 → 25 ms | 391 → 61,2 ms |
| Dons du mois | 18,4 → 9,2 mJ (**47 % de moins**) | 1,1 → 0,557 ms | 3,1 → 1,5 ms |
| Classement bénévoles | 24,7 → 12,4 mJ (**46 % de moins**) | 1,5 → 0,754 ms | 5,1 → 2,7 ms |

| Page | Requêtes | Données reçues | Navigateur | Processeur serveur |
|---|---|---|---|---|
| Événements | 86 → 8 (**91 % de moins**) | 113 → 78,6 ko (**30 % de moins**) | **38 % de moins** | **90 % de moins** |
| Bilan | 16 → 16 (identique) | 78,7 → 81,4 ko (**3 % de plus**) | non significatif | 1 040 → 40 ms (**96 % de moins**) |

- **Volume des réponses :** non significatif pour les requêtes, sauf l'export CSV (6 % de moins). Le contenu ne change pas, l'écart vient de la compression.
- **Page Bilan :** elle reçoit 3 % de données en plus pour un nombre de requêtes identique et des réponses identiques. Je n'ai pas trouvé la cause.
- **Mémoire du serveur :** 217 Mo avant, 205 Mo après, sur un seul relevé.

## Corrections gardées

| Endroit | Problème | Correction |
|---|---|---|
| `server/model.ts` (`readDimensions`, `readTags`) | Une exception levée puis rattrapée pour chaque fiche sans dimensions et pour chaque ancienne fiche | Un simple test à la place, sans exception |
| `server/reference.ts` `categoryLabel` | Une copie complète de tous les rayons pour chaque objet affiché | Table de correspondance construite une seule fois |
| `server/items.ts` liste | Les 5 600 objets étaient chargés et convertis pour en renvoyer 50 | Filtre, `LIMIT/OFFSET` et `COUNT` faits par la base |
| `server/items.ts` recherche | Cache sans limite, qui gardait toutes les anciennes versions des données | Vidé quand les données changent, limité à 500 recherches |
| `server/stats.ts` dormants | Pour chaque objet en rayon, parcours de tous les mouvements | Une seule requête `MAX(moved_on)` + index `movements(item_id)` |
| `server/stats.ts` donateurs | L'objet des totaux était recopié en entier à chaque don | Total mis à jour sur place, dans le même ordre d'addition |
| `server/stats.ts` bénévoles, `events.ts` `hoursOf` | Une requête préparée à nouveau pour chaque bénévole | Une seule requête `GROUP BY`, et requête préparée une fois |
| `server/events.ts` agenda | Tout l'agenda était replié à nouveau après chaque événement ajouté | Chaque bloc est replié une seule fois |
| `server/donations.ts` | Une requête par don pour lire ses objets, et le modèle d'attestation relu sur disque pour chaque donateur | Une seule requête par mois, modèle lu au démarrage |
| `server/exports.ts` | `JSON.stringify` de tout l'inventaire même quand les traces de mise au point sont coupées | Le message n'est construit que si `DEBUG=1` |
| `server/journal.ts` | Le fichier était relu à chaque écriture, et réécrit une fois par ligne lors d'une reprise | Journal gardé en mémoire, une seule écriture par reprise |
| `src/EventsPage.tsx` | Une requête d'équipe par événement (~80) juste pour compter les bénévoles | Nouvelle route `GET /events/staffing` : un seul appel. Les routes existantes ne changent pas |
| `src/StatsPage.tsx` | Relecture toutes les 3 s même quand l'onglet est caché | En pause quand l'onglet est caché, relecture dès qu'il redevient visible |
| `src/App.tsx` | L'horloge redessinait toute la rubrique ouverte chaque seconde | L'horloge est un composant à part |
| `src/hooks.ts` `useShortcut` | Un écouteur clavier ajouté à chaque rendu et jamais retiré | Un seul écouteur, retiré au démontage |
| `src/format.ts` `formatDate` | Un formateur de date créé à chaque date affichée | Créé une seule fois |

Les quatre dernières lignes (journal, onglet caché, horloge, écouteur clavier) ne sont **pas mesurées** : les scénarios ne couvrent pas la reprise de tableur, l'onglet caché ni la durée de vie de la page. Je les ai gardées parce qu'elles évitent une fuite ou un coût qui grandit avec le temps, sans rendre le code plus compliqué.

## Écarts de comportement à connaître

- **Reprise de tableur :** les lignes du journal créées par une même reprise ont maintenant toutes la même heure, à la milliseconde près.
- **Étiquettes :** un texte qui ne commence pas par `[` est toujours lu comme une ancienne liste à virgules. Une ancienne fiche dont les étiquettes seraient du JSON valide mais pas une liste (`null`, `42`) serait lue autrement. Ce cas n'existe pas dans les données.

## Constats écartés

- **Concaténation `+=` dans l'export CSV :** la remplacer par `join` coûte plus d'énergie en JavaScript.
- **`db.exec` en boucle dans `db.ts` :** il crée 7 index une seule fois au démarrage.
- **`await` en boucle dans `api.ts` :** les nouveaux essais en cas de coupure sont faits l'un après l'autre exprès.
- **`await` en boucle dans `ItemsPage.tsx` :** les étapes doivent s'enchaîner dans l'ordre, chacune dépend de la précédente.
- **`counts.find` dans `/items/categories` :** 8 rayons seulement, le gain serait négligeable.

L'outil de détection a tourné sans signaler d'outil manquant.
