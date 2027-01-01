import {useEffect,useState} from "react";
import {remaining,display,type Clock} from "../../lib/timer.ts";

export default function Timer({minutes,storageKey}:{minutes:number;storageKey:string}){
  const [now,setNow]=useState(()=>Date.now());
  const [clock,setClock]=useState<Clock>(()=>{
    const value=sessionStorage.getItem(storageKey);
    return value?JSON.parse(value):{start:now,left:minutes*60000};
  });
  const left=remaining(clock,now);
  useEffect(()=>{
    sessionStorage.setItem(storageKey,JSON.stringify(clock));
    if(clock.start===null||left===0)return;
    const id=setInterval(()=>setNow(Date.now()),500);
    return ()=>clearInterval(id);
  },[clock,storageKey,left===0]);
  function toggle(){
    const time=Date.now();
    setNow(time);
    setClock({start:clock.start===null?time:null,left:remaining(clock,time)});
  }
  return <div className="actions">
    <strong role="timer">{display(left)}</strong>
    {left>0?<button onClick={toggle}>{clock.start===null?"Resume":"Pause"}</button>:<strong>Time’s up. Record your progress.</strong>}
    <button onClick={()=>setClock({start:null,left:minutes*60000})}>Reset</button>
  </div>;
}
