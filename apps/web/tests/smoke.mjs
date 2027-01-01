import assert from "node:assert/strict";
import {chromium} from "playwright-core";
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||"C:/Program Files/Google/Chrome/Application/chrome.exe",headless:true});
try{
  for(const width of [390,1280]){
    const page=await browser.newPage({viewport:{width,height:844}});
    page.setDefaultTimeout(5000);
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    const button=name=>page.getByRole("button",{name,exact:true}).click();
    const check=async str=>page.getByText(str,{exact:false}).first().waitFor();
    const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.goto((process.env.PLANLY_URL||"http://127.0.0.1:3113")+"/today");
    await check("Two Sum II");
    await fits();
    await button("Start");await button("Pause");
    await page.reload();await button("Resume");await button("Reset");
    await button("Partial");await page.getByLabel("Minutes completed").fill("10");
    await button("Save");await check("15 min ·");
    await button("Stuck");await check("Retry step");
    await button("Done");await check("7 / 10 complete");
    await page.reload();await check("1 completed today");
    await button("Swap");await button("Save");
    await page.locator("h2").getByText("Merge sorted arrays").waitFor();
    await button("Move");await button("Save");
    await button("Skip");await check("Tomorrow");
    await page.getByRole("link",{name:"Revision"}).first().click();
    await check("Binary search");
    assert.equal(await page.getByText("When the middle value",{exact:false}).count(),0);
    await button("Reveal answer");await check("When the middle value");
    await fits();
    await button("Missed it");await check("Next review");
    await button("Reveal answer");await button("Got it");await check("All caught up");
    await page.getByRole("link",{name:"Today",exact:true}).click();
    await check("10 min done");await fits();
    assert.deepEqual(errors,[]);
    console.log(width+"px passed");
    await page.close();
  }
}finally{await browser.close()}
