// Friends-only direct messages and group chats for Social.
const ADMIN_TEAM_ID = "6b1375e600294489f68d";
const CONFIG = {
  endpoint: "https://nyc.cloud.appwrite.io/v1",
  project: "6b1361750013d48b2ff9",
  database: "6b1368a9003d55423434",
  tables: {
    profiles: "6b1370fc0024de6a9ffb",
    friends: "6b136fd800356d3896d5",
    messages: "6b136ea40037e23875c2",
    conversations: "6b1371da000b055e221b",
    members: "6b1372820004988110ff"
  }
};
const {Client,Account,TablesDB,ID,Query,Permission,Role} = window.Appwrite;
const client = new Client().setEndpoint(CONFIG.endpoint).setProject(CONFIG.project);
const account = new Account(client);
const db = new TablesDB(client);
const $ = s => document.querySelector(s);
let me = null, myProfile = null, activeChat = null;
const profileCache = new Map();

function setStatus(message, error) {
  const el = $("#messages-status");
  el.textContent = message || "";
  el.classList.toggle("is-error", !!error);
}
function showError(el, message) { el.textContent = message; el.classList.add("is-error"); }
function safeName(profile) { return profile ? (profile.displayName || profile.username || "Social member") : "Social member"; }
function rowPermissions(userIds, ownerId, includeAdmin = false) {
  const unique = [...new Set(userIds)];
  const perms = unique.map(id => Permission.read(Role.user(id)));
  if (ownerId) {
    perms.push(Permission.update(Role.user(ownerId)), Permission.delete(Role.user(ownerId)));
  }
  if (includeAdmin) perms.push(Permission.read(Role.team(ADMIN_TEAM_ID)));
  return perms;
}
async function list(table, queries, limit) {
  const result = await db.listRows({databaseId:CONFIG.database,tableId:table,queries:[...queries,Query.limit(limit || 100)]});
  return result.rows || [];
}
async function profileFor(userId) {
  if (profileCache.has(userId)) return profileCache.get(userId);
  const rows = await list(CONFIG.tables.profiles,[Query.equal("userId",userId)],1);
  const profile = rows[0] || null;
  profileCache.set(userId,profile);
  return profile;
}
async function ensureMyProfile() {
  const rows = await list(CONFIG.tables.profiles,[Query.equal("userId",me.$id)],1);
  if (rows.length) {
    myProfile = rows[0];
    // Usernames/display names form a public member directory so other users can find friends.
    await db.updateRow({
      databaseId:CONFIG.database,tableId:CONFIG.tables.profiles,rowId:myProfile.$id,
      data:{},
      permissions:[Permission.read(Role.any()),Permission.update(Role.user(me.$id)),Permission.delete(Role.user(me.$id))]
    });
    profileCache.set(me.$id,myProfile);
    return;
  }
  let base = String(me.name || "player").toLowerCase().replace(/[^a-z0-9_]/g,"").slice(0,18);
  if (base.length < 3) base = "player";
  let username = base;
  const collision = await list(CONFIG.tables.profiles,[Query.equal("username",username)],1);
  if (collision.length && collision[0].userId !== me.$id) username = (base.slice(0,17) + me.$id.slice(0,6)).slice(0,24);
  const created = await db.createRow({
    databaseId:CONFIG.database,tableId:CONFIG.tables.profiles,rowId:ID.unique(),
    data:{userId:me.$id,username,displayName:me.name || username},
    permissions:[Permission.read(Role.any()),Permission.update(Role.user(me.$id)),Permission.delete(Role.user(me.$id))]
  });
  myProfile = created;
  profileCache.set(me.$id,created);
}
function profileLabel(profile) {
  return safeName(profile) + (profile && profile.username ? "  @" + profile.username : "");
}
async function friendRows() {
  const [sent,received] = await Promise.all([
    list(CONFIG.tables.friends,[Query.equal("userId",me.$id)],100),
    list(CONFIG.tables.friends,[Query.equal("friendId",me.$id)],100)
  ]);
  const map = new Map();
  [...sent,...received].forEach(row=>map.set(row.$id,row));
  return [...map.values()];
}
async function renderFriends() {
  const rows = await friendRows();
  const incoming = rows.filter(r=>r.status==="pending" && r.friendId===me.$id);
  const accepted = rows.filter(r=>r.status==="accepted");
  const requests = $("#friend-requests");
  requests.replaceChildren();
  if (!incoming.length) requests.innerHTML = '<p class="muted-small">No new requests.</p>';
  for (const row of incoming) {
    const p = await profileFor(row.userId);
    const item = document.createElement("div"); item.className="social-person";
    const label = document.createElement("span"); label.textContent=profileLabel(p);
    const actions = document.createElement("div"); actions.className="person-actions";
    const accept=document.createElement("button");accept.className="tiny-button";accept.textContent="Accept";
    accept.onclick=async()=>{try{await db.updateRow({databaseId:CONFIG.database,tableId:CONFIG.tables.friends,rowId:row.$id,data:{status:"accepted"}});await renderFriends();await renderGroupOptions();setStatus("Friend request accepted.");}catch(e){setStatus(e.message,true)}};
    const decline=document.createElement("button");decline.className="tiny-button";decline.textContent="Decline";
    decline.onclick=async()=>{try{await db.deleteRow({databaseId:CONFIG.database,tableId:CONFIG.tables.friends,rowId:row.$id});await renderFriends();setStatus("Request declined.");}catch(e){setStatus(e.message,true)}};
    actions.append(accept,decline);item.append(label,actions);requests.append(item);
  }
  const target=$("#friends-list");target.replaceChildren();
  if (!accepted.length) target.innerHTML='<p class="muted-small">No friends yet. Search for an Social username above.</p>';
  for (const row of accepted) {
    const friendId=row.userId===me.$id?row.friendId:row.userId;
    const p=await profileFor(friendId);
    const item=document.createElement("div");item.className="social-person";
    const open=document.createElement("button");open.className="friend-open";open.textContent=profileLabel(p);
    open.onclick=()=>openDirect(friendId,p);
    const block=document.createElement("button");block.className="tiny-button quiet";block.textContent="Block";
    block.onclick=async()=>{if(!confirm("Block this friend? You will no longer be able to chat."))return;try{await db.updateRow({databaseId:CONFIG.database,tableId:CONFIG.tables.friends,rowId:row.$id,data:{status:"blocked"}});await renderFriends();await renderGroupOptions();setStatus("Friend blocked.");}catch(e){setStatus(e.message,true)}};
    item.append(open,block);target.append(item);
  }
  await renderGroupOptions();
}
async function renderGroupOptions() {
  const target=$("#group-friend-options");target.replaceChildren();
  const rows=(await friendRows()).filter(r=>r.status==="accepted");
  if (!rows.length) {target.innerHTML='<p class="muted-small">Accept or add friends to create a group.</p>';return}
  for (const row of rows) {
    const id=row.userId===me.$id?row.friendId:row.userId;
    const p=await profileFor(id);
    const label=document.createElement("label");label.className="group-option";
    const input=document.createElement("input");input.type="checkbox";input.value=id;
    const span=document.createElement("span");span.textContent=profileLabel(p);
    label.append(input,span);target.append(label);
  }
}
$("#friend-search-form").addEventListener("submit",async event=>{
  event.preventDefault();const username=$("#friend-search").value.trim().toLowerCase();
  const status=$("#friend-search-status"),result=$("#friend-search-result");status.textContent="";result.replaceChildren();
  if(!/^[a-z0-9_]{3,24}$/.test(username)){status.textContent="Use a username with 3–24 letters, numbers, or underscores.";return}
  try{
    const found=await list(CONFIG.tables.profiles,[Query.equal("username",username)],2);
    if(!found.length){status.textContent="No Social member found with that username.";return}
    const person=found[0];
    if(person.userId===me.$id){status.textContent="That's your own account.";return}
    const existing=(await friendRows()).find(r=>(r.userId===me.$id&&r.friendId===person.userId)||(r.userId===person.userId&&r.friendId===me.$id));
    const label=document.createElement("span");label.textContent=profileLabel(person);result.append(label);
    if(existing){status.textContent=existing.status==="accepted"?"You're already friends.":existing.status==="pending"?"A request is already pending.":"This connection is blocked.";return}
    const button=document.createElement("button");button.className="tiny-button";button.textContent="Send friend request";
    button.onclick=async()=>{button.disabled=true;try{await db.createRow({databaseId:CONFIG.database,tableId:CONFIG.tables.friends,rowId:ID.unique(),data:{userId:me.$id,friendId:person.userId,status:"pending"},permissions:[Permission.read(Role.user(me.$id)),Permission.read(Role.user(person.userId)),Permission.update(Role.user(me.$id)),Permission.update(Role.user(person.userId)),Permission.delete(Role.user(me.$id)),Permission.delete(Role.user(person.userId))]});status.textContent="Friend request sent.";button.remove();}catch(e){status.textContent=e.message;button.disabled=false}};
    result.append(button);
  }catch(e){status.textContent=e.message||"Couldn't search right now."}
});
async function getMembers(conversationId) {
  return list(CONFIG.tables.members,[Query.equal("conversationId",conversationId)],100);
}
async function createConversation(type,name,userIds) {
  const members=[...new Set([me.$id,...userIds])];
  const created=await db.createRow({
    databaseId:CONFIG.database,tableId:CONFIG.tables.conversations,rowId:ID.unique(),
    data:{type,name:name||"",createdBy:me.$id},
    permissions:rowPermissions(members,me.$id,type==="group")
  });
  for(const userId of members){
    await db.createRow({
      databaseId:CONFIG.database,tableId:CONFIG.tables.members,rowId:ID.unique(),
      data:{conversationId:created.$id,userId,role:userId===me.$id?"owner":"member"},
      permissions:[...members.map(id=>Permission.read(Role.user(id))),...(type==="group"?[Permission.read(Role.team(ADMIN_TEAM_ID))]:[]),Permission.delete(Role.user(userId)),Permission.update(Role.user(me.$id))]
    });
  }
  return created;
}
async function openDirect(friendId,friendProfile) {
  try {
    setStatus("Opening chat…");
    const ownMemberships=await list(CONFIG.tables.members,[Query.equal("userId",me.$id)],100);
    for(const membership of ownMemberships){
      const conversation=await db.getRow({databaseId:CONFIG.database,tableId:CONFIG.tables.conversations,rowId:membership.conversationId}).catch(()=>null);
      if(!conversation||conversation.type!=="direct")continue;
      const members=await getMembers(conversation.$id);
      if(members.some(m=>m.userId===friendId)){await selectChat(conversation,friendId);return}
    }
    const conversation=await createConversation("direct","",[friendId]);
    await selectChat(conversation,friendId);
    await loadChats();
    setStatus("");
  }catch(e){setStatus(e.message||"Couldn't open this chat.",true)}
}
async function selectChat(conversation,friendId) {
  const members=await getMembers(conversation.$id);
  if(!members.some(m=>m.userId===me.$id))throw new Error("You are not a member of this conversation.");
  const ids=members.map(m=>m.userId);
  let title=conversation.name||"Group chat";
  if(conversation.type==="direct"){
    const other=ids.find(id=>id!==me.$id)||friendId;
    title=profileLabel(await profileFor(other));
  }
  activeChat={conversation,memberIds:ids};
  $("#chat-heading").textContent=title;
  $("#chat-empty").hidden=true;$("#chat-active").hidden=false;
  await renderMessages();
}
async function loadChats() {
  const target=$("#conversation-list");target.replaceChildren();
  try{
    const memberships=await list(CONFIG.tables.members,[Query.equal("userId",me.$id)],100);
    const conversations=[];
    for(const m of memberships){const c=await db.getRow({databaseId:CONFIG.database,tableId:CONFIG.tables.conversations,rowId:m.conversationId}).catch(()=>null);if(c)conversations.push(c)}
    conversations.sort((a,b)=>String(b.$updatedAt||b.$createdAt).localeCompare(String(a.$updatedAt||a.$createdAt)));
    if(!conversations.length){target.innerHTML='<p class="muted-small">No chats yet. Open a friend or create a group.</p>';return}
    for(const c of conversations){
      const members=await getMembers(c.$id);
      const other=members.find(m=>m.userId!==me.$id);
      const p=other?await profileFor(other.userId):null;
      const label=c.type==="group"?(c.name||"Group chat"):safeName(p);
      const button=document.createElement("button");button.className="conversation-button";button.textContent=(c.type==="group"?"👥 ":"💬 ")+label;
      button.onclick=()=>selectChat(c,other&&other.userId);
      target.append(button);
    }
  }catch(e){target.textContent=e.message||"Couldn't load chats."}
}
async function renderMessages() {
  if(!activeChat)return;
  const target=$("#message-list");target.replaceChildren();
  try{
    const rows=await list(CONFIG.tables.messages,[Query.equal("conversationId",activeChat.conversation.$id),Query.orderAsc("$createdAt")],100);
    for(const row of rows){
      if(row.message && row.message.startsWith("[[SOCIAL_CALL]]")) continue;
      const item=document.createElement("div");item.className="chat-message"+(row.senderId===me.$id?" mine":"");
      const sender=await profileFor(row.senderId);
      const who=document.createElement("small");who.textContent=row.senderId===me.$id?"You":safeName(sender);
      const body=document.createElement("p");body.textContent=row.message;
      const time=document.createElement("time");time.textContent=new Date(row.$createdAt).toLocaleString([], {month:"short",day:"numeric",hour:"numeric",minute:"2-digit"});
      item.append(who,body,time);target.append(item);
    }
    target.scrollTop=target.scrollHeight;
  }catch(e){target.textContent=e.message||"Couldn't load messages."}
}
$("#send-message-form").addEventListener("submit",async event=>{
  event.preventDefault();if(!activeChat)return;
  const input=$("#message-input"),message=input.value.trim();if(!message)return;
  const button=event.submitter;button.disabled=true;
  try{
    await db.createRow({
      databaseId:CONFIG.database,tableId:CONFIG.tables.messages,rowId:ID.unique(),
      data:{senderId:me.$id,receiverId:activeChat.conversation.type==="group"?"group":(activeChat.memberIds.find(id=>id!==me.$id)||""),message,conversationId:activeChat.conversation.$id},
      permissions:[...activeChat.memberIds.map(id=>Permission.read(Role.user(id))),...(activeChat.conversation.type==="group"?[Permission.read(Role.team(ADMIN_TEAM_ID))]:[])]
    });
    input.value="";await renderMessages();
  }catch(e){setStatus(e.message||"Message could not be sent.",true)}
  finally{button.disabled=false;input.focus()}
});
$("#group-form").addEventListener("submit",async event=>{
  event.preventDefault();
  const name=$("#group-name").value.trim();
  const selected=[...$("#group-friend-options").querySelectorAll("input:checked")].map(input=>input.value);
  if(name.length<2){$("#group-status").textContent="Group names need at least 2 characters.";return}
  if(selected.length<2){$("#group-status").textContent="Choose at least two friends for a group chat.";return}
  const button=event.submitter;button.disabled=true;
  try{const c=await createConversation("group",name,selected);$("#group-name").value="";$("#group-friend-options").querySelectorAll("input").forEach(input=>input.checked=false);$("#group-status").textContent="Group created!";await loadChats();await selectChat(c);}
  catch(e){$("#group-status").textContent=e.message||"Couldn't create group."}
  finally{button.disabled=false}
});
$("#refresh-chats").addEventListener("click",async()=>{await renderFriends();await loadChats();if(activeChat)await renderMessages()});
async function start() {
  try{me=await account.get()}catch{$("#messages-login").hidden=false;return}
  $("#messages-app").hidden=false;
  let stage="checking your Social profile";
  try{
    await ensureMyProfile();
    stage="loading your friends";
    await renderFriends();
    stage="loading your conversations";
    await loadChats();
    setStatus("Signed in as @"+myProfile.username+".");
  } catch(e) {
    console.error("Social Messages setup failed during: "+stage,e);
    const detail=[e.message||"Unknown Appwrite error",e.code?" (code "+e.code+")":"",e.type?" ["+e.type+"]":""].join("");
    setStatus("Setup error while "+stage+": "+detail,true);
  }
}
start();