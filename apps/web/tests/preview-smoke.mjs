import assert from "node:assert/strict";
import {chromium} from "playwright-core";
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||"C:/Program Files/Google/Chrome/Application/chrome.exe",headless:true});
const url=(process.env.PLANLY_URL||"http://127.0.0.1:3113")+"/today";
try{
  for(const width of [390,1280]){
    const context=await browser.newContext({viewport:{width,height:844},timezoneId:"Asia/Kolkata"});
    const page=await context.newPage();
    page.setDefaultTimeout(5000);
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    const storage=()=>page.evaluate(()=>({...localStorage}));
    const click=name=>page.getByRole("button",{name,exact:true}).click();
    const wait=s=>page.getByText(s,{exact:false}).first().waitFor();
    const request=async text=>{
      await page.getByLabel("What if my plans change?").fill(text);
      await click("Preview request");
    };
    await page.goto(url);
    await wait("Two Sum II");
    const before=await storage();
    await request("30 minutes today and tomorrow off");
    await page.getByRole("region",{name:"Schedule"}).getByRole("alert").waitFor();
    assert.deepEqual(await storage(),before);
    for(const text of ["I only have 30 minutes today","Take the next four days off","Pause Two Sum II for 2 days","Extend my deadline by 2 days"]){
      await request(text);
      await wait("Review changes");
      if(text.startsWith("I only"))await wait("45 min moved");
      if(text.startsWith("Pause"))await wait("resumes from");
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      assert.deepEqual(await storage(),before);
      await click("Cancel");
      assert.deepEqual(await storage(),before);
    }
    await request("30 minutes today");
    await click("Confirm changes");
    await wait("Plan updated.");
    await page.reload();
    await wait("30 min left");
    await request("Take tomorrow off");
    await wait("Review changes");
    const other=await context.newPage();
    await other.goto(url);
    await other.getByRole("button",{name:"Done",exact:true}).click();
    await other.getByText("7 / 10 complete",{exact:false}).waitFor();
    const changed=await storage();
    await click("Confirm changes");
    await wait("Plan changed.");
    assert.deepEqual(await storage(),changed);
    assert.deepEqual(errors,[]);
    console.log(width+"px preview, cancel, persist and stale confirmation passed");
    await context.close();
  }
}finally{await browser.close()}
