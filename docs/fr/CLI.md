---
title: Interface en ligne de commande
description: "Utilisez PurgeCSS en ligne de commande : installation du CLI purgecss et options pour le contenu, le CSS, la sortie, les listes blanches, les polices, les keyframes et les variables."
lang: fr-FR
---

# CLI

PurgeCSS est disponible via une interface en ligne de commande (CLI). Vous pouvez utiliser le CLI seul ou avec un fichier de configuration.

## Installation

Vous pouvez soit installer PurgeCSS comme dépendance de développement et utiliser le CLI avec `npx`, soit installer PurgeCSS globalement :

```sh
npm i -g purgecss
```

## Utilisation

Pour voir les options disponibles pour le CLI : `purgecss --help`

```text
Usage: purgecss --css <css...> --content <content...> [options]

Remove unused css selectors

Options:
  -V, --version                        output the version number
  --content <files...>                 glob of content files
  --css <files...>                     glob of css files
  -c, --config <path>                  path to the configuration file
  -o, --output <path>                  file path directory to write purged css files to
  -f, --font-face                      option to remove unused font-faces
  -K, --keyframes                      option to remove unused keyframes
  -v, --variables                      option to remove unused variables
  -r, --rejected                       option to output rejected selectors
  -R, --rejected-css                   option to output rejected css
  -s, --safelist <list...>             list of classes that should not be removed
  -b, --blocklist <list...>            list of selectors that should be removed
  -k, --skippedContentGlobs <list...>  list of glob patterns for folders/files that should not be scanned
  -p, --preserve-paths                 preserve folder hierarchy in the output
  -h, --help                           display help for command
```

Les options disponibles via le CLI sont similaires à celles disponibles avec un fichier de configuration. Vous pouvez également utiliser le CLI avec un fichier de configuration.

### --css

```sh
purgecss --css css/app.css css/palette.css --content src/index.html
```

Utilisez `-` pour lire le CSS depuis l'entrée standard. Ce CSS n'a pas de nom de fichier : il est donc affiché dans la console, ou écrit dans le fichier donné à `--output` si le chemin se termine par `.css`.

```sh
cat css/app.css | purgecss --css - --content src/index.html --output build/app.css
```

### --content

Vous pouvez spécifier le contenu qui doit être analysé par PurgeCSS avec un tableau de noms de fichiers ou de [globs](https://github.com/isaacs/node-glob/blob/main/README.md#glob-primer). Ces fichiers peuvent être HTML, Pug, Blade, etc.

```sh
purgecss --css css/app.css --content src/index.html src/**/*.js
```

Utilisez `-` pour lire le contenu depuis l'entrée standard.

```sh
cat src/index.html | purgecss --css css/app.css --content -
```

### --config

Vous pouvez utiliser le CLI avec un [fichier de configuration](configuration.md). Utilisez `--config` ou `-c` avec le chemin vers le fichier de configuration.

```sh
purgecss --config ./purgecss.config.js
```

Les autres options données dans la ligne de commande remplacent celles du fichier de configuration. `--safelist` remplace toute la `safelist` du fichier de configuration, y compris ses motifs `deep` et `greedy` :

```sh
# seul classnameToSafelist est dans la safelist, pas les sélecteurs du fichier de configuration
purgecss --config ./purgecss.config.js --safelist classnameToSafelist
```

### --output

Par défaut, le CLI affiche le résultat dans la console. Si vous souhaitez retourner le CSS sous forme de fichiers, spécifiez le répertoire dans lequel écrire les fichiers CSS purifiés.

```sh
purgecss --css css/app.css --content src/index.html "src/**/*.js" --output build/css/
```

S'il n'y a qu'un seul fichier CSS et que le chemin se termine par `.css`, le CSS purifié est écrit dans ce fichier. Les dossiers manquants du chemin sont créés.

```sh
purgecss --css css/app.css --content src/index.html --output build/css/app.purged.css
```

### --preserve-paths

Par défaut, le CLI aplatit la hiérarchie des dossiers et génère tous les fichiers CSS dans le même répertoire. Si vous souhaitez préserver la structure de dossiers originale dans la sortie, utilisez le flag `--preserve-paths`.

```sh
purgecss --css src/**/*.css --content src/index.html --output build/ --preserve-paths
```

Par exemple, si vos fichiers CSS sont situés à :
- `src/styles/main.css`
- `src/components/button.css`

Sans `--preserve-paths`, les deux fichiers seraient écrits dans `build/main.css` et `build/button.css`.

Avec `--preserve-paths`, les fichiers seraient écrits dans :
- `build/src/styles/main.css`
- `build/src/components/button.css`

Les fichiers sont toujours écrits dans le dossier de sortie : les `../` au début d'un chemin, et la racine d'un chemin absolu, sont omis. `--css ../shared/theme.css` est écrit dans `build/shared/theme.css`, et `--css /var/www/css/app.css` dans `build/var/www/css/app.css`.

### --safelist

Si vous souhaitez empêcher PurgeCSS de supprimer un sélecteur CSS spécifique, vous pouvez l'ajouter à la safelist.

```sh
purgecss --css css/app.css --content src/index.html --safelist classnameToSafelist
```

Une chaîne de caractères écrite entre barres obliques est interprétée comme une expression régulière :

```sh
purgecss --css css/app.css --content src/index.html --safelist "/^btn-/" classnameToSafelist
```

Le CLI ne définit que `safelist.standard`. Utilisez un fichier de configuration pour `safelist.deep`, `safelist.greedy`, `safelist.keyframes` et `safelist.variables` (voir [Safelisting](safelisting.md)).

### --blocklist

Les sélecteurs donnés à `--blocklist` sont supprimés même s'ils sont trouvés dans le contenu. Comme dans l'[option `blocklist`](configuration.md), écrivez les noms sans `.` ni `#`, et les expressions régulières entre barres obliques :

```sh
purgecss --css css/app.css --content src/index.html --blocklist usedClass "/^nav-/"
```

### --skippedContentGlobs

Les fichiers de contenu correspondant aux globs donnés à `--skippedContentGlobs` ne sont pas analysés :

```sh
purgecss --css css/app.css --content "src/**/*.html" --skippedContentGlobs "src/vendor/**"
```

### --font-face, --keyframes et --variables

`--font-face`, `--keyframes` et `--variables` suppriment les règles `@font-face`, les keyframes et les variables CSS inutilisées, comme les options `fontFace`, `keyframes` et `variables` du [fichier de configuration](configuration.md) :

```sh
purgecss --css css/app.css --content src/index.html --font-face --keyframes --variables
```

### --rejected et --rejected-css

`--rejected` ajoute au résultat la liste des sélecteurs supprimés, et `--rejected-css` le CSS supprimé :

```sh
purgecss --css css/app.css --content src/index.html --rejected
```

```json
[{"css":".used { color: red; }\n","file":"css/app.css","rejected":[".unused"]}]
```

Ils ne font partie que du résultat affiché dans la console : avec `--output`, seul le CSS purifié est écrit.
