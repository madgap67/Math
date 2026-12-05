(()=>{
"use strict";
const CATALOG=[
{id:"neon",name:"Neon Nights",price:100,description:"Electric violet and hot pink accents.",swatch:["#a855f7","#ec4899"],theme:"neon"},
{id:"ocean",name:"Deep Ocean",price:150,description:"Cool blue highlights with a midnight feel.",swatch:["#38bdf8","#2563eb"],theme:"ocean"},
{id:"sunset",name:"Afterglow",price:200,description:"Warm orange and rose colors.",swatch:["#fb923c","#f43f5e"],theme:"sunset"},
{id:"crimson",name:"Crimson Core",price:250,description:"Bold red accents on a dark interface.",swatch:["#fb7185","#be123c"],theme:"crimson"},
{id:"matrix",name:"Matrix Mode",price:300,description:"Digital green terminal vibes.",swatch:["#4ade80","#15803d"],theme:"matrix"},
{id:"arctic",name:"Arctic Frost",price:350,description:"Icy cyan and cool blue.",swatch:["#67e8f9","#2563eb"],theme:"arctic"},
{id:"lava",name:"Lava Flow",price:400,description:"Molten orange with deep red.",swatch:["#fb923c","#b91c1c"],theme:"lava"},
{id:"gold",name:"Gold Rush",price:450,description:"Golden highlights fit for a champion.",swatch:["#facc15","#a16207"],theme:"gold"},
{id:"cotton",name:"Cotton Candy",price:500,description:"Soft pink and bright sky blue.",swatch:["#f9a8d4","#7dd3fc"],theme:"cotton"},
{id:"ghost",name:"Ghost Protocol",price:550,description:"A mysterious silver monochrome look.",swatch:["#e5e7eb","#6b7280"],theme:"ghost"},
{id:"toxic",name:"Toxic Waste",price:600,description:"Electric lime with radioactive green.",swatch:["#bef264","#4d7c0f"],theme:"toxic"},
{id:"galaxy",name:"Galaxy Core",price:650,description:"Cosmic purple and deep space blue.",swatch:["#c084fc","#4338ca"],theme:"galaxy"},
{id:"sakura",name:"Sakura Bloom",price:700,description:"Cherry blossom pink and rose.",swatch:["#f9a8d4","#db2777"],theme:"sakura"},
{id:"emerald",name:"Emerald City",price:750,description:"Rich emerald and mint accents.",swatch:["#34d399","#047857"],theme:"emerald"},
{id:"retrowave",name:"Retro Wave",price:850,description:"Classic neon synthwave colors.",swatch:["#f472b6","#7c3aed"],theme:"retrowave"},
{id:"monochrome",name:"Monochrome",price:1000,description:"Clean grayscale with a sharp accent.",swatch:["#f3f4f6","#374151"],theme:"monochrome"}
];
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
const write=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}};
const plays=()=>read("arcade-plays-v1",{});
const owned=()=>read("arcade-shop-owned-v1",[]);
const AVATARS=[
{id:"controller",name:"Game Controller",emoji:"🎮",price:75,description:"Classic gamer energy."},
{id:"crown",name:"Champion Crown",emoji:"👑",price:125,description:"For the arcade champions."},
{id:"alien",name:"Pixel Alien",emoji:"👾",price:175,description:"A retro arcade visitor."},
{id:"robot",name:"Neon Robot",emoji:"🤖",price:225,description:"Your own robotic sidekick."},
{id:"dragon",name:"Dragon",emoji:"🐉",price:300,description:"A legendary profile look."},
{id:"ghost",name:"Ghost",emoji:"👻",price:350,description:"Spooky, but friendly."},
{id:"astronaut",name:"Astronaut",emoji:"🧑‍🚀",price:450,description:"Explore the arcade universe."},
{id:"diamond",name:"Diamond VIP",emoji:"💎",price:600,description:"A rare shiny avatar."},
{id:"fire",name:"Flame",emoji:"🔥",price:700,description:"Bring the heat."},
{id:"shark",name:"Shark",emoji:"🦈",price:800,description:"Make a splash."},
{id:"wizard",name:"Wizard",emoji:"🧙",price:900,description:"A little arcade magic."},
{id:"trophy",name:"Golden Trophy",emoji:"🏆",price:1200,description:"The ultimate victory avatar."}
];
const SEASONS = [
 {id:"winter",name:"Winter Arcade",dates:"DECEMBER – FEBRUARY",description:"A frosty seasonal takeover. Collect winter-themed profile cosmetics while the event is live.",art:"❄️",banner:["#164e63","#2563eb"],items:[{id:"winter-santa",name:"Santa Gamer",emoji:"🎅",price:500,description:"A festive limited-edition avatar."},{id:"winter-snowman",name:"Snowman",emoji:"☃️",price:350,description:"A frosty winter profile picture."},{id:"winter-tree",name:"Holiday Tree",emoji:"🎄",price:450,description:"Bring the holiday spirit to your profile."}]},
 {id:"spring",name:"Spring Bloom",dates:"MARCH – MAY",description:"Fresh colors and springtime collectibles.",art:"🌸",banner:["#831843","#db2777"],items:[{id:"spring-bunny",name:"Spring Bunny",emoji:"🐰",price:400,description:"A limited spring avatar."},{id:"spring-flower",name:"Bloom Badge",emoji:"🌷",price:300,description:"A bright seasonal profile look."}]},
 {id:"summer",name:"Summer Splash",dates:"JUNE – AUGUST",description:"Sunny days bring a fresh set of limited cosmetics.",art:"☀️",banner:["#9a3412","#eab308"],items:[{id:"summer-sun",name:"Sunburst",emoji:"🌞",price:350,description:"A sunny limited avatar."},{id:"summer-shark",name:"Beach Shark",emoji:"🦈",price:450,description:"A summer twist on a classic."}]},
 {id:"halloween",name:"Halloween Haunt",dates:"OCTOBER",description:"Spooky season brings limited Halloween collectibles.",art:"🎃",banner:["#7c2d12","#6b21a8"],items:[{id:"halloween-pumpkin",name:"Pumpkin Head",emoji:"🎃",price:450,description:"A spooky seasonal avatar."},{id:"halloween-bat",name:"Midnight Bat",emoji:"🦇",price:400,description:"A limited night-flyer profile look."},{id:"halloween-ghost",name:"Friendly Phantom",emoji:"👻",price:350,description:"A seasonal ghostly avatar."}]},
 {id:"fall",name:"Autumn Arcade",dates:"SEPTEMBER",description:"Autumn colors and limited seasonal collectibles.",art:"🍂",banner:["#7c2d12","#b45309"],items:[{id:"fall-fox",name:"Autumn Fox",emoji:"🦊",price:400,description:"A cozy seasonal avatar."}]},
 {id:"newyear",name:"New Year Drop",dates:"JANUARY",description:"Start the year with a fresh new profile look.",art:"🎆",banner:["#312e81","#0e7490"],items:[{id:"newyear-fireworks",name:"Fireworks",emoji:"🎆",price:400,description:"A bright new-year avatar."}]}
];
function activeSeason(){
 const month=new Date().getMonth()+1;
 if(month===10)return SEASONS.find(s=>s.id==="halloween");
 if(month===9)return SEASONS.find(s=>s.id==="fall");
 if(month===1)return SEASONS.find(s=>s.id==="newyear");
 if(month>=3&&month<=5)return SEASONS.find(s=>s.id==="spring");
 if(month>=6&&month<=8)return SEASONS.find(s=>s.id==="summer");
 return SEASONS.find(s=>s.id==="winter");
}
const avatarOwned=()=>read("arcade-shop-avatars-owned-v1",[]);
const activeAvatar=()=>read("arcade-avatar-v1","🎮");
const allSeasonItems=()=>SEASONS.flatMap(season=>season.items);
const spent=()=>owned().reduce((sum,id)=>sum+(CATALOG.find(item=>item.id===id)?.price||0),0)+avatarOwned().reduce((sum,id)=>sum+(AVATARS.find(item=>item.id===id)?.price||allSeasonItems().find(item=>item.id===id)?.price||0),0);
const levelRewards=()=>Math.floor(Math.floor(read("arcade-playtime-seconds-v1",0)/6)/100)*5;
const balance=()=>Math.max(0,Math.floor(read("arcade-playtime-seconds-v1",0)/60)+levelRewards()-spent());
function limitedCard(item){
 const isOwned=avatarOwned().includes(item.id),el=document.createElement("article");el.className="shop-item limited-shop-item";
 const preview=document.createElement("div");preview.className="shop-preview";preview.style.setProperty("--swatch-a","#164e63");preview.style.setProperty("--swatch-b","#2563eb");
 const face=document.createElement("span");face.textContent=item.emoji;face.style.cssText="font-size:54px;position:relative;z-index:1";preview.append(face);
 const info=document.createElement("div");info.className="shop-item-info";const title=document.createElement("h3");title.textContent=item.name;
 const desc=document.createElement("p");desc.textContent=item.description;const bottom=document.createElement("div");bottom.className="shop-item-bottom";
 const price=document.createElement("strong");price.textContent=isOwned?"UNLOCKED":"🪙 "+item.price+" COINS";
 const btn=document.createElement("button");btn.className="primary-button";btn.type="button";btn.textContent=isOwned?(activeAvatar()===item.emoji?"Equipped":"Equip"):"Unlock";btn.disabled=!isOwned&&balance()<item.price;
 btn.addEventListener("click",()=>{if(isOwned){write("arcade-avatar-v1",item.emoji);document.getElementById("limited-status").textContent=item.name+" equipped!";render();return}
 if(balance()<item.price)return;
 if(!write("arcade-shop-avatars-owned-v1",[...avatarOwned(),item.id])){document.getElementById("limited-status").textContent="Couldn't save your purchase.";return}
 write("arcade-avatar-v1",item.emoji);document.getElementById("limited-status").textContent=item.name+" unlocked and equipped!";render()});
 bottom.append(price,btn);info.append(title,desc,bottom);el.append(preview,info);return el;
}
function renderSeasonal(){
 const season=activeSeason(),title=document.getElementById("seasonal-event-title"),dates=document.getElementById("seasonal-event-dates"),desc=document.getElementById("seasonal-event-description"),art=document.getElementById("seasonal-event-art"),tag=document.getElementById("seasonal-event-tag"),card=document.getElementById("seasonal-event-card"),limited=document.getElementById("limited-items");
 if(!season||!limited)return;
 title.textContent=season.name;dates.textContent=season.dates;desc.textContent=season.description;art.textContent=season.art;tag.textContent="Limited-time event";
 card.style.background="linear-gradient(115deg,"+season.banner[0]+","+season.banner[1]+")";
 limited.replaceChildren(...season.items.map(limitedCard));
}
function apply(theme){document.documentElement.dataset.theme=theme;try{localStorage.setItem("arcade-theme-v1",theme)}catch{}}
function card(item){const isOwned=owned().includes(item.id),el=document.createElement("article");el.className="shop-item";
const preview=document.createElement("div");preview.className="shop-preview";preview.style.setProperty("--swatch-a",item.swatch[0]);preview.style.setProperty("--swatch-b",item.swatch[1]);preview.innerHTML='<span class="shop-preview-mark">A</span><span class="shop-preview-lines"><i></i><i></i><i></i></span>';
const info=document.createElement("div");info.className="shop-item-info";const title=document.createElement("h3");title.textContent=item.name;const desc=document.createElement("p");desc.textContent=item.description;const bottom=document.createElement("div");bottom.className="shop-item-bottom";const price=document.createElement("strong");price.textContent=isOwned?"UNLOCKED":"🪙 "+item.price+" COINS";const btn=document.createElement("button");btn.className="primary-button";btn.type="button";btn.textContent=isOwned?"Apply theme":"Unlock";btn.disabled=isOwned?false:balance()<item.price;btn.addEventListener("click",()=>{if(isOwned){apply(item.theme);statusEl.textContent=item.name+" applied!";return}if(balance()<item.price)return;const next=[...owned(),item.id];if(!write("arcade-shop-owned-v1",next)){statusEl.textContent="Couldn't save your purchase. Check browser storage.";return}apply(item.theme);statusEl.textContent=item.name+" unlocked and applied!";render()});bottom.append(price,btn);info.append(title,desc,bottom);el.append(preview,info);return el}
function avatarCard(item){const isOwned=avatarOwned().includes(item.id),el=document.createElement("article");el.className="shop-item";const preview=document.createElement("div");preview.className="shop-preview";preview.style.setProperty("--swatch-a","#25203c");preview.style.setProperty("--swatch-b","#554080");const face=document.createElement("span");face.textContent=item.emoji;face.style.cssText="font-size:54px;position:relative;z-index:1";preview.append(face);const info=document.createElement("div");info.className="shop-item-info";const title=document.createElement("h3");title.textContent=item.name;const desc=document.createElement("p");desc.textContent=item.description;const bottom=document.createElement("div");bottom.className="shop-item-bottom";const price=document.createElement("strong");price.textContent=isOwned?"UNLOCKED":"🪙 "+item.price+" COINS";const btn=document.createElement("button");btn.className="primary-button";btn.type="button";btn.textContent=isOwned?(activeAvatar()===item.emoji?"Equipped":"Equip"):"Unlock";btn.disabled=!isOwned&&balance()<item.price;btn.addEventListener("click",()=>{if(isOwned){write("arcade-avatar-v1",item.emoji);statusEl.textContent=item.name+" equipped!";render();return}if(balance()<item.price)return;if(!write("arcade-shop-avatars-owned-v1",[...avatarOwned(),item.id])){statusEl.textContent="Couldn't save your purchase.";return}write("arcade-avatar-v1",item.emoji);statusEl.textContent=item.name+" unlocked and equipped!";render()});bottom.append(price,btn);info.append(title,desc,bottom);el.append(preview,info);return el}
const balanceEl=document.getElementById("coin-balance"),itemsEl=document.getElementById("shop-items"),ownedEl=document.getElementById("owned-themes"),avatarItemsEl=document.getElementById("avatar-items"),ownedAvatarsEl=document.getElementById("owned-avatars"),statusEl=document.getElementById("shop-status");
function render(){renderSeasonal();balanceEl.textContent=balance().toLocaleString();itemsEl.replaceChildren(...CATALOG.map(card));avatarItemsEl.replaceChildren(...AVATARS.map(avatarCard));ownedAvatarsEl.replaceChildren();const avatars=[...AVATARS,...allSeasonItems()].filter(item=>avatarOwned().includes(item.id));if(!avatars.length){const note=document.createElement("p");note.className="shop-hint";note.textContent="Unlock a profile picture to build your collection.";ownedAvatarsEl.append(note)}else avatars.forEach(item=>{const btn=document.createElement("button");btn.className="owned-theme";btn.type="button";btn.textContent=item.emoji+" "+item.name+(activeAvatar()===item.emoji?" · Equipped":" · Equip");btn.addEventListener("click",()=>{write("arcade-avatar-v1",item.emoji);statusEl.textContent=item.name+" equipped!";render()});ownedAvatarsEl.append(btn)});ownedEl.replaceChildren();const unlocked=CATALOG.filter(item=>owned().includes(item.id));if(!unlocked.length){const note=document.createElement("p");note.className="shop-hint";note.textContent="Your unlocked themes will appear here. Start playing to earn coins!";ownedEl.append(note)}else unlocked.forEach(item=>{const btn=document.createElement("button");btn.className="owned-theme";btn.type="button";btn.textContent="🎨 "+item.name+" · Apply";btn.addEventListener("click",()=>{apply(item.theme);statusEl.textContent=item.name+" applied!"});ownedEl.append(btn)})}
let theme="minimal";try{theme=localStorage.getItem("arcade-theme-v1")||"minimal"}catch{}document.documentElement.dataset.theme=theme;render();
})();