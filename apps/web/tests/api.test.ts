import {createServer} from "node:http";
import test from "node:test";
import assert from "node:assert/strict";
import {remote} from "../lib/api.ts";
import {demo} from "../lib/model.ts";
import {practice,record} from "../lib/cards.ts";
import {preview} from "../lib/recovery.ts";
import {apply} from "../lib/actions.ts";

test("HTTP adapter uses all eleven proposed routes and propagates server errors",async()=>{
  const date="2027-01-01";
  const day=demo(date), cards=practice(date);
  const seen:string[]=[];
  const server=createServer(async(req,res)=>{
    let raw="";
    for await(const chunk of req)raw+=chunk;
    const body=raw?JSON.parse(raw):null;
    const route=req.method+" "+req.url;
    seen.push(route);
    res.setHeader("Content-Type","application/json");
    if(route==="GET /plan/today")return res.end(JSON.stringify({day,reviewed:0}));
    if(route==="GET /reviews/due")return res.end(JSON.stringify({date,cards}));
    if(route==="POST /sheets/import"&&body.sheet.name==="School")return res.end(JSON.stringify({date,cards}));
    if(route==="POST /sheets/plan"&&body.id==="geo")return res.end(JSON.stringify({date,cards}));
    if(route==="POST /sheets/complete"&&body.id==="geo")return res.end(JSON.stringify({date,cards}));
    if(route==="POST /reviews/cards")return res.end(JSON.stringify({date,cards:[...cards,body.card]}));
    if(route==="POST /reviews/rule")return res.end(JSON.stringify({date,cards,rule:body.rule}));
    if(route==="POST /tasks/pairs/events"&&body.eventId==="a"&&body.studyDate===date)
      return res.end(JSON.stringify({day:apply(day,"pairs",body),reviewed:0}));
    if(route==="POST /reviews/lower/attempts"&&body.eventId==="b"&&body.studyDate===date)
      return res.end(JSON.stringify(record(cards[0]!,date,body.rating)));
    if(route==="POST /plan/preview"&&body.studyDate===date)
      return res.end(JSON.stringify({...preview(day,0,body.change),token:"v1"}));
    if(route==="POST /plan/confirm"&&body.token==="v1"&&body.eventId==="confirmed")
      return res.end(JSON.stringify({day:{...day,budget:40},reviewed:0}));
    res.writeHead(409).end();
  });
  await new Promise<void>(resolve=>server.listen(0,"127.0.0.1",resolve));
  try{
    const address=server.address();
    assert.ok(address && typeof address!=="string");
    const client=remote("http://127.0.0.1:"+address.port);
    assert.deepEqual((await client.today()).day,day);
    assert.equal((await client.reviews()).cards.length,2);
    assert.equal((await client.task(day,"pairs",{kind:"done"},"a")).day.completed,7);
    assert.equal((await client.attempt(cards[0]!,date,"missed","b")).due,"2027-01-02");
    await assert.rejects(client.task(day,"changed",{kind:"done"},"c"),/409/);
    const draft=await client.preview(day,{kind:"hours",date,minutes:40});
    assert.equal(draft.before.budget,90);
    assert.equal(draft.after.budget,40);
    assert.equal((await client.confirm(draft,"confirmed")).day.budget,40);
    await assert.rejects(client.confirm({...draft,token:"obsolete"},"old"),/409/);
    const rule={start:date,topic:"French",source:"Unit 4",every:7,limit:3,difficulty:"Easy"};
    assert.deepEqual((await client.saveRule(rule)).rule,rule);
    const card={...cards[0]!,id:"workbook",topic:"French",question:"Livre?",answer:"Book"};
    assert.deepEqual((await client.saveCard(card)).cards.at(-1),card);
    const sheet={name:"School",rows:[{key:"id:geo",question:"Capital of Kenya?",answer:"Nairobi",
      topic:"Geography",difficulty:"Easy" as const,minutes:5,completed:false}]};
    assert.equal((await client.importSheet(sheet)).date,date);
    assert.equal((await client.planItem("geo")).date,date);
    assert.equal((await client.completeItem("geo")).date,date);
    assert.equal(seen.length,13);
  }finally{server.close()}
});
