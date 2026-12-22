/**
 * @typedef {{position:number[],lookAt:number[],panWidth?:number}} Camera
 * @typedef {{camera:Camera, portraitCamera?:Camera, daylight?:boolean, build:(graphics:any,view:any,sound:any)=>void}} Scene
 * @typedef {{id:string|number, editable?:boolean, complete?:boolean, collect?:boolean, fields?:string[]}} ProgressStep
 * @typedef {(view:any)=>ProgressStep[]} DescribeSteps
 */
export {};
