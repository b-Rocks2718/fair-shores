import { generateBoard } from './generator.js';
import { draftCost, simulateDraft } from './draft.js';
// With several candidate seeds, keep the board whose simulated draft treats
// every seat most evenly. The winning seed alone reproduces that board, so
// this needs no new map version. The time budget keeps slow phones responsive.
self.onmessage = ({data}) => {
  const {id,seeds,scenarioId,options,players,version,budget=300}=data,started=performance.now();
  let best=null,bestCost=Infinity,failure=null;
  for(const seed of seeds) {
    try {
      const board=generateBoard(scenarioId,seed,options,{players,version});
      const cost=seeds.length>1?draftCost(simulateDraft(board)):0;
      if(cost<bestCost){best=board;bestCost=cost;}
    } catch(error) { failure=error.message; if(!best&&options.recommendedTiles)break; }
    if(best&&(bestCost<=1||performance.now()-started>budget))break;
  }
  self.postMessage(best?{id,board:best}:{id,error:failure});
};
