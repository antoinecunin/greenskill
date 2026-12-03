J'ai ajouté l'onglet « Activité », entre « Événements » et « Bilan ». Les 33 tests passent avec `pnpm test`, `pnpm typecheck` aussi, et je n'ai rien commité. Je n'ai pas lancé l'application dans un navigateur : l'affichage et la mise à jour en direct côté client n'ont été vérifiés que par les tests.

**Ce que fait la page**
- **Fil** : chaque mouvement apparaît avec sa date, la référence, le nom et le rayon de l'objet, ainsi que l'étape. Le fil est trié du plus récent au plus ancien et se charge par 50, avec un bouton « Voir plus ».
- **Filtres** : un filtre par rayon et un par étape. La liste des étapes indique le nombre de mouvements de chaque étape pour le rayon choisi. Changer d'étape ne recharge pas ces nombres, seul le changement de rayon le fait.
- **Mise à jour en direct** : quand un objet avance ailleurs, le serveur envoie le mouvement à tous les navigateurs ouverts sur la page, sans interrogation régulière. Le mouvement s'insère à sa place dans le fil et les nombres se mettent à jour. Les arrivées créées par un nouveau don ou par la reprise d'un tableur sont aussi envoyées. Si la connexion est coupée puis revient, la page se recharge pour ne rien manquer.
- **Export CSV** : il contient tous les mouvements qui correspondent aux filtres, pas seulement les 50 affichés. Comme les autres téléchargements de l'application, c'est un lien et non un vrai `<button>`. Je peux lui donner l'apparence d'un bouton si tu préfères.

**Fichiers**
- `server/activity.ts` (nouveau) : le fil, les nombres par étape, l'export CSV et l'envoi en direct.
- `server/db.ts` : un index sur la date des mouvements, pour que le fil n'ait pas à trier la table entière.
- `server/items.ts`, `donations.ts` et `exports.ts` : prévenir la page après chaque nouveau mouvement.
- `src/ActivityPage.tsx` et `src/feed.ts` (nouveaux) : la page, et l'insertion des mouvements reçus en direct dans le fil, testée à part.
- `src/hooks.ts` : `useServerEvents` pour recevoir les envois du serveur.
- `tests/activity.test.ts` (nouveau) et `tests/utils.test.ts` : tri du fil, filtres, pages suivantes sans doublon, nombres par étape, contenu du CSV, et envoi en direct après le passage en rayon de l'objet R-004000.

**Relecture green-code (sans mesure)**
Un seul constat de l'outil portait sur le nouveau code (`useServerEvents`), et c'était une fausse alerte : fermer la connexion suffit. Les 8 autres concernent du code existant, que je n'ai pas modifié. En relisant moi-même, j'ai corrigé quatre points :
- **Nombres par étape** : leur calcul parcourait toute la table des mouvements à chaque changement de rayon. Ils sont maintenant gardés en mémoire jusqu'à la prochaine écriture, avec au plus une entrée par rayon.
- **Liste des rayons** : la page la demandait à l'API, qui comptait au passage tous les objets. Elle utilise maintenant la liste de référence, sans requête.
- **Champ inutile** : un identifiant d'objet était envoyé au client sans être utilisé. Je l'ai retiré.
- **Construction du CSV** : j'ai repris la concaténation `+=` déjà utilisée dans `exports.ts`, que le skill a mesurée moins coûteuse qu'un tableau joint à la fin.

J'ai laissé deux requêtes au changement de rayon, l'une pour le fil et l'autre pour les nombres, pour que changer d'étape ne recalcule pas les nombres. Gain non mesuré.

À savoir : les données de démonstration contiennent des mouvements datés jusqu'au 21 décembre 2026. Ils apparaissent donc en tête du fil, avant ceux d'aujourd'hui.
