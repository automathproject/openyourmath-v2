// Contrats documentaires pour l’éditeur et la vérification avec tsc.
// Les modules n’importent aucun type à l’exécution.
/**
 * @typedef {string|number} StepId
 * @typedef {{gameId:string, schemaVersion:number, scenarioVersion:number, legacy?:(state:any)=>boolean}} Format
 * @typedef {{version:number, values:Record<string,string>}} Draft
 * @typedef {{drafts?:Record<StepId,Draft>, clues?:Record<StepId,string[]>}} Progress
 * @typedef {{id:string,name:string,token:string,seen:number,started:number|null,progress?:Progress}} Player
 * @typedef {{code:string, solo:boolean, status:string, players:Player[], log:object[], timing?:string, teachers?:string[], gameId?:string, schemaVersion?:number, scenarioVersion?:number}} GameState
 * @typedef {{id:string,name:string,score:number,done:number,errors:number,time:number}} Summary
 * @typedef {{code:string,solo:boolean,status:string,route:StepId[],board:Summary[],teacher:boolean,token?:string}} PublicView
 * @typedef {PublicView & {me:Summary,progress?:Progress}} PlayerView
 * @typedef {PublicView & {players:Summary[],log:object[]}} TeacherView
 * @typedef {{action:string, token?:string, code?:string, i?:StepId, [key:string]:any}} Command
 * @typedef {(what:string,before:any,after:any,note?:string)=>void} Audit
 *
 * @typedef {object} Scenario
 * @property {Format} format
 * @property {string} soloName
 * @property {(state:GameState)=>void} setup
 * @property {(state:GameState,player:Player)=>void} initialize
 * @property {(state:GameState,player:Player)=>number} points
 * @property {(state:GameState,player:Player)=>boolean} complete
 * @property {(state:GameState,player:Player,q:Command,now:number)=>void} act
 * @property {(state:GameState,who:Player|GameState,now:number)=>PlayerView|TeacherView} view
 * @property {(state:GameState)=>void} [onStart]
 * @property {(state:GameState,q:Command,player:Player|undefined,audit:Audit)=>void} [onAction]
 * @property {(state:GameState,player:Player,id:StepId)=>boolean} [canCollect]
 * @property {(state:GameState,player:Player,id:StepId)=>string[]|undefined} [draftFields]
 */
export {};
