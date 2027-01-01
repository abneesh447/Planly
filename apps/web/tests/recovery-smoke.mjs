import assert from "node:assert/strict";
import {chromium} from "playwright-core";
import {demo,shift} from "../lib/model.ts";

const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||"C:/Program Files/Google/Chrome/Application/chrome.exe",headless:true});
const url=(process.env.PLANLY_URL||"http://127.0.0.1:3113")+"/today";
const thursday="2027-01-07";
const wednesday=shift(thursday,-1);
function fixture(minutes){
  const day=demo(wednesday);
  return {...day,completed:10,total:20,budget:minutes,reserved:0,deadline:shift(thursday,1),
    sessions:Array.from({length:10},(_,i)=>({...day.sessions[0],id:String(i),
      title:"Problem "+(i+1),minutes:10,remaining:10,date:wednesday}))};
}
async function scenario(width,mode){
  const page=await browser.newPage({viewport:{width,height:844},timezoneId:"Asia/Kolkata"});
  page.setDefaultTimeout(5000);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.clock.setFixedTime(new Date("2027-01-07T05:00:00Z"));
  await page.addInitScript(({day,key})=>{
    if(!localStorage.getItem(key)){
      localStorage.setItem(key,JSON.stringify(day));
      localStorage.setItem("planly-cards","[]");
    }
  },{day:fixture(mode==="full"?50:40),key:"planly-demo-"+wednesday});
  const text=s=>page.getByText(s,{exact:false}).first().waitFor();
  const button=name=>page.getByRole("button",{name,exact:true}).click();
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("planly-demo-2027-01-07")));
  const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.goto(url);
  await text("10 / 20 complete");
  const original=await saved();
  if(mode==="full"){
    assert.equal(original.sessions.filter(s=>s.date===thursday).length,5);
    assert.equal(original.sessions.filter(s=>s.date==="2027-01-08").length,5);
    await page.getByText("Change hours or mark leave").click();
    await button("Preview day off");
    await text("Review changes");
    await fit();
    await button("Cancel");
    assert.deepEqual(await saved(),original);
    await page.getByText("Change hours or mark leave").click();
    await button("Preview day off");
    await button("Confirm changes");
    await text("Plan updated.");
    for(let i=0;i<2;i++){
      await page.reload();
      await text("10 / 20 complete");
      const day=await saved();
      assert.equal(day.budget,0);
      assert.equal(day.completed,10);
      assert.ok(day.sessions.every(t=>t.date!==thursday));
    }
  }else{
    await text("20 min short");
    assert.equal(original.shortfall,20);
    await page.getByRole("button",{name:mode==="hours"?/^Add 20 min/:mode==="extend"?/^Extend deadline/:/^Defer 2/}).click();
    await text("Review changes");
    await fit();
    assert.deepEqual(await saved(),original);
    await button("Confirm changes");
    await text("Plan updated.");
    await page.reload();
    await text("On track");
    const day=await saved();
    assert.equal(day.shortfall,0);
    assert.equal(day.completed,10);
    assert.equal(day.total,mode==="reduce"?18:20);
    assert.equal(day.deadline,mode==="extend"?"2027-01-09":"2027-01-08");
  }
  await fit();
  assert.deepEqual(errors,[]);
  console.log(width,mode,"passed");
  await page.close();
}
async function overnight(){
  const page=await browser.newPage({viewport:{width:390,height:844},timezoneId:"Asia/Kolkata"});
  page.setDefaultTimeout(5000);
  const button=name=>page.getByRole("button",{name,exact:true}).click();
  await page.clock.setFixedTime(new Date("2027-01-06T22:29:00Z")); // 03:59 local
  await page.goto(url);
  await button("Done");
  await page.getByText("7 / 10 complete").waitFor();
  await button("Partial");
  await page.getByLabel("Minutes completed").fill("7");
  await button("Save");
  await page.getByText(/13 min ·/).waitFor();
  await page.clock.setFixedTime(new Date("2027-01-07T22:30:00Z")); // 04:00, one missed day
  await page.reload();
  await page.getByText("7 / 10 complete").waitFor();
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("planly-demo-2027-01-08")));
  const next=await read();
  assert.equal(next.sessions.find(s=>s.id==="bounds").remaining,13);
  assert.equal(next.sessions.find(s=>s.id==="pairs").remaining,0);
  assert.equal(next.spent,0);
  assert.equal(next.history.at(-3).count,1);
  assert.equal(next.history.at(-2).count,0);
  await page.reload();
  await page.getByText("7 / 10 complete").waitFor();
  assert.deepEqual(await read(),next);
  await page.close();
  console.log("Late night, partial completion and missed day passed");
}
try{
  await overnight();
  for(const mode of ["full","hours","extend","reduce"])await scenario(mode==="extend"?1280:390,mode);
}finally{await browser.close()}
