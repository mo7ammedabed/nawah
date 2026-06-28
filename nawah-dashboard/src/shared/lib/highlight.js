/* ===== Shared syntax highlighter ===== */
export const HL_KW = new Set(['class','void','int','double','String','bool','var','final','const','return','if','else','for','while','new','this','super','import','extends','widget','build','override','setState','true','false','null','print','function','let','List','Widget','Text','async','await']);

export function hlEscape(s){ return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

export function highlight(code){
  return code.split('\n').map(line=>{
    let out='', i=0;
    const cm = line.match(/^(\s*)(\/\/.*)$/);
    if(cm) return `${cm[1]}<span class="t-cm">${hlEscape(cm[2])}</span>`;
    while(i<line.length){
      const rest=line.slice(i); let m;
      if((m=rest.match(/^\/\/.*/))){ out+=`<span class="t-cm">${hlEscape(m[0])}</span>`; i+=m[0].length; continue; }
      if((m=rest.match(/^(["'])(?:\\.|(?!\1).)*\1?/))){ out+=`<span class="t-str">${hlEscape(m[0])}</span>`; i+=m[0].length; continue; }
      if((m=rest.match(/^\b\d+(\.\d+)?\b/))){ out+=`<span class="t-num">${m[0]}</span>`; i+=m[0].length; continue; }
      if((m=rest.match(/^[A-Za-z_]\w*/))){
        const w=m[0];
        if(HL_KW.has(w)) out+=`<span class="t-kw">${w}</span>`;
        else if(line[i+w.length]==='(') out+=`<span class="t-fn">${w}</span>`;
        else if(/^[A-Z]/.test(w)) out+=`<span class="t-type">${w}</span>`;
        else out+=hlEscape(w);
        i+=w.length; continue;
      }
      out+=hlEscape(line[i]); i++;
    }
    return out||' ';
  }).join('\n');
}
