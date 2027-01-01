import {parse} from "csv-parse/browser/esm/sync";
import type {Difficulty} from "./cards.ts";

export type Row={
  key:string; question:string; answer:string; topic:string;
  difficulty:Difficulty; minutes:number; completed:boolean;
};
export type Sheet={name:string; rows:Row[]};
export const template=`Question,Answer,Topic,Difficulty,Minutes,Completed,ID
What is the capital of Kenya?,Nairobi,Geography,Easy,2,Yes,geo-1
"Translate ""good morning"" into French",Bonjour,French,Easy,3,No,fr-1
Summarise chapter 4,Compare your summary with the chapter outline,Reading,Medium,15,No,read-1`;

import {normalize} from "./sheets.ts";

const aliases=new Map([
  ["question","question"],["task","question"],["prompt","question"],["problem","question"],["title","question"],
  ["answer","answer"],["solution","answer"],["notes","answer"],
  ["topic","topic"],["subject","topic"],["category","topic"],
  ["status","completed"],["completed","completed"],["done","completed"],["studied","completed"],
  ["minutes","minutes"],["difficulty","difficulty"],["id","id"]
]);
export const headers=["question","answer","topic","difficulty","minutes","completed","id"];

export function readText(input:string):string[][]{
  if(!input.trim())throw new Error("Paste or upload a sheet with a header row.");
  if(input.length>1000000)throw new Error("Choose a smaller sheet (up to 1 MB).");
  const head=input.split(/\r?\n/,1)[0]!;
  const delimiter=head.includes("\t")?"\t":head.includes(";")&&!head.includes(",")?";":",";
  try{
    return parse(input,{delimiter,bom:true,trim:true,relax_column_count:true,max_record_size:16000});
  }catch(error){
    const line=(error as {lines?:number}).lines;
    throw new Error("Check quotes and field length"+(line?" near line "+line:"")+".");
  }
}

export function validateSheet(name:string,table:string[][]){
  const errors:string[]=[];
  const ignored:string[]=[];
  const rows:Row[]=[];
  const seen=new Map<string,number>();
  if(!name.trim()||name.trim().length>90)errors.push("Enter a sheet name of 1–90 characters.");
  if(table.length>1001)throw new Error("Import up to 1,000 rows at a time.");
  const columns=(table[0]??[]).map(title=>{
    const field=aliases.get(normalize(title));
    if(!field&&title.trim())ignored.push(title);
    return field;
  });
  if(!columns.includes("question"))errors.push("Use Question, Task, Prompt, Problem or Title as a header.");
  for(const field of headers){
    if(columns.filter(c=>c===field).length>1)errors.push("Duplicate column for "+field+".");
  }
  for(const [i,row] of table.entries()){
    if(!i||row.every(c=>!c.trim()))continue;
    const fail=(msg:string)=>errors.push("Row "+(i+1)+" · "+msg);
    if(row.length>columns.length)fail("More cells than column headers.");
    const value=(key:string)=>row[columns.indexOf(key)]?.trim()??"";
    const question=value("question"),answer=value("answer"),topic=value("topic")||"General";
    const difficulty=(["Easy","Medium","Hard"] as const).find(d=>normalize(d)===(normalize(value("difficulty"))||"medium"));
    const raw=value("minutes")||"5";
    const minutes=Number(raw);
    const status=normalize(value("completed"));
    const completed=["yes","true","1","done","complete","completed","studied","solved","accepted","✓"].includes(status);
    if(!completed&&!["","no","false","0","pending","to do","todo","in progress","not started","unsolved"].includes(status))
      fail("Use Yes or No for Completed.");
    if(!question||question.length>1500)fail("Question or task must be 1–1,500 characters.");
    if(answer.length>4000||topic.length>90||value("id").length>200)fail("Answer, topic or ID is too long.");
    if(!difficulty)fail("Difficulty must be Easy, Medium or Hard.");
    if(!/^\d+$/.test(raw)||minutes<1||minutes>120)fail("Minutes must be a whole number from 1 to 120.");
    const key=value("id")?"id:"+value("id"):"text:"+normalize(question);
    if(seen.has(key))fail("Duplicate of row "+seen.get(key)+". Give distinct items unique IDs.");
    else seen.set(key,i+1);
    rows.push({key,question,answer,topic,difficulty:difficulty??"Medium",minutes,completed});
  }
  if(!rows.length)errors.push("Add at least one item.");
  return {sheet:{name:name.trim(),rows},errors,ignored};
}
