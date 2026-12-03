La page « Activité » est en place. Les 35 tests passent avec `pnpm test`, dont 9 nouveaux. Le typecheck et le build passent aussi. J'ai lancé le serveur compilé et interrogé l'API en direct. En revanche, je n'ai pas ouvert la page dans un navigateur. Rien n'est commité.

**Ce qui a été ajouté**
- **Onglet « Activité »** (`src/ActivityPage.tsx`, placé entre « Événements » et « Bilan ») : un tableau des mouvements avec la date, la référence, le nom de l'objet, le rayon et l'étape. Le plus récent est en haut ; à date égale, le dernier enregistré passe devant. Le fil est découpé en pages de 50, comme la liste des objets.
- **Filtres par rayon et par étape** : la liste des étapes affiche le nombre de mouvements de chacune pour le rayon choisi. Ce nombre ne dépend pas de l'étape sélectionnée.
- **Mise à jour automatique** : la page demande au serveur toutes les 3 secondes si les données ont changé, sur une adresse légère (`/api/activity/version`). Elle ne recharge le fil et les compteurs que s'il y a eu un changement. Elle ne demande rien quand l'onglet est caché, comme la page Bilan.
- **Bouton « Exporter en CSV »** : il télécharge tous les mouvements qui correspondent aux filtres, toutes pages confondues, dans le même ordre que le fil. Les colonnes sont `date;reference;nom;rayon;etape` et les cellules sont protégées avec `csvCell`, comme pour l'export de l'inventaire.
- **Côté serveur** : nouveau fichier `server/activity.ts`, l'export dans `server/exports.ts`, le type `Activity` dans `server/model.ts` et un index sur la date des mouvements dans `server/db.ts`.

**Tests** (`tests/activity.test.ts`) : ils vérifient l'ordre du fil, les filtres, les compteurs par étape et les pages ou filtres invalides. Ils vérifient aussi qu'un objet qui avance apparaît dans le fil, avec un compteur et un numéro de version qui augmentent. Pour l'export, ils vérifient le contenu, l'ordre et la protection d'un nom contenant `"` et `;`. Le code de la page elle-même (React) n'est pas testé, car le projet n'a pas d'outil pour tester l'interface.

**À savoir**
- **Mouvements datés dans le futur** : les données de départ en contiennent jusqu'au 21 décembre 2026. Un objet qu'on fait avancer aujourd'hui n'apparaît donc pas en tête du fil : il se range à sa date, derrière ces mouvements.
- **Pages qui glissent** : si un mouvement arrive pendant qu'on consulte une page plus ancienne, les lignes se décalent d'un cran.
- **Formules dans le CSV** : comme pour l'export de l'inventaire, un nom d'objet qui commence par `=`, `+`, `-` ou `@` n'est pas neutralisé. Un tableur pourrait le prendre pour une formule. Je peux corriger `csvCell` pour les deux exports si vous le souhaitez.
