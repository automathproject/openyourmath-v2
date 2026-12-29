/**
 * @typedef {{instruction:string, labels:Record<string,string>,groups:Array<{fields?:string[],key?:string}>,types:Record<string,string>,options:Record<string,object>,tables?:unknown[],retained?:string[]}} PublicSheet
 * @typedef {{numbers:Record<string,number>,choices:Record<string,string>,failed:string[],criteria:object}} Evaluation
 * @typedef {object} Activity
 * @property {(data:any,n:number)=>unknown} [steps]
 * @property {(data:any,n:number)=>unknown} [debrief]
 * @property {string} id
 * @property {(params:any)=>object} generate
 * @property {(data:any, observation?:any)=>{sheet:PublicSheet,params:object}} describe
 * @property {(data:any, observation:any, input:object)=>Evaluation} evaluate
 */
export {};
