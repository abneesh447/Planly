import {writeFile} from "node:fs/promises";
import assert from "node:assert/strict";
import {chromium} from "playwright-core";

// Synthetic study data only. Each run gets a fresh, isolated browser context.
const url=process.env.PLANLY_URL||"http://127.0.0.1:3113";
const date="2027-02-08";
const day={
  date,budget:95,spent:0,reserved:10,completed:3,total:7,deadline:"2027-02-10",
  goal:"Exam preparation",forecast:"2027-02-09",
  history:Array.from({length:10},(_,i)=>({
    date:new Date(Date.parse(date)-(9-i)*86400000).toISOString().slice(0,10),
    count:[1,0,0,2,1,3,0,1,2,0][i]})),
  sessions:["Practise French verbs","Sketch the water cycle","Read chapter three","Outline the history essay"]
    .map((title,i)=>({id:"sample-"+i,title,date:i===3?"2027-02-09":date,minutes:25,remaining:25,
      reason:i===0?"French workbook · Due Wednesday":"Exam practice",
      hint:"Write down one verb and use it in a sentence."}))
};
const cards=[
  {id:"french",source:"Language notes",topic:"French",question:"How do you say “I’m going to the library” in French?",
    answer:"Je vais à la bibliothèque.",minutes:5,due:date},
  {id:"geography",topic:"Geography",question:"Why do clouds form?",
    answer:"Water vapour cools and condenses into tiny droplets.",minutes:5,due:date}
];
const scenes=[
  ["Today","Keep the first action, time budget and queue easy to scan."],
  ["Blocked task","A smaller retry step appears without losing progress."],
  ["Schedule preview","Keep the date comparison, time cost, confirmation and cancel controls together."],
  ["Deadline at risk","Show the shortfall and actionable recovery choices."],
  ["Recall","Keep the solution hidden until the learner asks for it."],
  ["Answer revealed","Offer all three ratings after revealing the answer."],
  ["Mistake notebook","A missed answer appears here for follow-up practice."],
  ["Queue complete","Keep the next eligible date and return path visible."]
];
const images=scenes.map(()=>[]);
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||"C:/Program Files/Google/Chrome/Application/chrome.exe",headless:true});
try{
  for(const width of [390,1280]){
    const page=await browser.newPage({viewport:{width,height:844},timezoneId:"Asia/Kolkata"});
    page.setDefaultTimeout(6000);
    await page.clock.setFixedTime(new Date("2027-02-08T05:00:00Z"));
    await page.addInitScript(({day,cards})=>{
      if(!localStorage.getItem("planly-cards")){
        localStorage.setItem("planly-cards",JSON.stringify(cards));
        localStorage.setItem("planly-demo-"+day.date,JSON.stringify(day));
      }
    },{day,cards});
    const click=name=>page.getByRole("button",{name,exact:true}).click();
    async function capture(index,expected){
      await page.getByText(expected,{exact:false}).first().waitFor();
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      const bytes=await page.screenshot({fullPage:true,type:"png",animations:"disabled"});
      images[index].push('<img alt="'+scenes[index][0]+' at '+width+' pixels" src="data:image/png;base64,'+bytes.toString("base64")+'">');
    }
    await page.goto(url+"/today");
    await capture(0,"Practise French verbs");
    await click("Stuck");
    await capture(1,"Retry step");
    await page.getByLabel("What if my plans change?").fill("Take the next 3 days off");
    await click("Preview request");
    await capture(2,"Review changes");
    await click("Confirm changes");
    await capture(3,"Plan updated.");
    await page.goto(url+"/revision");
    await capture(4,"going to the library");
    await click("Reveal answer");
    await capture(5,"Je vais");
    await click("Missed it");
    await capture(6,"Retry card");
    await click("Reveal answer");
    await click("Got it");
    await capture(7,"All caught up");
    await page.close();
  }
}finally{await browser.close()}

const html=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Planly · Design handoff</title>
<style>
*{box-sizing:border-box}body{margin:auto;max-width:1460px;font:16px/1.5 system-ui;color:#153d34;background:#f6f7f4;padding:3vw}
header{padding:24px 0}h1{font-size:clamp(28px,4vw,50px);letter-spacing:-1px;line-height:1.1;margin:8px 0}
nav{display:flex;flex-wrap:wrap;gap:8px}a{background:#e1ece4;color:#194337;border-radius:12px;padding:7px 13px;text-decoration:none}
section{border-top:1px solid #b1c7b9;padding:25px 0;margin:24px 0}h2{margin:0}
.views{display:grid;grid-template-columns:1fr 3fr;gap:22px}img{display:block;width:100%;border:1px solid #c7d6cb;margin:10px 0 20px}
@media(max-width:800px){.views{display:block}img{max-width:100%;width:auto}}
</style>
<header id="top"><b>PLANLY / PHASE 8</b><h1>Today and Revision</h1>
<p>Design handoff for Shreyash · 8 states · 390 px and 1280 px · Sample data</p></header>
<nav>${scenes.map(([name],i)=>'<a href="#s'+i+'">'+name+'</a>').join("")}</nav>
${scenes.map(([name,tip],i)=>'<section id="s'+i+'"><h2>'+(i+1)+' · '+name+'</h2><p>'+tip+'</p><div class="views"><div>Phone · 390 px'+images[i][0]+'</div><div>Desktop · 1280 px'+images[i][1]+'</div></div><a href="#top">Back to index</a></section>').join("")}</html>`;
await writeFile("planly-handoff.html",html);
console.log("Captured 16 responsive views in planly-handoff.html");
