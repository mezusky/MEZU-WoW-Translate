# Traduction des sites WoW dans l'extension Mezusky : tout pour reprendre

État au 29 décembre 2026. La 1.6.0 a été refusée par Google le 29 décembre (liste de sites dans la description). La 1.6.1 (moteur revu sur Icy Veins, WoW Forever Database, Murlok, Raidbots, Warcraft Maps, Hall of Mogs) est prête. La traduction est annoncée « Bêta ».

## Où est quoi
- `extension/` : le moteur (source de référence).
  - `moteur.js` découpe la page, protège liens et noms, appelle le traducteur intégré à Chrome, remet tout en place.
  - `regles.js` règles générales. `banque.json` corrections (mots et phrases). `banque.js` est fabriqué, ne pas l'éditer.
  - `noms.js` et `lexique.js` noms officiels français, fabriqués par `construire_noms.py` et `construire.py`.
  - `page.js`, `page.css` barre « Traduit par Mezusky », infobulles, « Mal traduit ? ». `pause.js` Mobalytics seulement.
  - `corrections/` : un lot daté par série de corrections, `cas.json` (phrases tests), `verifie.js` (les rejoue).
- `extension-mezusky/` : l'extension 1.6.1 complète. Son dossier `traduction/` est une copie de `extension/`.
- `tests/` : `t16.py`, `t17.py` (Playwright, faux traducteur, chemins à adapter).
- `fiche-chrome-web-store-1.6.0.txt` : textes pour Google.
- Banque en ligne : `extension/traductions.json` du dépôt `mezusky/mezusky.github.io` (branche main, publié seul sur https://mezusky.com/extension/traductions.json). L'extension la relit environ une fois par jour. Elle remplace la banque livrée si sa date `maj` est égale ou plus récente.
- Signalements des joueurs : admin de Passe-Mondes, section « Traductions signalées », bouton « Copier tout pour Claude ».

## Corriger une traduction
1. Lire l'anglais d'origine et chercher la cause. Une règle générale vaut mieux qu'une phrase corrigée.
2. Créer `extension/corrections/AAAA-MM-JJ-sujet.json` avec les rayons utiles :
   - `noms` nom anglais -> nom officiel français
   - `avant` anglais de joueur -> anglais simple, avant traduction (`⟦mot⟧` impose un mot français)
   - `apres` faute française -> correction
   - `phrases` phrase anglaise entière -> français (`{nom}` pour un lien)
   - `libelles` mot ou bouton seul -> français
3. Dans `extension/` : `python3 corriger.py corrections/le-lot.json`
4. Ajouter à `cas.json` le cas corrigé (`en`, `doit`, `interdit`).
5. Rejouer tous les cas dans Chrome : pousser, puis dans la page charger depuis raw.githubusercontent, dans cet ordre : lexique, noms, regles, banque, moteur, corrections/verifie. Vider le body, `await MZT.lance({stock:null,suivi(){}})`, puis `await verifieMZT(cas)`. Tout doit passer (105/105 au 29 décembre).
6. Relire une vraie page. Sur une page longue, ne pas attendre `MZT.lance` dans l'appel (coupure à 45 s). Sur Mobalytics, charger `pause.js` en premier.
7. Copier `banque.json` dans `extension/traductions.json` du hub, pousser, vérifier en ligne. Si la mise en ligne Cloudflare échoue, un nouveau commit la relance.
8. Si le moteur ou les règles changent : recopier vers `extension-mezusky/traduction/`, refaire le zip. Il faut alors une nouvelle version chez Google.

## Pièges déjà rencontrés
- 29 décembre : Google a refusé la 1.6.0 pour « Spam dans les mots clés » (Yellow Argon), à cause de la liste des dix sites dans la description. Jamais de liste de sites, de marques, de navigateurs ou de réseaux dans la description ni sur les images, et pas un même mot clé plus de 5 fois. La liste reste permise dans « Autorisation d'accès à l'hôte ».
- Mobalytics emballe chaque bout de phrase dans un span : une phrase entière peut sembler « déjà faite ».
- `<ins>` sert aussi à souligner sur Wowhead, pas seulement aux pubs.
- « Summon Imp » dans une phrase veut dire le diablotin, pas le sort.
- Les mots seuls passent par le dictionnaire, jamais par le traducteur (« Warrior » devenait « Essayiste »).
- Un nom inconnu reste en anglais : ne jamais inventer un nom de sort ou d'objet.
- Pas de collecte en masse sur Wowhead.
- Ne pas publier la traduction complète du guide d'un auteur : la banque garde des mots, des tournures et de courtes phrases.
- La banque en ligne contient des données, jamais du code (règle du Chrome Web Store).

- Deux passages peuvent traduire le même morceau (page + textes tardifs) : `perime()` évite les phrases en double. Un texte retiré par le site pendant le défilement faisait planter toute la page.
- « à 10 ans » : un nombre après at/from/until est un niveau (règle dans AVANT).
- « DoT » seul devient « point » : le garder dans une balise.
- Si aucune page n'a de barre Mezusky, l'option de traduction est sans doute coupée.
- Mobalytics écrit la phrase avec des trous (`data-lexical-decorator` vide), puis ajoute les noms de sorts. Traduite trop tôt, elle sortait fausse une fois sur deux (« et le rendu instantané »). `attend()` patiente 4 s au plus, et `phraseDe()` reprend la phrase entière. Dans `cas.json`, « trous » : délai en ms pour rejouer ce cas.
- Navigateurs : l'extension s'installe sur Chrome, Edge, Opera, Brave et Vivaldi (ordinateur). La traduction n'est confirmée que sur Chrome 138+ et Edge 148+ : ne pas la promettre ailleurs.
- AHledger bloque le chargement depuis raw.githubusercontent : il ne se teste qu'avec l'extension installée.

- Tester le moteur sur https://mobalytics.gg/lol (l'extension installée ne s'y charge pas), sinon les deux moteurs se mélangent.

- Noms officiels hors Wowhead (`porteurs()`) : Icy Veins `data-iv-tooltip`, WoW Forever Database `data-tip`, Warcraft Maps `/item/ID/`, talents Icy Veins `data-spell`, Raidbots (lien sur l'icône, nom à côté). Sans numéro (Murlok, sets), `SANSNUM` garde l'anglais : ne jamais laisser le traducteur inventer un nom.
- Tester un vrai site avec le moteur du dépôt : `sessionStorage['mzt-anglais']='1'`, recharger, puis charger les fichiers depuis raw.githubusercontent.
- CurseForge relu avec la 1.6.0 (il affiche parfois une vérification anti-robot). La banque en ligne est un peu plus récente que celle du zip 1.6.1 : c'est normal, elle prend le dessus.

## Qui fait quoi
- Cette branche et l'extension entière : conversation « traduction / extension ». Le site mezusky.com : une autre conversation, n'y toucher que pour `extension/traductions.json`.
- C'est Mezusky qui envoie à Google.

## Reste à faire
- AHledger, Wowhead et Mobalytics vérifiés le 29 décembre avec l’extension installée. L’alerte de boss avec image n’a pas encore été vue en vrai.
- Quand Google aura validé la 1.6 : le dire à Mezusky, pour qu'il fasse passer la traduction de « Bientôt » à disponible sur le site (`TRAD_EN_LIGNE=true` dans `contenu.js`, par l'autre conversation).
- Phrases encore maladroites : commentaires de joueurs, « le/la » devant les noms de sorts, passages longs.
- À étudier : ajouter WoWSims et MythicSim aux sites traduits.

## État au 29/12 au soir
- 1.6.1 : envoyée à Google le 29/12 vers 14:11 (en attente d'examen). Ne rien renvoyer tant qu'il n'a pas répondu.
- 1.6.2 : prête (`extension-mezusky/`, zip sur le PC), PAS envoyée. Moteur + règles + banque seulement ; permissions et blocage inchangés. Elle demandera une nouvelle validation.
- Guides Icy Veins Forever relus : Démoniste Affliction, Guerrier Fureur, Paladin Vindicte. Wowhead Paladin Sacré rejoué sans régression.
- « succube » est féminin dans les noms officiels (« Invocation d’une succube »), « incube » masculin.
- Banque « phrases » : modèles possibles (moteur 1.6.2) : *c* = spé + classe, *k* = classe, *n* = nombre, *cs*/*ks* au pluriel, {nom} = nom officiel, [mot] = lien ordinaire. Le moteur 1.6.1 ignore ces modèles sans erreur.
- Relus aussi : Prêtre Ombre, Voleur Combat, Chasseur Maîtrise des bêtes, Paladin Protection.
- Reste à corriger : « how well X scales with Y », « early itemization », « maintenance buffs », « nameplate », « movement impairing », noms anglais au pluriel après un article, « Melee Critical Strike Chance » coupé par un lien, « ABC – always be casting », « Holy Paladin(s) » au pluriel.

## Nuit du 29 au 30/12
- Wowhead Forever relus : Onyxia, Repaire des Noiregueules, Chasseur Survie (rotation), Chaman Restauration (leveling). 174 phrases tests.
- Noms : Wowhead renvoie `[Nom anglais]` quand un nom n'existe pas en français sur Forever. On cherche alors le même numéro sur Classic (dataEnv=4), sinon on garde l'anglais. La 1.6.1 laisse encore le traducteur inventer dans ce cas : corrigé en 1.6.2 seulement.
- `dofus/` : essai DOFUS anglais (11 phrases, encore brouillon). Pas livré. Espagnol non testé : le pack de langue de Chrome n'est pas téléchargé. Sites et autorisations à décider avec Mezusky.
- Piste sérieuse pour un français vraiment naturel : `LanguageModel` (IA intégrée à Chrome, gratuite, sur l'ordinateur), disponible en français dans son Chrome mais à télécharger (plusieurs Go). Pas téléchargée, pas testée : lui demander.
- Le moteur à règles plafonne : chaque nouvelle page montre encore des phrases maladroites.

- Suite de la nuit : guides de leveling Wowhead relus (Démoniste, Chasseur, Chasseur Survie, Voleur Assassinat, début du Druide Farouche). Les guides par spé de Wowhead partagent beaucoup de phrases : modèles ajoutés dans la banque. L'IA de Chrome est refusée par Mezusky (trop lourde) : ne plus la proposer.

## 30/12, PC éteint
- Test sans le Chrome de Mezusky : `node extension/corrections/hors-ligne.js extension extension/corrections/hors-ligne.json` (Chromium + faux traducteur). « OK » = écrit par nous, « CHROME » = dépend du traducteur. Résultat de référence : `hors-ligne.attendu.txt`. Il vérifie titres, tableaux et phrases types, pas la prose.
- Ajouté ainsi : titres et tableaux de Wowhead (stats, talents, BiS, donjons, raids, sorts) et d'Icy Veins (équipement, consommables, rotation).
- À FAIRE au retour du PC : rejouer les phrases tests (`cas.json`) dans son Chrome, relire deux pages, PUIS mettre la banque en ligne et recopier le zip + les fichiers sur le PC. La banque en ligne est encore celle du 29/12 (1083 « avant », 202 phrases).

- 30/12 matin (PC éteint, Google muet) : consommables, accès aux raids, réputation, familiers, quêtes de classe ajoutés aux titres et tableaux. Le test hors ligne signale maintenant les phrases restées à moitié en anglais (« MÉLANGE »).

## 30/12, 11 h, PC rallumé
- 190/190 phrases tests dans son Chrome (moteur 1.6.2), 106/106 avec l'ancien moteur. Relus : Onyxia (en entier) et Druide Farouche leveling (sauf la toute fin : buffs d'arme, potions, conseils donjons).
- METTRE EN LIGNE : `cd extension && python3 en_ligne.py …/mezusky.github.io/extension/traductions.json`. Ne plus copier `banque.json` tel quel : le moteur 1.6.1 afficherait les crochets des modèles. Ils partent dans le rayon `modeles`, lu seulement par la 1.6.2 (moteur.js + background.js).
- Test : avec l'ancien moteur, aucune sortie ne doit contenir [ ] { }.
- La 1.6.2 change aussi une ligne de background.js (nom du rayon `modeles`). Permissions et blocage inchangés.
- Suite, 30/12 fin de matinée : guide de leveling Paladin Vindicte relu en entier (193/193, 106/106). Corrigé dans le moteur : `<wbr>` cassait les phrases avec « / », « de les + verbe » devenait « des », un métier posé sur le lien d'un objet n'est plus appris comme nom (« Blacksmithing » -> « Claymore en cuivre »).
- PROCHAIN : leveling Guerrier, Mage, Prêtre, Chaman (adresses du type `/forever/guide/classes/<classe>/<spé>/dps-leveling-tips` ou `tank-leveling-tips`), fin du Druide Farouche, puis donjons et raids.

## 30/12, midi : leveling Guerrier, Mage, Prêtre, Chaman
- 198/198 et 106/106. Guides de leveling Wowhead traités : Guerrier (3 spés), Mage (3 spés), Prêtre Ombre et Sacré, Chaman Amélioration, fin du Druide Farouche.
- Pas encore relus après écriture : Guerrier Fureur, Prêtre Sacré (onglet donjon), onglets AoE du Guerrier et du Chaman.
- Outils : `corrections/extrait.js` (EXTR : phrases d'une page que la banque ne connaît pas, onglets cachés compris), `corrections/relire.js` (RELIRE(sha), LIGNES(), VU = ce qui passe encore par Chrome).
- Une clé avec un modèle (*n*…) doit aussi écrire la classe en modèle : « priest » -> *k*, « holy priest » -> *c*.
- Moteur : un paragraphe entier en italique est lu phrase par phrase (`deballe`). « d'XP » n'est plus changé en « de XP ».
- PROCHAIN : leveling Prêtre Discipline, Chaman Élémentaire, Paladin Protection et Sacré, Druide Équilibre et Restauration, Chasseur et Voleur restants, Démoniste restants ; puis donjons et raids.

## 30/12, après-midi : leveling terminé, donjons commencés
- Tous les guides de leveling de classe Wowhead sont écrits (Chasseur, Voleur, Démoniste, Chaman Restauration compris).
- ATTENTION : la CLÉ d'une phrase s'écrit sans crochets. `corriger.py` les enlève maintenant tout seul (24 phrases étaient ignorées à cause de ça).
- Moteur : un lien de zone peut être écrit {nom} ou [mot] dans la banque ; « Marche de l'Ouest (Westfall) » perd sa parenthèse ; plus de double deux-points après un modèle.
- Donjons : noms officiels des nouveaux donjons (liste : wowhead.com/forever/fr/zones), phrases communes à tous les guides, tableaux de butin, Gouffre de Ragefeu et Mortemines en entier, début des Cavernes des lamentations et de la terrasse du Façonneur, présentation des donjons.
- Noms non trouvés, laissés en anglais : Wicked Grotto, Foulspore Cavern, Earth Song Falls, Goblin Foundry, Lushwater Oasis.
- PROCHAIN : stratégies de boss, donjon par donjon (environ 100 phrases propres à chacun, ~37 guides), puis raids, Icy Veins, commentaires, puis DOFUS.
- Ancien moteur (1.6.1) : 105/106, seule différence « des niveaux 10 à 13 » au lieu de « du niveau 10 au niveau 13 », sans gravité.
