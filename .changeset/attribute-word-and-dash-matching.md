---
"purgecss": patch
---

Remove the `[attribute~=value]` and `[attribute|=value]` selectors that cannot match the content. `[class~="active"]` was kept for `class="inactive"`, as the value was looked up as a substring, and `[data-status|="open"]` was kept for `data-status="opened"`, as the value was looked up as a prefix. The first now has to be a whitespace-separated word of the attribute value, and the second the whole value or its start followed by a hyphen, as in a browser.
