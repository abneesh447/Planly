import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const origin = process.env.PLANLY_URL || "http://127.0.0.1:3113";
assert.equal(new URL(origin).hostname, "127.0.0.1");
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
try {
  for (const width of [390, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 844 } });
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    const button = name => page.getByRole("button", { name, exact: true }).click();
    const field = name => page.getByLabel(name, { exact: true });
    const select = name => page.getByRole('combobox', { name, exact: true });
    const wait = text => page.getByText(text, { exact: true }).first().waitFor();
    const fits = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const connect = async key => {
      await field("Development key").fill(key);
      await button("Connect");
      await wait("Add goal");
    };
    const title = "Weekly arrays " + Date.now();
    const card = name => page.getByRole("region", { name, exact: true });
    await page.goto(origin + "/goals");
    await connect(process.env.PLANLY_DEMO_KEY);
    await button("Add goal");
    await field("Goal title").fill(title);
    await select("Goal type").selectOption("recurring");
    await select("Repeat each").selectOption("week");
    await field("Deadline (optional)").fill("2028-02-29");
    await fits();
    await button("Save goal");
    await wait("Goal saved");
    await page.reload();
    await card(title).getByRole("button", {name: "Edit"}).click();
    assert.equal(await select("Repeat each").inputValue(), "week");
    const edited = title + " edited";
    await field("Goal title").fill(edited);
    await button("Save goal");
    await card(edited).getByRole("button", {name: "Archive"}).click();
    await wait("Goal archived");
    await page.locator("summary").click();
    await card(edited).getByRole("button", {name: "Restore"}).click();
    await wait("Goal restored");
    await page.getByRole("link", {name: "Profile", exact: true}).click();
    await field("Daily default").fill("55");
    await field("Weekends").fill("95");
    await field("Time zone").fill("Asia/Kolkata");
    await select("Study day starts at").selectOption("3");
    while (await page.getByRole("button", {name:"Remove"}).count()) {
      await page.getByRole("button", {name:"Remove"}).first().click();
    }
    await button("Set custom hours");
    await field("Custom date").fill("2028-02-01");
    await field("Available minutes").fill("15");
    await button("Add day off");
    await field("Day off").fill("2028-02-01");
    await button("Save availability");
    await wait("Each date can have one exception or one day off");
    await field("Day off").fill("2028-02-02");
    await button("Save availability");
    await wait("Availability saved");
    await page.reload();
    assert.equal(await field("Day off").inputValue(), "2028-02-02");
    assert.equal(await field("Available minutes").inputValue(), "15");
    assert.equal(await select("Study day starts at").inputValue(), "3");
    await fits();
    await button("Disconnect");
    await page.getByRole("link", {name: "Goals", exact: true}).click();
    await connect(process.env.PLANLY_SECOND_KEY);
    await wait("No active goals");
    assert.equal(await card(edited).count(), 0);
    assert.deepEqual(errors, []);
    console.log(width + "px goals, availability and account switching passed");
    await page.close();
  }
} finally { await browser.close(); }
