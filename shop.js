(()=>{
"use strict";
const CATALOG=[
{id:"neon",name:"Neon Nights",price:100,description:"Electric violet and hot pink accents.",swatch:["#a855f7","#ec4899"],theme:"neon"},
{id:"ocean",name:"Deep Ocean",price:150,description:"Cool blue highlights with a midnight feel.",swatch:["#38bdf8","#2563eb"],theme:"ocean"},
{id:"sunset",name:"Afterglow",price:200,description:"Warm orange and rose colors.",swatch:["#fb923c","#f43f5e"],theme:"sunset"},
{id:"crimson",name:"Crimson Core",price:250,description:"Bold red accents on a dark interface.",swatch:["#fb7185","#be123c"],theme:"crimson"}
];
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
const write=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}};
const plays=()=>read("arcade-plays-v1",{});
const owned=()=>read("arcade-shop-owned-v1",[]);
const spent=()=>owned().reduce((sum,id)=>sum+(CATALOG.find(item=>item.id===id)?.price||0),0);
const balance=()=>Math.max(0,Object.values(plays()).reduce((sum,n)=>sum+(Number(n)||0),0)*10-spent());
const balanceEl=document.getElementById("coin-balance"),itemsEl=document.getElementById("shop-items"),ownedEl=document.getElementById("owned-themes"),statusEl=document.getElementById("shop-status");
function apply(theme){document.documentElement.dataset.theme=theme;try{localStorage.setItem("arcade-theme-v1",theme)}catch{}}
function card(item){const isOwned=owned().includes(item.id),el=document.createElement("article");el.className="shop-item";
const preview=document.createElement("div");preview.className="shop-preview";preview.style.setProperty("--swatch-a",item.swatch[0]);preview.style.setProperty("--swatch-b",item.swatch[1]);preview.innerHTML='<span class="shop-preview-mark">A</span><span class="shop-preview-lines"><i></i><i></i><i></i></span>';
const info=document.createElement("div");info.className="shop-item-info";const title=document.createElement("h3");title.textContent=item.name;const desc=document.createElement("p");desc.textContent=item.description;const bottom=document.createElement("div");bottom.className="shop-item-bottom";const price=document.createElement("strong");price.textContent=isOwned?"UNLOCKED":"🪙 "+item.price+" COINS";const btn=document.createElement("button");btn.className="primary-button";btn.type="button";btn.textContent=isOwned?"Apply theme":"Unlock";btn.disabled=isOwned?false:balance()<item.price;btn.addEventListener("click",()=>{if(isOwned){apply(item.theme);statusEl.textContent=item.name+" applied!";return}if(balance()<item.price)return;const next=[...owned(),item.id];if(!write("arcade-shop-owned-v1",next)){statusEl.textContent="Couldn't save your purchase. Check browser storage.";return}apply(item.theme);statusEl.textContent=item.name+" unlocked and applied!";render()});bottom.append(price,btn);info.append(title,desc,bottom);el.append(preview,info);return el}
function render(){balanceEl.textContent=balance().toLocaleString();itemsEl.replaceChildren(...CATALOG.map(card));ownedEl.replaceChildren();const unlocked=CATALOG.filter(item=>owned().includes(item.id));if(!unlocked.length){const note=document.createElement("p");note.className="shop-hint";note.textContent="Your unlocked themes will appear here. Start playing to earn coins!";ownedEl.append(note)}else unlocked.forEach(item=>{const btn=document.createElement("button");btn.className="owned-theme";btn.type="button";btn.textContent="🎨 "+item.name+" · Apply";btn.addEventListener("click",()=>{apply(item.theme);statusEl.textContent=item.name+" applied!"});ownedEl.append(btn)})}
let theme="minimal";try{theme=localStorage.getItem("arcade-theme-v1")||"minimal"}catch{}document.documentElement.dataset.theme=theme;render();
})();