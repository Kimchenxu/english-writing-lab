/* Math display only: never modify course JSON, answers, or storage.
 * Explicit TeX is rendered with KaTeX; old notation gets conservative formatting.
 * Do not process editors, code, attributes, or non-math courses. */
(() => {
  "use strict";
  const mathCourse = s => /微积分|线性代数|高等数学|calculus|linear.algebra/i.test(s || "");
  const fields = ".task-prompt,.task-extra,.hint,.review-answer,.review-explain,.lab-study-notes p,.quiz-option span,.review-box p,.ai-comment";
  const wrap = s => "\\(" + s + "\\)";
  function legacy(s) {
    // Preserve explicitly authored formulas and avoid guessing ambiguous expressions.
    if (/\\\(|\\\[|\$\$/.test(s)) return s;
    // Exact legacy patterns from the existing calculus Day 01 course.
    const exact = {
      "f(x)=sin(2x)/x (x<0)，f(0)=a，f(x)=(exp(bx)−1)/x (x>0)。求连续时 a,b。": "设 \\[f(x)=\\begin{cases}\\frac{\\sin(2x)}{x}&x<0\\\\a&x=0\\\\\\frac{e^{bx}-1}{x}&x>0\\end{cases}\\] 求连续时 \\(a,b\\)。",
      "求 lim(x→+∞) [√(x²+4x)−x]。": "求 \\(\\lim_{x\\to+\\infty}(\\sqrt{x^2+4x}-x)\\)。",
      "判别 ∫[e,∞] dx/[x(ln x)^(5/4)]。": "判别 \\(\\int_e^\\infty \\frac{dx}{x(\\ln x)^{5/4}}\\) 的敛散性。",
      "若 f 在 R 连续且 |x|→∞ 时 f(x)→+∞，证明 f 取得全局最小值。": "若 \\(f\\) 在 \\(\\mathbb R\\) 连续且 \\(|x|\\to\\infty\\) 时 \\(f(x)\\to+\\infty\\)，证明 \\(f\\) 取得全局最小值。",
      "f 在[a,b]连续、(a,b)可导，f(a)=f(b)。证明存在 ξ∈(a,b) 使 f′(ξ)=0，并说明常值情形。": "\\(f\\) 在 \\([a,b]\\) 连续、\\((a,b)\\) 可导，\\(f(a)=f(b)\\)。证明存在 \\(\\xi\\in(a,b)\\) 使 \\(f'(\\xi)=0\\)，并说明常值情形。",
      "直线 y=6x 从 x=0 到 x=1 的弧长及绕 x 轴旋转体体积（与x轴围成）。": "直线 \\(y=6x\\) 从 \\(x=0\\) 到 \\(x=1\\) 的弧长及绕 \\(x\\) 轴旋转体体积（与 \\(x\\) 轴围成）。",
      "有人把 ∫du/u 写作 ln u+C，说明为何在 u<0 的区间不合法并给出正确形式。": "有人把 \\(\\int\\frac{du}{u}\\) 写作 \\(\\ln u+C\\)，说明为何在 \\(u<0\\) 的区间不合法并给出正确形式。",
      "若 x_n→a，证明 ∛x_n→∛a（允许负数）。": "若 \\(x_n\\to a\\)，证明 \\(\\sqrt[3]{x_n}\\to\\sqrt[3]{a}\\)（允许负数）。",
      "计算定积分 ∫[0,pi] (sin(x)) dx。": "计算定积分 \\(\\displaystyle\\int_0^\\pi\\sin x\\,dx\\)。",
      "确定 a,b，使 (a+b cos x)sin x−x 为 x 的5阶无穷小。": "确定 \\(a,b\\)，使 \\((a+b\\cos x)\\sin x-x\\) 为 \\(x\\) 的5阶无穷小。"
    };
    if(Object.hasOwn(exact,s)) return exact[s];
    // Convert complete numeric matrices, including one-column vectors. A slash in
    // a matrix entry denotes an exact rational, not a literal division glyph.
    const matrix = s.replace(/\[([+\-−]?\d+(?:\/\d+)?(?:\s*[,;]\s*[+\-−]?\d+(?:\/\d+)?)*)\]/g,(all,body,offset,source)=>{
      const rows=body.split(";").map(row=>row.split(",").map(x=>x.trim().replace(/−/g,"-")));
      // Two-element intervals and ordinary index lists must remain untouched.
      if(!body.includes(";") || !rows.every(row=>row.length===rows[0].length))return all;
      const entry=x=>x.replace(/^(-?)(\d+)\/(\d+)$/,"$1\\frac{$2}{$3}");
      return wrap("\\begin{pmatrix}"+rows.map(row=>row.map(entry).join("&")).join("\\\\")+"\\end{pmatrix}");
    });
    // The legacy bank has a finite set of expression families. Match entire
    // expressions, rather than attempting to parse arbitrary mathematical prose.
    const bound = x => {
      const t=x.trim().replace(/−/g,"-");
      if(t==="pi"||t==="π")return "\\pi";
      if(t==="E")return "e";
      if(t==="∞"||t==="+∞"||t==="-∞")return t.replace("∞","\\infty");
      if(/^(?:[+-]?\d+(?:\/\d+)?|[a-zA-Z]|x²)$/.test(t))return t.replace("²","^2");
      return null;
    };
    function expr(raw,v){
      const t=raw.trim().replace(/−/g,"-");
      const q=v.replace(/[.*+?^$\{\}()|[\]\\]/g,"\\$&");
      const power="(?:\\^\\(([+-]?\\d+(?:/\\d+)?)\\)|\\^([+-]?\\d+|[a-z])|([²³⁴⁵]))";
      let m;
      if(t===v||/^\d+$/.test(t))return t;
      if((m=t.match(new RegExp("^"+q+power+"$")))){
        const exponent=m[1]||m[2]||String("²³⁴⁵".indexOf(m[3])+2);
        return v+"^{"+exponent.replace(/^(-?)(\d+)\/(\d+)$/,"$1\\frac{$2}{$3}")+"}";
      }
      if((m=t.match(new RegExp("^(sin|cos|tan|arctan|ln|log)\\s*\\(?"+q+"\\)?$"))))return "\\"+(m[1]==="log"?"ln":m[1])+" "+v;
      if((m=t.match(new RegExp("^"+q+"\\*exp\\((?:(\\d+)\\*)?"+q+"\\)$"))))return v+"e^{"+(m[1]||"")+v+"}";
      if((m=t.match(new RegExp("^"+q+"\\^([0-9]+)\\s*\\+\\s*(\\d+)\\*"+q+"$"))))return v+"^{"+m[1]+"}+"+m[2]+v;
      if(t===v+"/("+v+"^2 + 1)"||t===v+"/("+v+"^2+1)")return "\\frac{"+v+"}{"+v+"^2+1}";
      if((m=t.match(new RegExp("^"+q+"\\(ln "+q+"\\)\\^\\((\\d+)/(\\d+)\\)$"))))return v+"(\\ln "+v+")^{\\frac{"+m[1]+"}{"+m[2]+"}}";
      if((m=t.match(new RegExp("^ln\\(1\\+"+q+"(?:\\^(\\d+)|²)\\)/"+q+"\\^p$"))))return "\\frac{\\ln(1+"+v+"^{"+(m[1]||"2")+"})}{"+v+"^p}";
      if((m=t.match(new RegExp("^(arctan|cos) "+q+"/"+q+"(²)?$"))))return "\\frac{\\"+m[1]+" "+v+"}{"+v+(m[2]?"^2":"")+"}";
      return null;
    }
    function integral(raw,a,b,body){
      const lo=bound(a),hi=bound(b);
      if(lo===null||hi===null)return raw;
      let m,v,e;
      // Crucial: consume the denominator AFTER dx, not just the prefix.
      if((m=body.trim().match(/^d([a-z])\/(.+)$/))){
        v=m[1];let denominator=m[2].trim();
        if(denominator.startsWith("[")&&denominator.endsWith("]"))denominator=denominator.slice(1,-1);
        e=expr(denominator,v);
        if(e===null)return raw;
        return wrap("\\displaystyle\\int_{"+lo+"}^{"+hi+"}\\frac{\\mathrm d"+v+"}{"+e+"}");
      }
      if(!(m=body.trim().match(/^(.+?)\s*d([a-z])$/)))return raw;
      v=m[2];let integrand=m[1].trim();
      // Remove only a pair of outer parentheses; unknown syntax falls back.
      if(integrand.startsWith("(")&&integrand.endsWith(")"))integrand=integrand.slice(1,-1);
      e=expr(integrand,v);
      if(e===null)return raw;
      return wrap("\\displaystyle\\int_{"+lo+"}^{"+hi+"}"+e+"\\,\\mathrm d"+v);
    }
    // Capture through the end of the mathematical segment (including slash
    // denominators), then validate the entire segment. Never render a prefix.
    const formatted = matrix.replace(/∫\s*\[([^,\]]+),([^\]]+)\]\s*([^\u3400-\u9fff。，；！？、：：（）\n]+)/g,(all,a,b,body)=>{
      // Preserve whitespace separating the equation from following prose.
      const trailing=body.match(/\s*$/)[0];
      return integral(all.slice(0,all.length-trailing.length),a,b,body.trim())+trailing;
    });
    // Common rational functions from the current bank: the surrounding prose
    // stays plain text and the complete fraction is typeset as one unit.
    return formatted
      .replace(/f\(x\)=x\/\(1\+x\)/g,()=>wrap("f(x)=\\frac{x}{1+x}"))
      .replace(/f\(f\(x\)\)/g,()=>wrap("f(f(x))"))
      .replace(/f\(x\)=\(x²−x\)\/\(\|x\|\(x²−1\)\)/g,()=>wrap("f(x)=\\frac{x^2-x}{|x|(x^2-1)}"))
      .replace(/f\(x\)=\(x²−(\d+)\)\/\(x−(\d+)\)/g,(_,a,b)=>wrap("f(x)=\\frac{x^2-"+a+"}{x-"+b+"}"));
  }
  // Keep the pure converter directly testable with Node, without a DOM or CDN.
  if(typeof module==="object" && module.exports){module.exports={legacy};return;}

  function run() {
    const root=document.getElementById("app");
    if(!root)return;
    // Expose deployed version and CDN status without changing the lesson or storage.
    root.dataset.mathRenderer="20261211-4";
    root.dataset.mathRendererStatus=typeof window.renderMathInElement==="function"?"ready":"unavailable";
    if (root.dataset.mathRendererStatus!=="ready") return;
    const hero=root.querySelector(".lesson-hero");
    const isMath=!!hero && (mathCourse(hero.textContent) ||
      mathCourse(typeof store!=="undefined" ? [store.current?.subject,store.current?.program,store.current?.title].join(" ") : ""));
    for(const el of root.querySelectorAll(fields)){
      if(el.closest("textarea,code,pre,[contenteditable]")||el.querySelector(".katex"))continue;
      // Use text nodes, never HTML interpolation. Explicit TeX works in every course.
      const localMath=mathCourse(el.closest("[data-math-context]")?.dataset.mathContext);
      if((isMath || localMath) && el.childNodes.length===1 && el.firstChild.nodeType===3){
        const before=el.textContent, after=legacy(before);
        if(before!==after)el.textContent=after;
      }
      if(/\\\(|\\\[|\$\$/.test(el.textContent)){
        window.renderMathInElement(el,{delimiters:[{left:"$$",right:"$$",display:true},{left:"\\[",right:"\\]",display:true},{left:"\\(",right:"\\)",display:false}],throwOnError:false,trust:false,strict:"warn",maxExpand:200,maxSize:20});
      }
    }
  }
  let pending=false;
  function schedule(){if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;run();});}
  document.addEventListener("DOMContentLoaded",()=>{
    const root=document.getElementById("app");
    if(root)new MutationObserver(schedule).observe(root,{childList:true,subtree:true});
    schedule();
  });
  window.addEventListener("load",schedule);
})();
