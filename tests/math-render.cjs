"use strict";
// Regression tests for legacy notation. Run: node tests/math-render.cjs
const assert = require("node:assert/strict");
const {legacy} = require("../assets/math-render.js");
const cases = [
  [
    "设 f(x)=x/(1+x)，求 f(f(x)) 及定义域。",
    "设 \\(f(x)=\\frac{x}{1+x}\\)，求 \\(f(f(x))\\) 及定义域。"
  ],
  [
    "讨论 ∫[1,+∞] dx/x^(2) 的敛散性；若收敛求值。",
    "讨论 \\(\\displaystyle\\int_{1}^{+\\infty}\\frac{\\mathrm dx}{x^{2}}\\) 的敛散性；若收敛求值。"
  ],
  [
    "求 f(x)=(x²−x)/(|x|(x²−1)) 的间断点并分类。",
    "求 \\(f(x)=\\frac{x^2-x}{|x|(x^2-1)}\\) 的间断点并分类。"
  ],
  [
    "计算定积分 ∫[0,1] (x*exp(2*x)) dx。",
    "计算定积分 \\(\\displaystyle\\int_{0}^{1}xe^{2x}\\,\\mathrm dx\\)。"
  ],
  [
    "讨论 ∫[0,1] x^(-1/2) dx。",
    "讨论 \\(\\displaystyle\\int_{0}^{1}x^{-\\frac{1}{2}}\\,\\mathrm dx\\)。"
  ],
  [
    "判别 ∫[e,∞] dx/[x(ln x)^(7/4)]。",
    "判别 \\(\\displaystyle\\int_{e}^{\\infty}\\frac{\\mathrm dx}{x(\\ln x)^{\\frac{7}{4}}}\\)。"
  ],
  [
    "A=[1, 2/3; -4, 5]，b=[1;2]。",
    "A=\\(\\begin{pmatrix}1&\\frac{2}{3}\\\\-4&5\\end{pmatrix}\\)，b=\\(\\begin{pmatrix}1\\\\2\\end{pmatrix}\\)。"
  ],
  [
    "讨论 ∫[1,+∞] dx/unknown(x) 的收敛性。",
    "讨论 ∫[1,+∞] dx/unknown(x) 的收敛性。"
  ],
  [
    "讨论 ∫[1,+∞] dx/x^(2)+1。",
    "讨论 ∫[1,+∞] dx/x^(2)+1。"
  ],
  [
    "区间 [1,2]",
    "区间 [1,2]"
  ],
  [
    "A=[1,2;3]",
    "A=[1,2;3]"
  ],
  [
    "普通文本",
    "普通文本"
  ],
  [
    "\\(x^2\\)",
    "\\(x^2\\)"
  ]
];
for (const [input, expected] of cases) {
  assert.equal(legacy(input), expected, input);
  // Explicit TeX stays unchanged when a DOM render is triggered again.
  assert.equal(legacy(expected), expected, "idempotence: "+input);
}
console.log("math rendering: "+cases.length+" cases passed");
