/* Optional real-browser smoke test. Run after npm install --no-save playwright
 * and npx playwright install chromium. Production site remains dependency-free.
 */
"use strict";
const assert=require("node:assert/strict");
const http=require("node:http");
const fs=require("node:fs");
const path=require("node:path");
const {chromium}=require("playwright");
const root=path.resolve(__dirname,"..");
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,"http://localhost");
  const file=path.resolve(root,"."+decodeURIComponent(url.pathname==="/" ? "/index.html" : url.pathname));
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){
    res.writeHead(404);res.end();return;
  }
  const types={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json"};
  res.setHeader("Content-Type",(types[path.extname(file)]||"application/octet-stream")+"; charset=utf-8");
  fs.createReadStream(file).pipe(res);
});
async function main(){
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
  try{
    const context=await browser.newContext();
    const page=await context.newPage();
    const errors=[];
    page.on("pageerror",e=>errors.push(String(e)));
    page.on("dialog",d=>d.accept());
    const url="http://127.0.0.1:"+server.address().port;
    await page.goto(url);
    await page.locator("#lab-catalog").waitFor();
    await page.locator('#lab-catalog a[href="#/day01"]').click();
    await page.locator(".task").first().waitFor();
    await page.locator("a.back").click();
    await page.locator("#lab-catalog").waitFor();
    const importFile=async filename=>{
      await page.locator("#course-json-input").fill(fs.readFileSync(path.join(root,"examples",filename),"utf8"));
      await page.locator('[data-action="course-import"]').click();
      await page.locator("#course-import-status").filter({hasText:"已添加"}).waitFor();
    };
    await importFile("spanish-a1-day01.json");
    await importFile("spanish-a1-week01-exam.json");
    await page.locator("#lab-language").selectOption("es-ES");
    assert.equal(await page.locator('#lab-catalog a[href="#/day01"]').count(),0);
    await page.locator('#lab-catalog a[href="#/custom-spanish-a1-day01"]').click();
    await page.locator("#answer-g1").fill("Buenos días");
    await page.locator("#answer-s1").fill("soy");
    assert(await page.locator(".lab-study-notes").count()>0);
    assert(await page.locator('#task-p3 [data-lab="speak"]').count()>0);
    assert(await page.locator('#task-c2 [data-lab="mic"]').count()>0);
    await page.locator('[data-action="submit"]').click();
    await page.locator("#task-g1 .review-box").waitFor();
    assert.match(await page.locator("#task-g1 .review-box").innerText(),/✓ 正确/);
    await page.reload();
    assert.equal(await page.locator("#answer-g1").inputValue(),"Buenos días");
    await page.locator("a.back").click();
    await page.locator("#lab-review").waitFor();
    await page.locator('[data-lab="review-mode"][data-value="wrong"]').click();
    await page.locator("#lab-review details summary").first().click();
    await page.locator('#lab-review details[open] [data-lab="rate"][data-value="known"]').first().click();
    const key="writelab.languageLab.v1";
    assert(await page.evaluate(k=>Object.keys(JSON.parse(localStorage.getItem(k)).reviews).length>0,key));
    await page.locator('[data-lab="exam-course"][data-id="custom-spanish-a1-week01-exam"]').click();
    await page.locator("#lab-exam-q1").fill("eres");
    await page.locator("#lab-exam-q2").fill("Gracias");
    assert.equal(await page.locator("#lab-exams .review-box").count(),0);
    await page.reload();
    await page.locator('[data-lab="exam-open"]').first().click();
    assert.equal(await page.locator("#lab-exam-q1").inputValue(),"eres");
    assert.equal(await page.locator("#lab-exams .review-box").count(),0);
    await page.locator('[data-lab="exam-submit"]').click();
    await page.locator("#lab-exams .review-box").first().waitFor();
    assert.match(await page.locator("#lab-exams .review-box").first().innerText(),/✓ 正确/);
    await page.locator('[data-lab="exam-close"]').click();
    // Use a generated final exam and force an elapsed deadline to exercise resume.
    await page.locator("#lab-exam-program").selectOption("spanish-a1");
    await page.locator("#lab-exam-mode").selectOption("final");
    await page.locator("#lab-exam-count").fill("2");
    await page.locator('[data-lab="exam-start"]').click();
    await page.locator("#lab-clock").waitFor();
    await page.evaluate(k=>{
      const s=JSON.parse(localStorage.getItem(k)),e=s.exams.find(x=>x.finished===null);
      e.started=Date.now()-120000;e.deadline=Date.now()-1000;
      localStorage.setItem(k,JSON.stringify(s));
    },key);
    await page.reload();
    await page.locator("#lab-exams").waitFor();
    assert(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).exams.every(e=>e.finished!==null),key));
    const original=await page.evaluate(()=>JSON.parse(localStorage.getItem("writelab.progress.v1.custom-spanish-a1-day01")).answers);
    assert.equal(original.g1,"Buenos días");
    assert.equal(original.s1,"soy");
    // Reproduce the actual calculus Daily Mock 02 questions from the legacy bank.
    // Use locally installed KaTeX in CI so a CDN outage cannot mask a regression.
    const mathContext=await browser.newContext();
    try{
      await mathContext.route("https://cdn.jsdelivr.net/npm/katex@0.16.22/dist/**",async route=>{
        const rel=new URL(route.request().url()).pathname.split("/dist/")[1];
        const dir=path.join(root,"node_modules","katex","dist");
        const file=path.resolve(dir,rel);
        if(!file.startsWith(dir+path.sep)||!fs.existsSync(file)){await route.abort();return;}
        await route.fulfill({path:file,headers:{"access-control-allow-origin":"*"}});
      });
      const mathPage=await mathContext.newPage();
      mathPage.on("pageerror",e=>errors.push(String(e)));
      mathPage.on("dialog",d=>d.accept());
      await mathPage.goto(url);
      await mathPage.locator("#lab-catalog").waitFor();
      const prompts=[
        "设 f(x)=x/(1+x)，求 f(f(x)) 及定义域。",
        "讨论 ∫[1,+∞] dx/x^(2) 的敛散性；若收敛求值。",
        "求 f(x)=(x²−x)/(|x|(x²−1)) 的间断点并分类。",
        "计算定积分 ∫[0,1] (x*exp(2*x)) dx。"
      ];
      const course={format:"writelab-course",version:2,id:"calculus-mixed-day02",title:"Daily Mock 02",subject:"微积分 AⅠ",language:"und",program:"calculus-final-2026",sections:[{id:"practice",title:"综合题",minutes:90,tasks:prompts.map((prompt,i)=>({id:"q"+(i+3),type:"write",prompt,answer:"测试参考答案"}))}]};
      await mathPage.locator("#course-json-input").fill(JSON.stringify(course));
      await mathPage.locator('[data-action="course-import"]').click();
      await mathPage.locator('#lab-catalog a[href="#/custom-calculus-mixed-day02"]').click();
      await mathPage.locator('#app[data-math-renderer="20261211-4"][data-math-renderer-status="ready"]').waitFor();
      for(let i=3;i<=6;i++)await mathPage.locator("#task-q"+i+" .task-prompt .katex").first().waitFor();
      // Validate the complete rendered expression, not merely the presence of KaTeX.
      const expressions=await mathPage.locator(".task-prompt .katex annotation[encoding='application/x-tex']").allTextContents();
      assert(expressions.some(x=>x.includes("\\frac{x}{1+x}")));
      assert(expressions.some(x=>x.includes("\\int_{1}^{+\\infty}\\frac{\\mathrm dx}{x^{2}}")));
      assert(expressions.some(x=>x.includes("\\frac{x^2-x}{|x|(x^2-1)}")));
      assert(expressions.some(x=>x.includes("xe^{2x}")));
      assert(!(await mathPage.locator("#task-q4 .task-prompt").innerText()).includes("/x^(2)"));
      await mathPage.locator("#answer-q3").fill("preserved draft");
      await mathPage.reload();
      await mathPage.locator("#task-q3 .katex").first().waitFor();
      assert.equal(await mathPage.locator("#answer-q3").inputValue(),"preserved draft");
      const stored=await mathPage.evaluate(()=>localStorage.getItem("writelab.customCourses.v1"));
      assert(stored.includes("dx/x^(2)"),"original course JSON must remain intact");
    }finally{await mathContext.close();}
    assert.deepEqual(errors,[]);
    console.log("Browser smoke passed: legacy navigation, import, filter, notes, speech controls, grading, review, exam resume/expiry and independent answers.");
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
