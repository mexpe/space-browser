type Link={first:number;second:number};
export type Organization={id:number;members:number[]};

export class Organizations{
 private groups:Organization[]=[];
 private membership=new Map<number,number>();
 private nextId=0;
 formed=0;
 dissolved=0;

 review(links:Link[]){
  const adjacency=new Map<number,Set<number>>();
  for(const {first,second} of links){
   const neighbors=adjacency.get(first)??new Set<number>();
   neighbors.add(second);
   adjacency.set(first,neighbors);
   const other=adjacency.get(second)??new Set<number>();
   other.add(first);
   adjacency.set(second,other);
  }
  const visited=new Set<number>();
  const reused=new Set<number>();
  const groups:Organization[]=[];
  for(const root of [...adjacency.keys()].sort((a,b)=>a-b)){
   if(visited.has(root))continue;
   const pending=[root];
   visited.add(root);
   for(let index=0;index<pending.length;index++){
    for(const neighbor of adjacency.get(pending[index])??[]){
     if(visited.has(neighbor))continue;
     visited.add(neighbor);
     pending.push(neighbor);
    }
   }
   if(pending.length<3)continue;
   const members=pending.sort((a,b)=>a-b);
   const predecessors=this.groups.filter(group=>!reused.has(group.id))
    .map(group=>({id:group.id,overlap:group.members.filter(member=>members.includes(member)).length}))
    .sort((a,b)=>b.overlap-a.overlap||a.id-b.id);
   const prior=predecessors[0];
   const id=prior&&prior.overlap>=2?prior.id:++this.nextId;
   if(prior?.id===id)reused.add(id);
   else this.formed++;
   groups.push({id,members});
  }
  this.dissolved+=this.groups.length-reused.size;
  this.groups=groups;
  this.membership=new Map(groups.flatMap(group=>group.members.map(member=>[member,group.id] as const)));
 }

 forMember(id:number){return this.membership.get(id)??null;}

 shareGroup(first:number,second:number){
  const group=this.forMember(first);
  return group!==null&&group===this.forMember(second);
 }

 snapshot(){return {groups:this.groups,formed:this.formed,dissolved:this.dissolved};}
}
