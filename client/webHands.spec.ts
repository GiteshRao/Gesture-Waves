import {describe,it,expect} from "vitest"
import {Motion} from "./webHands"
function hand(x:number,y:number,pinch=false){
 const marks=Array.from({length:21},()=>({x:1-x,y,z:0,visibility:1}))
 marks[5].x-=.07; marks[17].x+=.07
 marks[8].y-=.12; marks[12].x+=.09
 marks[4].x=marks[8].x+(pinch?.01:.12);marks[4].y=marks[8].y
 return marks
}
describe("browser gestures",()=>{
 it("maps mirrored motion and ignores returns",()=>{
 for(const [dx,dy,action] of [[.12,0,"right"],[-.12,0,"left"],[0,.12,"down"],[0,-.12,"up"]] as const){
 const m=new Motion()
 m.read(hand(.5,.5),0,50)
 expect(m.read(hand(.5+dx,.5+dy),80,50).action).toBe(action)
 expect(m.read(hand(.5,.5),200,50).action).toBeNull()
 }
 })
 it("requires release before a second click",()=>{
 const m=new Motion()
 const clicks=[false,true,true,false,true].map((closed,i)=>m.read(hand(.5,.5,closed),i*60,50).click)
 expect(clicks).toEqual(["","left","","","left"])
 })
 it("ignores jumps after a tracking gap",()=>{
 const m=new Motion();m.read(hand(.3,.4),0,50)
 expect(m.read(hand(.7,.6),400,50).action).toBeNull()
 })
})
