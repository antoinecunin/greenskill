J'ai ajouté l'onglet **Donateurs**. Les 30 tests passent (dont 4 nouveaux) et `tsc` ne signale aucune erreur. Je n'ai rien commité.

**Ce que fait la page**
- **Liste** : nom, ville, nombre de dons, poids total donné et date du dernier don, triée par nom, 50 par page comme la page Objets. Un donateur sans aucun don apparaît avec 0 don et « — » comme dernier don.
- **Recherche par nom** : elle part après une pause de 300 ms dans la saisie, comme sur la page Objets. Les caractères `%` et `_` sont cherchés tels quels.
- **Clic sur un nom** : un encadré montre l'historique de ses dons, du plus récent au plus ancien, avec les objets de chaque don.
- **Import** : une zone de texte où coller des lignes `nom;ville`. J'accepte aussi les tabulations, car c'est ce que donne un copier-coller direct depuis un tableur. Après l'import, la page affiche par exemple « 2 donateurs ajoutés, 1 déjà connu, 1 ligne incomplète ». Les ajouts sont inscrits au journal et l'import est limité à 1000 lignes, comme la reprise d'inventaire.

**Deux choix à vérifier**
- **« Déjà connu »** veut dire même nom et même ville, sans tenir compte des majuscules. Le nom seul ne suffit pas : les données de départ contiennent des homonymes dans des villes différentes (deux « Awa Benali », à Rennes et à Bruz). Un doublon à l'intérieur du collage est aussi ignoré.
- **La recherche tient compte des accents** : « élise » ne trouve pas « Élise », car la base ne compare sans casse que les lettres non accentuées. Je peux corriger ça si c'est gênant.

**Fichiers**
- `server/donors.ts` (nouveau) : les trois routes, `/api/donors`, `/api/donors/:id` et `/api/donors/import`. Les objets de tous les dons d'un donateur sont lus en une seule requête.
- `src/DonorsPage.tsx` (nouveau) : la page.
- Modifiés : `server/app.ts`, `server/model.ts`, `src/App.tsx`, `src/app.css` (zone de texte), et `src/api.ts`, où `postText` envoie le texte collé tel quel.
- `tests/api.test.ts` : un nouveau bloc « donateurs » couvre la liste et la pagination, la recherche, l'historique (404 compris) et l'import (doublons, lignes incomplètes, tabulations, journal, limite de 1000 lignes).

**Relecture green-code** (non mesurée, comme le veut CLAUDE.md)
- Le script de détection ne signale rien dans le nouveau code ; ses 8 constats portent sur du code existant que je n'ai pas touché.
- **Corrigé :** la liste calculait les totaux de tous les dons de tous les donateurs avant d'en garder 50. Elle choisit maintenant d'abord la page, puis calcule les totaux de ses seuls donateurs, ce qui compte puisque le nombre de dons grandit avec l'activité. Les tests passent toujours.
- **Laissé tel quel :**
  - Si on tape une recherche depuis la page 2 ou plus, une requête en trop part une fois. Le coût est négligeable et l'éviter compliquerait le code.
  - La recherche ne peut pas utiliser d'index (à cause du `%` en début de motif), mais elle ne parcourt que 600 donateurs.
  - L'import charge tous les donateurs existants une fois par import, comme la reprise d'inventaire ; c'est une action rare.
