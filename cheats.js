const tips=[
{game:"Geometry Dash",icon:"🟩",type:"Controls",title:"Use Practice Mode",body:"Turn on Practice Mode to learn difficult sections. Checkpoints let you practice a tricky part without replaying the whole level.",tag:"Built-in feature"},
{game:"Geometry Dash",icon:"🟩",type:"Strategy",title:"Learn the rhythm",body:"Listen to the beat and watch for repeating patterns. Short practice sessions on one section can help more than restarting the full level.",tag:"Skill tip"},
{game:"Crossy Road",icon:"🐔",type:"Strategy",title:"Keep moving, but look ahead",body:"Pause briefly on safe spaces to scan the next few lanes. Move sideways when traffic blocks the path instead of rushing forward.",tag:"Survival tip"},
{game:"Stickman Hook",icon:"🪝",type:"Controls",title:"Release at the right moment",body:"Build a smooth swing, then release as you move upward or forward. Holding on for too long can slow your run.",tag:"Movement tip"},
{game:"Fruit Ninja",icon:"🍉",type:"Strategy",title:"Make controlled swipes",body:"Wait until fruit groups together, then swipe through several pieces in one smooth motion. Avoid wild swipes that make it harder to spot hazards.",tag:"Score tip"},
{game:"Cut the Rope",icon:"🍬",type:"Secrets",title:"Watch the candy's swing",body:"Before cutting a rope, watch the candy swing for a moment. The direction and timing can help you collect stars in the right order.",tag:"Puzzle tip"},
{game:"1v1.LOL",icon:"🏗️",type:"Controls",title:"Practice building controls",body:"Use the practice area to get comfortable switching between building pieces and movement. Start with simple walls and ramps before trying faster combinations.",tag:"Practice tip"},
{game:"1v1.LOL",icon:"🏗️",type:"Strategy",title:"Use cover thoughtfully",body:"Build cover when you need a moment to reposition. Keep track of your surroundings so you don't trap yourself.",tag:"Match tip"},
{game:"Moto X3M",icon:"🏍️",type:"Strategy",title:"Balance in the air",body:"Use small forward and backward adjustments during jumps to keep your bike level. Smooth landings help preserve speed.",tag:"Racing tip"},
{game:"Monkey Mart",icon:"🍌",type:"Strategy",title:"Keep shelves stocked",body:"Make restocking a regular loop: collect products, refill empty shelves, then check what customers need next. Upgrades can make the loop easier.",tag:"Management tip"},
{game:"Block Blast",icon:"🧩",type:"Strategy",title:"Protect open space",body:"Avoid filling the center too early. Keep a mix of open spaces for long pieces and awkward shapes, and look for row or column clears before placing.",tag:"Puzzle tip"},
{game:"Roller",icon:"🎢",type:"Controls",title:"Make small steering changes",body:"Gentle corrections are easier to control than sharp movements. Look a little ahead so you can prepare for turns.",tag:"Control tip"},
{game:"Basket Random",icon:"🏀",type:"Strategy",title:"Time your jumps",body:"Don't hold the jump button constantly. Try tapping in short bursts and watch the ball's position before going for a rebound or shot.",tag:"Sports tip"},
{game:"UNO",icon:"🃏",type:"Strategy",title:"Save flexible cards",body:"When possible, keep wild cards for moments when your color options are poor. Pay attention to which colors opponents seem unable to play.",tag:"Card tip"},
{game:"Retro Bowl",icon:"🏈",type:"Strategy",title:"Easy wins with the difficulty setting",body:"For a less challenging season, lower the difficulty in the game settings before playing. You can raise it again whenever you want a tougher matchup. Build around a reliable quarterback and fast receivers, and save coaching credits for upgrades that strengthen your team.",tag:"Built-in setting + team tip"}
];
const grid=document.querySelector("#cheat-grid"),search=document.querySelector("#cheat-search"),count=document.querySelector("#cheat-count"),empty=document.querySelector("#cheat-empty");let active="All";
function render(){const q=search.value.trim().toLowerCase();const list=tips.filter(t=>(active==="All"||t.type===active)&&[t.game,t.title,t.body,t.type].some(v=>v.toLowerCase().includes(q)));grid.replaceChildren();list.forEach(t=>{const card=document.createElement("article");card.className="cheat-card";const top=document.createElement("div");top.className="cheat-card-top";const icon=document.createElement("span");icon.className="cheat-icon";icon.textContent=t.icon;const game=document.createElement("span");game.className="cheat-game";game.textContent=t.game;const type=document.createElement("span");type.className="cheat-type";type.textContent=t.type;top.append(icon,game,type);const title=document.createElement("h3");title.textContent=t.title;const body=document.createElement("p");body.textContent=t.body;const tag=document.createElement("small");tag.textContent=t.tag;card.append(top,title,body,tag);grid.append(card)});count.textContent=list.length+" "+(list.length===1?"tip":"tips");empty.hidden=list.length!==0}
search.addEventListener("input",render);document.querySelectorAll("[data-filter]").forEach(button=>button.addEventListener("click",()=>{active=button.dataset.filter;document.querySelectorAll("[data-filter]").forEach(b=>b.classList.toggle("active",b===button));render()}));render();
const creditAmount=document.querySelector("#credit-amount");
const creditGenerate=document.querySelector("#credit-generate");
const creditResult=document.querySelector("#credit-result");
if(creditGenerate&&creditAmount&&creditResult){
 creditGenerate.addEventListener("click",()=>{
  const amount=Number(creditAmount.value);
  if(!Number.isSafeInteger(amount)||amount<1||amount>999999){
   creditResult.textContent="Enter a whole number from 1 to 999,999.";
   return;
  }
  creditResult.textContent="Requested amount: "+amount.toLocaleString()+" coaching credits. No redeemable code can be generated because Retro Bowl has no custom credit-code system. Your in-game balance is unchanged.";
 });
}
