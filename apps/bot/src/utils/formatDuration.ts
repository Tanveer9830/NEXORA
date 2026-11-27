export function formatDuration(totalSeconds:number):string {
 const safe=Math.max(0,Math.floor(totalSeconds));
 const days=Math.floor(safe/86400);
 const hours=Math.floor((safe%86400)/3600);
 const minutes=Math.floor((safe%3600)/60);
 const seconds=safe%60;
 const parts:string[]=[];
 if(days)parts.push(days+"d");
 if(hours||days)parts.push(hours+"h");
 if(minutes||hours||days)parts.push(minutes+"m");
 parts.push(seconds+"s");
 return parts.join(" ");
}
