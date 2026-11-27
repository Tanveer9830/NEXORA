export type RpsChoice="rock"|"paper"|"scissors";
export type RpsResult="win"|"lose"|"draw";
export function resolveRps(player:RpsChoice,bot:RpsChoice):RpsResult {
 if(player===bot)return "draw";
 const wins:Record<RpsChoice,RpsChoice>={rock:"scissors",paper:"rock",scissors:"paper"};
 return wins[player]===bot?"win":"lose";
}
export function isValidTriviaChoice(choice:number,count:number):boolean {
 return Number.isInteger(choice)&&choice>=0&&choice<count;
}
