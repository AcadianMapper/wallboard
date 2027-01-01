/* A small wikitext reader: headings, links, lists, tables, references and {{templates}}. */
const Wiki = (() => {
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const link = (slug, text) => { const known = App.index[slug]; return known ? `<a href="#${slug}">${text}</a>` : `<span class="missing">${text}</span>`; };
  function inline(s, ctx) {
    s = s.replace(/<ref(?: name="([^"]+)")?\s*\/>/g, (_, n) => cite(ctx, n)).replace(/<ref(?: name="([^"]+)")?>(.*?)<\/ref>/g, (_, n, t) => cite(ctx, n, t));
    s = s.replace(/&(?![a-z#0-9]+;)/gi, '&amp;').replace(/<(?!\/?(small|br|sup|span)\b)/g, '&lt;');
    s = s.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, a, b) => link(a, b || a.replace(/-/g, ' ')));
    s = s.replace(/\[(https?:\/\/[^\s\]]+) ([^\]]+)\]/g, (_, u, t) => `<a class="ext" href="${u.replace(/"/g, '%22')}" target="_blank" rel="noopener">${t}</a>`);
    s = s.replace(/'''(.+?)'''/g, '<b>$1</b>').replace(/''(.+?)''/g, '<i>$1</i>');
    s = s.replace(/\{\{sig\|([^|}]+)\|([^}]+)\}\}/g, (_, u, d) => `<span class="muted">${u} (talk) ${d}</span>`);
    return s.replace(/\u0001(\d+)\u0002/g, (_, i) => ctx.cites[i]);
  }
  function cite(ctx, name, text) {
    let i = name ? ctx.refs.findIndex(r => r.name === name) : -1; if (i < 0) { ctx.refs.push({ name, text, n: 0 }); i = ctx.refs.length - 1; } if (text && !ctx.refs[i].text) ctx.refs[i].text = text; ctx.refs[i].n++;
    ctx.cites.push(`<sup class="ref"><a href="#" data-ref="${i + 1}" aria-label="Reference ${i + 1}">[${i + 1}]</a></sup>`); return `\u0001${ctx.cites.length - 1}\u0002`;
  }
  // returns {html, title, cats, heads, widgets}
  function parse(src, W) {
    const ctx = { refs: [], cites: [], heads: [], cats: [], title: '', after: [] }, out = [], lines = src.replace(/\r/g, '').split('\n');
    let para = [], list = [], i = 0;
    const flushP = () => { if (para.length) { const t = para.join(' ').trim(); if (t) out.push(`<p>${inline(t, ctx)}</p>`); para = []; } };
    const flushL = () => { while (list.length) out.push(`</li></${list.pop()}>`); }, flush = () => { flushP(); flushL(); };
    for (; i < lines.length; i++) {
      let l = lines[i].replace(/\[\[Category:([^\]]+)\]\]/g, (_, c) => { ctx.cats.push(c); return ''; }); let m;
      if (l !== lines[i] && !l.trim()) continue;
      if ((m = l.match(/^(={2,3}) (.+?) \1\s*$/))) { flush(); const lv = m[1].length, id = 's' + ctx.heads.length; ctx.heads.push([lv, m[2], id]); out.push(lv === 2 ? `<h2 id="${id}">${inline(m[2], ctx)}</h2>` : `<h3 class="h" id="${id}">${inline(m[2], ctx)}</h3>`); continue; }
      if ((m = l.match(/^\{\{infobox\s*$/))) { flush(); const o = []; while (lines[++i] !== '}}') { const k = lines[i].match(/^\|([^=]+)=(.*)$/); if (k) o.push([k[1], k[2]]); } out.push(W.infobox(o, s => inline(s, ctx))); continue; }
      if (/^\{\|/.test(l)) { flush(); let h = '<div class="scroll"><table class="wt">', open = false; while (!/^\|\}/.test(lines[++i])) { const t = lines[i]; if (/^\|-/.test(t)) { if (open) h += '</tr>'; h += '<tr>'; open = true; } else if (t[0] === '!') { if (!open) { h += '<tr>'; open = true; } h += t.slice(1).split('!!').map(c => `<th>${inline(c.trim(), ctx)}</th>`).join(''); } else if (t[0] === '|') h += t.slice(1).split('||').map(c => `<td>${inline(c.trim(), ctx)}</td>`).join(''); } out.push(h + '</tr></table></div>'); continue; }
      if ((m = l.match(/^\{\{(\w+)(?:[ |](.*))?\}\}\s*$/)) && m[1] !== 'sig') {
        flush(); const [, n, a = ''] = m;
        if (n === 'title') ctx.title = a; else if (n === 'hat') out.push(`<p class="hat">${inline(a, ctx)}</p>`); else if (n === 'note') out.push(`<div class="note">${inline(a, ctx)}</div>`);
        else if (n === 'reflist') out.push('\u0003'); else if (W[n]) out.push(W[n](a, s => inline(s, ctx), ctx)); else out.push(`<p class="ng">Unknown template: ${esc(n)}</p>`); continue;
      }
      if ((m = l.match(/^([*#])\s+(.*)$/))) { flushP(); const t = m[1] === '*' ? 'ul' : 'ol'; if (list[0] === t) out.push('</li><li>'); else { flushL(); list = [t]; out.push(`<${t}><li>`); } out.push(inline(m[2], ctx)); continue; }
      if ((m = l.match(/^(:+)\s*(.*)$/))) { flush(); out.push(`<dl style="margin-left:${m[1].length * 1.6}em">${inline(m[2], ctx)}</dl>`); continue; }
      if (!l.trim()) { flush(); continue; }
      flushL(); para.push(l);
    }
    flush();
    const refs = ctx.refs.length ? `<ol class="refs">${ctx.refs.map((r, k) => `<li id="ref${k + 1}">${inline(r.text || '', ctx)}</li>`).join('')}</ol>` : '';
    let html = out.join('\n'); html = html.includes('\u0003') ? html.replace('\u0003', refs) : refs ? html + `<h2>References</h2>` + refs : html;
    return { html, title: ctx.title, cats: ctx.cats, heads: ctx.heads, after: ctx.after };
  }
  const toc = heads => { if (heads.length < 3) return ''; let a = 0, b = 0, h = '<nav class="toc" aria-label="Contents"><b>Contents</b><ol>', sub = false; heads.forEach(([lv, t, id], i) => { const tx = t.replace(/'{2,}|\[\[(?:[^\]|]+\|)?([^\]]+)\]\]/g, '$1'); if (lv === 2) { if (sub) { h += '</ol>'; sub = false; } if (a) h += '</li>'; a++; b = 0; h += `<li><a href="#" data-go="${id}"><i>${a}</i>${tx}</a>`; } else { if (!sub) { h += '<ol>'; sub = true; } b++; h += `<li><a href="#" data-go="${id}"><i>${a}.${b}</i>${tx}</a></li>`; } }); return h + (sub ? '</ol>' : '') + '</li></ol></nav>'; };
  return { parse, inline, esc, toc, link };
})();
