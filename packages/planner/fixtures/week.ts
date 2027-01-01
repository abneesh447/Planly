import type {MetricEvent} from "../src/index.ts";

// Monday to Sunday. A session keeps its ID when it moves or spans two days.
const french={sessionId:"fr",title:"French vocabulary"};
const music={sessionId:"piano",title:"Piano practice"};
const reading={sessionId:"book",title:"Read chapter three"};
const history={sessionId:"essay",title:"History essay"};
const map={sessionId:"map",title:"Geography worksheet"};
export const start="2027-01-04";
export const weekEvents:MetricEvent[]=[
  {date:start,id:"f1",kind:"forecast",goalId:"course",finish:"2027-01-10"},
  {date:start,id:"p1",kind:"plan",...french,minutes:20},
  {date:start,id:"p2",kind:"plan",...music,minutes:30},
  {date:start,id:"d1",kind:"done",...french,minutes:25,comparison:{planned:20,actual:25}},
  {date:start,id:"s1",kind:"skip",...music},
  {date:"2027-01-05",id:"p3",kind:"plan",...music,minutes:30},
  {date:"2027-01-05",id:"a1",kind:"partial",...music,minutes:10},
  {date:"2027-01-05",id:"s2",kind:"skip",...music},
  {date:"2027-01-05",id:"r1",kind:"review",topic:"French",rating:"missed"},
  // Wednesday is a missed day.
  {date:"2027-01-06",id:"p4",kind:"plan",...reading,minutes:40},
  {date:"2027-01-07",id:"d2",kind:"done",...music,minutes:15,comparison:{planned:30,actual:25}},
  {date:"2027-01-07",id:"r2",kind:"review",topic:"French",rating:"got"},
  {date:"2027-01-08",id:"p5",kind:"plan",...history,minutes:45},
  {date:"2027-01-08",id:"s3",kind:"skip",...history},
  {date:"2027-01-08",id:"p6",kind:"plan",...map,minutes:15},
  {date:"2027-01-08",id:"d3",kind:"done",...map,minutes:null},
  {date:"2027-01-09",id:"r3",kind:"review",topic:"Geography",rating:"partial"},
  {date:"2027-01-10",id:"r4",kind:"review",topic:"French",rating:"got"},
  {date:"2027-01-10",id:"f2",kind:"forecast",goalId:"course",finish:"2027-01-12"}
];
