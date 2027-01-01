export type Clock = {start:number|null; left:number};
export function remaining(clock:Clock,now:number){
  return Math.max(0,clock.left-(clock.start===null?0:Math.max(0,now-clock.start)));
}
export function display(ms:number){
  const seconds=Math.ceil(ms/1000);
  return String(Math.floor(seconds/60)).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0");
}
