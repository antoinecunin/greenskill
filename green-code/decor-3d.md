# Décor animé : ce qu'il faut chercher à la main

Le code d'une boucle d'images tourne 30 à 144 fois par seconde tant que la page est ouverte. Trouver d'abord cette boucle (`setAnimationLoop`, `requestAnimationFrame`, `useFrame`), puis suivre **tout** ce qu'elle appelle, y compris dans les autres fichiers : les outils ne suivent pas les appels.

Dans cet ordre (du plus au moins susceptible de compter ; la mesure tranche) :

1. **Images inutiles.** Pour chacune de ces situations, la boucle doit s'arrêter ou sortir avant de dessiner :
   - rien n'a bougé depuis l'image précédente, ou mouvement réduit demandé (`prefers-reduced-motion`) ;
   - décor sorti de l'écran ou caché par autre chose (`IntersectionObserver`) ;
   - onglet caché : le navigateur arrête `requestAnimationFrame`, mais pas les minuteurs, les sons, les connexions ni un worker ;
   - écran à 120 ou 144 Hz : fixer une cadence (30 par seconde suffisent à un décor calme).

   Une sortie anticipée ne prouve pas que la cadence est limitée : vérifier sa condition.
2. **Passages.** Compter les `renderer.render` d'une image. La même scène dessinée plusieurs fois avec la même caméra (couleur, puis normales, puis profondeur) tient en un passage à plusieurs sorties. Deux caméras différentes, ou des images plein écran successives, sont normales.
3. **Ombres.** Par défaut, toute la scène est redessinée depuis chaque lumière à chaque image. Les refaire quand la lumière ou un objet bouge, ou une image sur plusieurs. Vérifier la taille de la carte d'ombre et la zone couverte.
4. **Pixels.** Plafond sur `devicePixelRatio` et sur le nombre total de pixels. Images de travail en 32 bits (`FloatType`) là où 16 suffisent. Tampon de profondeur inutile sur une image plein écran (`depthBuffer: false`).
5. **Détail.** Forme finement découpée au loin, ou grille régulière sur un terrain immense : serrer près de la caméra, élargir au loin. Compter les vrais triangles (`renderer.info.render`), pas seulement les nombres écrits dans le code.
6. **Ordres de dessin.** Beaucoup d'objets identiques : `InstancedMesh`. Beaucoup d'objets immobiles de même matière : `mergeGeometries`.
7. **Page autour du décor.** Taille d'un élément lue à chaque image après une écriture de style ; `setState` de React dans la boucle ; animation CSS sans fin sur un SVG, un flou ou un filtre, qui fait repeindre la page entre deux images du décor.
8. **Fuites.** Ouvrir et fermer la vue plusieurs fois : `renderer.info.memory` doit revenir au même nombre. Tout ce qui a un `dispose()` est à libérer : géométries, matières, textures, images de rendu, carte d'ombre d'une lumière, matières des images plein écran.

Vecteur ou matrice créés dans la boucle : conseil très répandu, gain non mesuré ici. Ne le corriger que s'il y en a des centaines par image, ou si la correction ne complique rien. Une géométrie, une matière ou une texture créée dans la boucle est au contraire grave.

Le rendu ne doit pas changer : comparer une capture avant et après, à la même heure du décor.
