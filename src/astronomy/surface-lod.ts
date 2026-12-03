export const surfaceSegments=[[24,16],[48,32],[96,64],[192,128]] as const;
export function surfaceLod(pixels:number,current:number,quality:string){
 const cap=quality==='eco'?2:3;
 let level=Math.max(0,Math.min(cap,current));
 const thresholds=[40,140,420];
 while(level<cap&&pixels>thresholds[level]*1.15)level++;
 while(level>0&&pixels<thresholds[level-1]*.85)level--;
 return level;
}
