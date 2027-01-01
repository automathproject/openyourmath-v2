// Contrats documentaires pour l’éditeur et la vérification avec tsc.
// Les modules n’importent aucun type à l’exécution.
/**
 * @typedef {string|number} StepId
 * @typedef {{gameId:string, schemaVersion:number, scenarioVersion:number, legacy?:(state:any)=>boolean}} Format
 * @typedef {{version:number, values:Record<string,string>}} Draft
 * @typedef {{drafts?:Record<StepId,Draft>, clues?:Record<StepId,string[]>}} Progress
 * @typedef {{id:string,name:string,token:string,seen:number,started:number|null,classe?:string,progress?:Progress}} Player
 * @typedef {{code:string, solo:boolean, status:string, players:Player[], log:object[], timing?:string, teachers?:string[], challenge?:any, gameId?:string, schemaVersion?:number, scenarioVersion?:number}} GameState
 * @typedef {{id:string,name:string,score:number,done:number,errors:number,time:number,avatar?:string}} Summary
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
 * @property {(state:GameState,player:Player,q:Command)=>void} [setAvatar] Contrôle (type, longueur, valeurs permises) et enregistre l’apparence choisie : elle s’affiche chez les autres joueurs d’un défi, qui la reçoivent dans le classement par summary. Sans effet sur la partie. Absente, l’action est refusée.
 * @property {boolean} [classes] Accepte une classe facultative, à l’inscription (champ classe) ou par l’action « classe ». À rendre dans view : player.classe.
 * @property {ChallengeRules} [challenge] Présent si le jeu accepte des défis à durée limitée.
 *
 * Un défi est une séance dont state.challenge est défini avant setup. content liste les
 * éléments choisis par l’organisateur, que le scénario ouvre au départ.
 * @typedef {object} ChallengeRules
 * @property {{id:StepId,title:string}[]} contents
 * @property {Record<string,string>} [reactions] Messages prédéfinis du jeu : une clé en lettres, puis le texte affiché.
 * @property {(state:GameState,player:Player,now:number)=>Summary} summary
 * @property {(state:GameState)=>number} total
 * @property {(state:GameState,player:Player)=>StepId[]} finished Éléments terminés, annoncés à tous.
 * @property {(state:GameState,player:Player)=>StepId[]} givable Étapes réussies sans aide, donc explicables.
 * @property {(state:GameState,player:Player)=>{i:StepId,label:string}[]} receivable Étapes où une indication sert encore.
 * @property {(state:GameState,player:Player,i:StepId)=>void} receive Livre l’indication, sans pénalité.
 * @property {(state:GameState)=>ReportQuestion[]} [report] Questions du suivi et du bilan de l’organisateur. Sans elle, ni l’un ni l’autre.
 *
 * mark : juste du premier coup, juste ensuite, manquée, en cours, ou reçue d’un autre joueur.
 * optional : question facultative ou posée à part, absente du suivi.
 * solution : celle de ce joueur. Le moteur décide quand elle peut être montrée.
 * @typedef {{mark:"first"|"later"|"missed"|"pending"|"given", tries:{text:string,ok:boolean}[], solution?:string}} ReportAnswer
 * @typedef {{id:string,group:string,title:string,note?:string,optional?:boolean,answer:(player:Player)=>ReportAnswer|undefined}} ReportQuestion
 */
export {};
