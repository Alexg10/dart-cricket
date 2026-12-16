# Cricket Trash

Marqueur de score pour le **cricket aux fléchettes**, de 2 à 6 joueurs, avec des animations
façon borne d'arcade : triples en lettres chromées, flammes, étincelles, feux d'artifice,
bandeaux en biais, récompenses de tour (5 à 9 marks, White Horse, Hat trick…) et sons synthétisés.

- Modes **cut-throat** (les points vont aux adversaires qui n'ont pas fermé, le plus bas gagne) et **classique**
- **Trash talk** (3 niveaux : coupé, chambrage, sans filtre) : bulles de BD à chaque raté (de plus en plus méchantes quand ça s'enchaîne), triple, fermeture ou point volé ; le bouton 🔥 balance une tomate, un caca, un clown… ou ta propre insulte
- Annuler / rétablir illimités, partie sauvegardée dans le navigateur
- Installable sur l'écran d'accueil et utilisable hors ligne (PWA)
- Respecte le réglage « réduire les animations » du téléphone

## Stack

Vite + TypeScript, sans framework. L'appli tient sur une seule page très interactive :
un framework de rendu ou un générateur de site (Astro, Next) n'apporterait rien ici.

## Démarrer

```bash
npm install
npm run dev        # http://localhost:5173 (et sur le réseau local pour tester au téléphone)
npm test           # tests des règles du jeu (Vitest)
npm run build      # vérifie les types puis génère dist/
npm run preview    # sert dist/ en local
```

Node 20.19 ou plus récent.

## Structure

```
index.html              coquille de la page + calques d'effets
public/                 manifest, icônes, service worker (copiés tels quels)
src/
  main.ts               point d'entrée : actions et événements
  game/rules.ts         règles pures (aucun DOM) : marques, points, victoire, récompenses
  game/rules.test.ts    tests des règles
  state/store.ts        partie en cours, réglages, sauvegarde localStorage, annuler/rétablir
  audio/sfx.ts          sons générés avec la Web Audio API
  fx/particles.ts       moteur de particules canvas (feu, fumée, étincelles, fusées, confettis)
  fx/screens.ts         écrans HTML/CSS : titre chromé, bandeaux, flash, tremblement
  fx/effects.ts         chorégraphie : quels effets jouer pour chaque événement
  ui/render.ts          rendu des écrans (réglages, grille, pavé, menus)
  ui/icons.ts, toast.ts
  styles/               un fichier CSS par zone
```

La partie est stockée comme une **liste d'événements** (une fléchette ou une fin de tour).
L'état affiché est toujours recalculé à partir de cette liste avec `compute()`, ce qui rend
l'annulation triviale et les règles faciles à tester.

## Mise en ligne avec un nom de domaine

Le site est 100 % statique : n'importe quel hébergeur de fichiers statiques convient.
Le plus simple avec déploiement automatique à chaque `git push` :

1. Pousser le projet sur un dépôt GitHub.
2. Sur **Vercel** (ou Cloudflare Pages / Netlify), importer le dépôt. Le préréglage Vite est
   détecté : commande `npm run build`, dossier de sortie `dist`.
3. Dans les réglages du projet → **Domains**, ajouter le domaine voulu, par exemple
   `cricket.mondomaine.fr`.
4. Chez le registrar du domaine (OVH, Gandi, Cloudflare…), créer l'enregistrement DNS que
   l'hébergeur affiche (un `CNAME` pour un sous-domaine). Le HTTPS est activé automatiquement
   une fois le DNS propagé (quelques minutes à quelques heures).

Le service worker ne s'active qu'en HTTPS : l'installation sur l'écran d'accueil et le mode
hors ligne fonctionnent donc sur le site en ligne, pas sur `localhost` en HTTP.

## Licence

Projet personnel.
