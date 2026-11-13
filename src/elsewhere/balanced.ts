/** Native counterpart to the original h1's CSS text-wrap: balance.
 * The UI measures these candidates using the loaded DM Sans font. No guessed
 * character widths and no hard-coded line breaks tied to one phone size.
 */
export function candidates(text:string){const words=text.trim().split(/\s+/),items:{start:number;end:number;text:string}[]=[];for(let start=0;start<words.length;start++)for(let end=start+1;end<=words.length;end++)items.push({start,end,text:words.slice(start,end).join(' ')});return {words,items};}
export function balancedLines(text:string,widths:number[],available:number):string {
 const {words,items}=candidates(text);if(available<=0||widths.length!==items.length||!widths.every(Number.isFinite))return text;
 const w=new Map(items.map((item,i)=>[item.start+':'+item.end,widths[i]]));
 // Compute the minimum number of lines that fit first; balancing must not add lines.
 const needed=new Array<number>(words.length+1).fill(Infinity);needed[words.length]=0;
 for(let i=words.length-1;i>=0;i--)for(let j=i+1;j<=words.length;j++){if((w.get(i+':'+j)??Infinity)<=available+.1)needed[i]=Math.min(needed[i],1+needed[j]);}
 if(!Number.isFinite(needed[0])||needed[0]<=1)return text;
 let best:string[]|null=null,bestMax=Infinity,bestVariance=Infinity;
 function visit(i:number,lines:string[],sizes:number[]){if(i===words.length){if(lines.length!==needed[0])return;const max=Math.max(...sizes),mean=sizes.reduce((a,b)=>a+b,0)/sizes.length,variance=sizes.reduce((a,b)=>a+(b-mean)**2,0);if(max<bestMax-.01||(Math.abs(max-bestMax)<.01&&variance<bestVariance)){best=[...lines];bestMax=max;bestVariance=variance;}return;}
  if(lines.length>=needed[0]||lines.length+needed[i]>needed[0])return;
  for(let j=i+1;j<=words.length;j++){const width=w.get(i+':'+j)??Infinity;if(width>available+.1)continue;visit(j,[...lines,words.slice(i,j).join(' ')],[...sizes,width]);}
 }
 visit(0,[],[]);return best?(best as string[]).join('\n'):text;
}
