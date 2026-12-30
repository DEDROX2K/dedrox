// A background wrapped round text line by line, as a selected file name is: each line as wide as its own words, the
// lines joined into one shape, every corner rounded, the inside ones too. It redraws as the words change. Styles
// (.tt) are in ds.css.
const h = (spec, text) => { const [tag, cls] = spec.split('.'); const el = document.createElement(tag); el.className = cls; el.textContent = text ?? ''; if (text === undefined) el.textContent = ''; return el; };
import { tagPath } from './text-tag-model.js';

/** The words of `el` as the boxes of its lines, measured from `host`. */
function linesOf(host, el, padX, padY) {
  const base = host.getBoundingClientRect(), range = document.createRange(), rows = [];
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    // word by word: the space left at the end of a wrapped line is no part of its width
    for (const word of node.data.matchAll(/\S+/g)) {
      range.setStart(node, word.index); range.setEnd(node, word.index + word[0].length);
      for (const r of range.getClientRects()) {
        if (!r.width) continue;
        const mid = (r.top + r.bottom) / 2 - base.top;
        let row = rows.find(x => Math.abs(x.mid - mid) < r.height / 2);
        if (!row) rows.push(row = { mid, x0: Infinity, x1: -Infinity });
        row.x0 = Math.min(row.x0, r.left - base.left); row.x1 = Math.max(row.x1, r.right - base.left);
      }
    }
  }
  rows.sort((a, b) => a.mid - b.mid);
  const half = (parseFloat(getComputedStyle(el).lineHeight) || 20) / 2;
  const edge = i => Math.round((rows[i].mid + rows[i + 1].mid) / 2);
  return rows.map((row, i) => ({
    x0: Math.round(row.x0 - padX), x1: Math.round(row.x1 + padX),
    y0: i ? edge(i - 1) : Math.round(row.mid - half - padY),
    y1: i < rows.length - 1 ? edge(i) : Math.round(row.mid + half + padY),
  }));
}

/** A piece of text with its background. Change `.text` (or type in it) and the shape follows. */
export function textTag(words = '', { padX = 8, padY = 4 } = {}) {
  const text = h('span.tt-text', words);
  const el = h('span.tt'); el.append(text);
  el.insertAdjacentHTML('afterbegin', '<svg class="tt-bg" width="1" height="1" aria-hidden="true"><path/></svg>');
  const path = el.querySelector('path');
  const draw = () => path.setAttribute('d', tagPath(linesOf(el, text, padX, padY)));
  new MutationObserver(draw).observe(text, { childList: true, characterData: true, subtree: true });
  new ResizeObserver(draw).observe(el);
  document.fonts.ready.then(draw);
  el.text = text;
  return el;
}
