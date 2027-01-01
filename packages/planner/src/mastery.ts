import type {Rating} from "./revision.ts";

export type Attempt={topic:string;date:string;rating:Rating};
export type Mastery={
  topic:string;attempts:number;correct:number;accuracy:number|null;
  status:"Not enough data"|"Strong"|"Improving"|"Shaky";
};

// Scheduled attempts only. A partially recalled answer still needs practice.
export function topicMastery(topics:readonly string[],attempts:readonly Attempt[]):Mastery[]{
  const rows=new Map<string,Mastery>();
  function rowFor(topic:string){
    const key=topic.trim().toLowerCase();
    let row=rows.get(key);
    if(!row){
      row={topic:topic.trim(),attempts:0,correct:0,accuracy:null,status:"Not enough data"};
      rows.set(key,row);
    }
    return row;
  }
  topics.forEach(rowFor);
  for(const attempt of attempts){
    const row=rowFor(attempt.topic);
    row.attempts++;
    if(attempt.rating==="got")row.correct++;
  }
  for(const row of rows.values()){
    if(!row.attempts)continue;
    const score=row.correct/row.attempts;
    row.accuracy=Math.round(score*100);
    if(row.attempts>=5)row.status=score>=0.8?"Strong":score>=0.5?"Improving":"Shaky";
  }
  return [...rows.values()].sort((a,b)=>a.topic.localeCompare(b.topic));
}
