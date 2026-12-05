const $=selector=>document.querySelector(selector);
const grid=$("#game-grid"),searchInput=$("#search"),filters=$("#category-filters"),count=$("#game-count"),emptyState=$("#empty-state"),loadError=$("#load-error"),player=$("#player"),frame=$("#game-frame"),playerTitle=$("#player-title");
let games=[],activeCategory="All",featuredGame=null;
const STORE={favorites:"arcade-favorites-v1",recent:"arcade-recent-v1",plays:"arcade-plays-v1",requests:"arcade-requests-v1",theme:"arcade-theme-v1"};
function readStore(key,fallback){try{const value=JSON.parse(localStorage.getItem(key));return value??fallback}catch{return fallback}}
function writeStore(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch(error){console.warn("Could not save arcade preference",error)}}
function favoriteIds(){return readStore(STORE.favorites,[])}
function recentIds(){return readStore(STORE.recent,[])}
function playCounts(){return readStore(STORE.plays,{})}
function getGame(id){return games.find(game=>game.id===id)}
function safeText(value){return String(value??"")}
async function loadGames(){try{const response=await fetch("./games.json");if(!response.ok)throw new Error("games.json status "+response.status);const data=await response.json();if(!Array.isArray(data.games))throw new Error("Missing games list");games=data.games.filter(game=>game&&typeof game.title==="string"&&typeof game.url==="string"&&/^https?:\/\//i.test(game.url));renderFilters();renderEverything()}catch(error){console.error(error);loadError.hidden=false;count.textContent="Couldn't load games"}}
const builtInTools=[{id:"tool-youtube",title:"YouTube",description:"Search and watch videos inside your game hub.",category:"Tools",icon:"▶️",target:"youtube",action:"Open YouTube"},{id:"tool-browser",title:"Web Browser",description:"Search the web and open websites inside your game hub.",category:"Tools",icon:"🌐",target:"browser",action:"Open Browser"}];
function collectionItems(){return [...builtInTools,...games]}
function openBuiltInTool(tool){const section=document.getElementById(tool.target);if(section)section.scrollIntoView({behavior:"smooth",block:"start"})}
function renderFilters(){const categories=["All",...new Set(collectionItems().map(game=>game.category||"Other"))];filters.replaceChildren();categories.forEach(category=>{const button=document.createElement("button");button.className="filter"+(category===activeCategory?" active":"");button.type="button";button.textContent=category;button.addEventListener("click",()=>{activeCategory=category;renderFilters();renderGames()});filters.append(button)})}
function makeCard(game){const card=document.createElement("article");card.className="game-card";if(game.tool){const art=document.createElement("div");art.className="game-art tool-card-art";art.textContent=game.icon;art.setAttribute("aria-hidden","true");card.append(art)}else if(game.art){const art=document.createElement("img");art.className="game-art";art.src=game.art;art.alt=game.title+" artwork";art.loading="lazy";art.addEventListener("error",()=>art.remove());card.append(art)}const row=document.createElement("div");row.className="game-title-row";const icon=document.createElement("div");icon.className="game-icon";icon.textContent=game.icon||"🎮";const title=document.createElement("h3");title.textContent=game.title;row.append(icon,title);const description=document.createElement("p");description.textContent=game.description||game.category||"Browser game";const actions=document.createElement("div");actions.className="card-actions";const play=document.createElement("button");play.className="play-button";play.type="button";play.textContent=game.tool?game.action:"Play game";play.addEventListener("click",()=>game.tool?openBuiltInTool(game):playGame(game));if(game.tool){actions.append(play);card.append(row,description,actions);return card}const favorite=document.createElement("button");favorite.className="favorite-button"+(favoriteIds().includes(game.id)?" is-favorite":"");favorite.type="button";favorite.setAttribute("aria-label",favoriteIds().includes(game.id)?"Remove "+game.title+" from favorites":"Add "+game.title+" to favorites");favorite.title=favorite.getAttribute("aria-label");favorite.textContent=favoriteIds().includes(game.id)?"★":"☆";favorite.addEventListener("click",()=>toggleFavorite(game.id));actions.append(play,favorite);card.append(row,description,actions);return card}
function fillGrid(target,items,empty){target.replaceChildren();items.forEach(game=>target.append(makeCard(game)));if(empty)empty.hidden=items.length!==0}
function renderGames(){const query=searchInput.value.trim().toLowerCase();const visible=collectionItems().filter(game=>(activeCategory==="All"||(game.category||"Other")===activeCategory)&&[game.title,game.description,game.category].some(value=>safeText(value).toLowerCase().includes(query)));fillGrid(grid,visible);count.textContent=visible.length+" "+(visible.length===1?"game":"games");emptyState.hidden=visible.length!==0}
function renderFavorites(){const items=favoriteIds().map(getGame).filter(Boolean);fillGrid($("#favorites-grid"),items,$("#favorites-empty"));$("#favorites-count").textContent=items.length+" saved"}
function renderRecent(){const items=recentIds().map(getGame).filter(Boolean).slice(0,6);fillGrid($("#recent-grid"),items,$("#recent-empty"));$("#recent-count").textContent=items.length?items.length+" games":"No games yet"}
function renderFeatured(){if(!games.length)return;const today=new Date(),dayNumber=Math.floor(Date.UTC(today.getFullYear(),today.getMonth(),today.getDate())/86400000);featuredGame=games[((dayNumber%games.length)+games.length)%games.length];$("#featured-title").textContent=featuredGame.title;$("#featured-description").textContent=featuredGame.description||"Today's pick from your game collection.";const art=$("#featured-art");art.replaceChildren();if(featuredGame.art){const image=document.createElement("img");image.src=featuredGame.art;image.alt=featuredGame.title+" artwork";image.addEventListener("error",()=>{art.textContent=featuredGame.icon||"🎮"});art.append(image)}else art.textContent=featuredGame.icon||"🎮";$("#featured-play").onclick=()=>playGame(featuredGame)}
function renderAchievements(){const played=Object.keys(playCounts()).filter(id=>playCounts()[id]>0).length,total=games.length,favs=favoriteIds().length,launches=Object.values(playCounts()).reduce((sum,n)=>sum+n,0);const achievements=[["🎮","First steps","Play your first game",launches>=1],["🧭","Explorer","Try 5 different games",played>=5],["🏆","Arcade regular","Launch games 10 times",launches>=10],["⭐","Collector","Save 3 games to favorites",favs>=3],["🔥","Game enthusiast","Try 10 different games",played>=10]];const list=$("#achievements-list");list.replaceChildren();achievements.forEach(([icon,title,detail,unlocked])=>{const item=document.createElement("div");item.className="achievement"+(unlocked?"":" locked");const symbol=document.createElement("span");symbol.className="achievement-icon";symbol.textContent=icon;const text=document.createElement("div");const strong=document.createElement("strong");strong.textContent=(unlocked?"✓ ":"")+title;const small=document.createElement("small");small.textContent=detail;text.append(strong,small);item.append(symbol,text);list.append(item)})}
function renderRequests(){const target=$("#saved-requests"),items=readStore(STORE.requests,[]);target.replaceChildren();items.slice(-3).reverse().forEach(item=>{const row=document.createElement("div");row.className="saved-request";row.textContent="Saved: "+item.name;target.append(row)})}
function renderEverything(){renderGames();renderFavorites();renderRecent();renderFeatured();renderAchievements();renderRequests()}
function toggleFavorite(id){const ids=favoriteIds(),next=ids.includes(id)?ids.filter(value=>value!==id):[...ids,id];writeStore(STORE.favorites,next);renderFavorites();renderGames();renderAchievements()}
function playGame(game){if(!game)return;const recent=[game.id,...recentIds().filter(id=>id!==game.id)].slice(0,12);writeStore(STORE.recent,recent);const counts=playCounts();counts[game.id]=(counts[game.id]||0)+1;writeStore(STORE.plays,counts);renderRecent();renderAchievements();playerTitle.textContent=game.title;frame.src=game.url;player.hidden=false;document.body.style.overflow="hidden"}
function stopGame(){frame.src="about:blank";player.hidden=true;document.body.style.overflow=""}
function pickRandom(){if(!games.length)return;const choices=games.filter(game=>!featuredGame||game.id!==featuredGame.id);const pool=choices.length?choices:games;playGame(pool[Math.floor(Math.random()*pool.length)])}
function applyTheme(theme){const allowed=["minimal","midnight","forest","light"];const selected=allowed.includes(theme)?theme:"minimal";document.documentElement.dataset.theme=selected;$("#theme-select").value=selected;try{localStorage.setItem(STORE.theme,selected)}catch{}}
searchInput.addEventListener("input",renderGames);$("#close-player").addEventListener("click",stopGame);$("#random-game").addEventListener("click",pickRandom);$("#theme-select").addEventListener("change",event=>applyTheme(event.target.value));
$("#request-form").addEventListener("submit",event=>{event.preventDefault();const name=$("#request-name").value.trim(),details=$("#request-note").value.trim();if(!name)return;const requests=readStore(STORE.requests,[]);requests.push({name,details,date:new Date().toISOString()});writeStore(STORE.requests,requests);$("#request-name").value="";$("#request-note").value="";$("#request-status").textContent="Request saved on this device. It hasn't been sent to the site owner.";renderRequests()});

function youtubeVideoId(raw){try{const url=new URL(raw);const host=url.hostname.replace(/^www\\./,"").toLowerCase();if(host==="youtu.be")return url.pathname.split("/").filter(Boolean)[0]||null;if(!["youtube.com","m.youtube.com","music.youtube.com","youtube-nocookie.com"].includes(host))return null;if(url.pathname==="/watch")return url.searchParams.get("v");const parts=url.pathname.split("/").filter(Boolean);if(["embed","shorts","live"].includes(parts[0]))return parts[1]||null;return null}catch{return null}}
function showYoutubeVideo(id,title){
  $("#youtube-video-title").textContent=title||"YouTube video";
  $("#youtube-frame").src="https://www.youtube-nocookie.com/embed/"+id;
  $("#youtube-player-wrap").hidden=false;
  $("#youtube-player-wrap").scrollIntoView({behavior:"smooth",block:"start"});
}
const youtubeSearchInstances=[
  "https://inv.nadeko.net",
  "https://invidious.nerdvpn.de",
  "https://yt.chocolatemoo53.com",
  "https://invidious.tiekoetter.com"
];
$("#youtube-search-form").addEventListener("submit",async event=>{
  event.preventDefault();
  const query=$("#youtube-search").value.trim(),status=$("#youtube-status"),results=$("#youtube-results"),button=$("#youtube-search-form button");
  if(!query)return;
  results.replaceChildren();status.textContent="Searching YouTube…";button.disabled=true;
  let videos=null,lastError=null,usedInstance="";
  for(const instance of youtubeSearchInstances){
    try{
      const endpoint=instance+"/api/v1/search?"+new URLSearchParams({q:query,type:"video"});
      const response=await fetch(endpoint,{headers:{Accept:"application/json"}});
      if(!response.ok)throw new Error("Search server returned "+response.status);
      const data=await response.json();
      if(!Array.isArray(data))throw new Error("Unexpected search response");
      videos=data.filter(item=>item&&item.type==="video"&&item.videoId&&item.title).slice(0,18);
      usedInstance=instance;
      break;
    }catch(error){lastError=error;console.warn("YouTube search instance unavailable:",instance,error)}
  }
  try{
    if(!videos){
      status.textContent="YouTube search services are temporarily unavailable. Try again later, or paste a YouTube link below.";
      return;
    }
    videos.forEach(video=>{
      const card=document.createElement("button");card.type="button";card.className="youtube-result";
      const image=document.createElement("img");image.loading="lazy";image.alt="";
      const thumbnails=Array.isArray(video.videoThumbnails)?video.videoThumbnails:[];
      image.src=(thumbnails.find(item=>item.quality==="medium")||thumbnails.find(item=>item.quality==="high")||thumbnails[0]||{}).url||"https://i.ytimg.com/vi/"+video.videoId+"/hqdefault.jpg";
      const title=document.createElement("strong");title.textContent=video.title;
      const channel=document.createElement("small");channel.textContent=video.author||"YouTube";
      card.append(image,title,channel);card.addEventListener("click",()=>showYoutubeVideo(video.videoId,video.title));results.append(card);
    });
    status.textContent=results.children.length?results.children.length+" results. Select a video to watch here.":"No videos found. Try another search or paste a video link below.";
  }finally{button.disabled=false}
});
$("#youtube-play-form").addEventListener("submit",event=>{event.preventDefault();const raw=$("#youtube-url").value.trim(),id=youtubeVideoId(raw),status=$("#youtube-status");if(!id||! /^[a-zA-Z0-9_-]{11}$/.test(id)){status.textContent="Please paste a valid YouTube video, Shorts, or youtu.be link.";return}showYoutubeVideo(id,"YouTube video");status.textContent="If the video owner has disabled embedding, it may not play here."});
$("#youtube-close").addEventListener("click",()=>{$("#youtube-frame").src="about:blank";$("#youtube-player-wrap").hidden=true});


const browserFrame=$("#browser-frame"),browserAddress=$("#browser-address"),browserBack=$("#browser-back"),browserForward=$("#browser-forward");
let browserHistory=[],browserIndex=-1;
function updateBrowserButtons(){browserBack.disabled=browserIndex<=0;browserForward.disabled=browserIndex<0||browserIndex>=browserHistory.length-1}
function navigateBrowser(raw,addHistory=true){
  const value=String(raw||"").trim();if(!value)return;
  let destination;
  try{
    if(/^https?:\/\//i.test(value))destination=new URL(value);
    else if(/^(localhost|[\w-]+\.[a-z]{2,})(:\d+)?(\/.*)?$/i.test(value))destination=new URL("https://"+value);
    else destination=new URL("https://www.google.com/search?q="+encodeURIComponent(value));
  }catch{destination=new URL("https://www.google.com/search?q="+encodeURIComponent(value))}
  if(!["http:","https:"].includes(destination.protocol))return;
  const url=destination.href;
  if(addHistory){browserHistory=browserHistory.slice(0,browserIndex+1);browserHistory.push(url);browserIndex=browserHistory.length-1}
  browserAddress.value=url;browserFrame.src=url;updateBrowserButtons();
}
$("#browser-form").addEventListener("submit",event=>{event.preventDefault();navigateBrowser(browserAddress.value)});
browserBack.addEventListener("click",()=>{if(browserIndex>0){browserIndex--;navigateBrowser(browserHistory[browserIndex],false)}});
browserForward.addEventListener("click",()=>{if(browserIndex<browserHistory.length-1){browserIndex++;navigateBrowser(browserHistory[browserIndex],false)}});
$("#browser-reload").addEventListener("click",()=>{try{browserFrame.contentWindow.location.reload()}catch{browserFrame.src=browserHistory[browserIndex]||"about:blank"}});
document.querySelectorAll(".browser-shortcut").forEach(button=>button.addEventListener("click",()=>navigateBrowser(button.dataset.url)));

applyTheme((()=>{try{return localStorage.getItem(STORE.theme)||"minimal"}catch{return"minimal"}})());loadGames();
