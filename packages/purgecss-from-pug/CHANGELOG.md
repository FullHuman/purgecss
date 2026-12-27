# purgecss-from-pug

## 9.2.0

### Patch Changes

- c54f22c: Find the attributes of `&attributes` and the strings of code.

  - `div&attributes({class: 'foo bar', id: 'main', title: 'hello world'})` gave no class, id, attribute name or attribute value, so PurgeCSS removed `.foo`, `.bar`, `#main` and `[title]`. Each property written in the object is now an attribute, with the rules of an attribute in parentheses: class arrays and class objects, values split on whitespace, whole value kept. An object only known at runtime gives nothing, e.g. `&attributes(attributes)`, a spread object or a computed name.
  - `- var classes = ['foo', 'bar']` followed by `div(class=classes)` gave no class, so PurgeCSS removed `.foo` and `.bar`. The strings and the static parts of the template literals of unbuffered code (`- code`, and a block of code under `-`) and of buffered code (`= code`, `!= code`) are now extracted as undetermined selectors, which keep the classes, ids, tags and attributes of the same name. Variables are not followed: every string of the code is kept, whether it ends in a class or not.

- 69ef3e8: Find the classes of class arrays and class objects, split values on any whitespace, and keep attribute selectors that match a value of several words.

  - `div(class=['foo', 'bar'])` gave the classes `[foo,` and `bar]`, and `div(class={active: isActive, 'is-open': open})` gave `{active:`, `isActive,`, `is-open:` and `open}`, so PurgeCSS removed `.foo`, `.bar`, `.active` and `.is-open`. The value of an attribute is now parsed as the JavaScript expression it is: its strings, its numbers and the keys of a class object are extracted, as `purgecss-from-jsx` does. The other parts of an expression, e.g. the names of variables and operators, are no longer extracted.
  - A class next to a new line or a tab, e.g. in a template literal written over several lines, was extracted with that new line or tab, and several spaces in a row gave an empty class. Values are now split on space, tab, new line, form feed and carriage return, as `purgecss-from-html` does.
  - Only the words of a value were extracted, never the value itself, so PurgeCSS removed `[title="hello world"]` although the template has `div(title="hello world")`. The whole value is now extracted too, as `purgecss-from-html` does.

- 015f06e: Find the tags, classes, ids and attributes of the HTML written in a Pug template.

  - A line of HTML such as `<div class="raw">text</div>` gave no selector, so PurgeCSS removed `.raw` and `div`. The same went for the HTML in the text of a tag (`p This is <em class="inline">text</em>`), in piped text and in a block of text (`p.`): Pug doesn't escape text.
  - The HTML written in the strings of JavaScript is read too: `p!= '<b class="bold">' + text + '</b>'` and `p !{'<b class="bold">'}` now give the tag `b` and the class `bold`. The strings are still extracted as undetermined selectors, as before.
  - The HTML is read tag by tag, without building a tree, since it is often a fragment cut by an interpolation or a concatenation: `<td class="cell #{state}">` gives the tag `td` and the class `cell`, `'<a href=' + url + ' class="link">'` the tag `a`, the attribute `href` and the class `link`. The names are extracted as they are written and in lower case (`<DIV>`, `<linearGradient>`).
  - Not read: HTML comments, the lines of a Pug comment, character references (`&amp;` in a value is kept as it is) and variables (`p!= html` gives nothing, the string assigned to `html` does).

- a5d9a71: Find the strings of the JavaScript of `each`, mixins, interpolations and conditions.

  - `each size in ['sm', 'lg']` followed by `div(class=size)` gave no class, so PurgeCSS removed `.sm` and `.lg`. The same went for the argument of `+button('btn-primary')`, the default argument of `mixin button(cls = 'btn-default')`, an interpolation such as `<div class="#{isOn ? 'on' : 'off'}">` or `p #{isOn ? 'on' : 'off'}`, and the interpolated tag `#{isMain ? 'main' : 'section'}`.
  - The strings and the static parts of the template literals of this JavaScript are now extracted as undetermined selectors, as the ones of a line of code (`- var classes = ['foo', 'bar']`) already are. Variables are still not followed.
  - The strings of the conditions `if`, `else if`, `unless`, `while`, `case` and `when` are extracted too, as the ones of `- if (theme === 'dark') {` already are: a value a variable is compared to is a value it can have, e.g. `when 'warning'` before `p(class=kind)`.

- bc7a042: Remove the quotes around attribute values written with single quotes, backticks or `!=`. `div(class='card' id='main')` gave the class `'card'` and the id `'main'`, quotes included, so PurgeCSS removed `.card` and `#main`. Only double-quoted `=` attributes were handled.

## 9.1.0

No changes in this release.

## 9.0.0

### Major Changes

- 145e717: Require Node.js 22.12 or later. Every package now declares `"engines": { "node": ">=22.12.0" }`, the version the `purgecss` command line already requires since the update to commander 15.
