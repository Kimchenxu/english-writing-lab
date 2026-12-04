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
    return s.replace(/(?<![\w])(?:A|B|P|Q|G|I|X)=\[((?:[+-]?\d+(?:\/\d+)?\s*,?\s*)+(?:;\s*(?:[+-]?\d+(?:\/\d+)?\s*,?\s*)+)+)\]/g,(all, body)=>{
      const rows=body.split(";").map(r=>r.trim().split(/\s*,\s*|\s+/).filter(Boolean));
      if (!rows.every(r=>r.length===rows[0].length && r.length>1)) return all;
      return wrap(all[0]+"=\\begin{pmatrix}"+rows.map(r=>r.join("&")).join("\\\\")+"\\end{pmatrix}");
    }).replace(/∫\s*\[([^,\]]+),([^\]]+)\]\s*([^。\n，；]+?)\s*d([a-z])\b/g,(all,a,b,body,v)=>{
      // Only a restricted grammar of simple integrands; leave uncertain text alone.
      if(!/^[\w\s()+.,−\-π∞²³⁴⁵]+$/.test(body))return all;
      const tex=t=>t.trim().replace(/π|\bpi\b/g,"\\pi ").replace(/∞/g,"\\infty ").replace(/\b(sin|cos|tan|ln|exp)\b/g,"\\$1 ").replace(/−/g,"-").replace(/([²³⁴⁵])/g,c=>"^{"+("²³⁴⁵".indexOf(c)+2)+"}").replace(/\^\((\d+\/\d+)\)/g,"^{$1}").replace(/\*/g,"\\cdot ");
      const frac=body.match(/^1\/\[(.+)\]$/);
      return wrap("\\int_{"+tex(a)+"}^{"+tex(b)+"} "+(frac?"\\frac{1}{"+tex(frac[1])+"}":tex(body))+"\\,d"+v);
    });
  }
  function run() {
    if (typeof window.renderMathInElement !== "function") return;
    const root=document.getElementById("app");
    if(!root)return;
    const isMath=mathCourse(root.querySelector(".lesson-hero")?.textContent) ||
      mathCourse(typeof store!=="undefined" ? store.current?.subject : "");
    for(const el of root.querySelectorAll(fields)){
      if(el.closest("textarea,code,pre,[contenteditable]")||el.querySelector(".katex"))continue;
      // Use text nodes, never HTML interpolation. Explicit TeX works in every course.
      if(isMath && el.childNodes.length===1 && el.firstChild.nodeType===3){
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
