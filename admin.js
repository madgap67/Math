// Read-only group chat overview. Appwrite team permissions enforce access.
const CONFIG = {
  endpoint: "https://nyc.cloud.appwrite.io/v1",
  project: "6b1361750013d48b2ff9",
  database: "6b1368a9003d55423434",
  team: "6b1375e600294489f68d",
  conversations: "6b1371da000b055e221b",
  members: "6b1372820004988110ff",
  messages: "6b136ea40037e23875c2"
};
const {Client,Account,TablesDB,Query} = window.Appwrite;
const client = new Client().setEndpoint(CONFIG.endpoint).setProject(CONFIG.project);
const account = new Account(client);
const db = new TablesDB(client);
const $ = selector => document.querySelector(selector);
function addText(parent, tag, text, className) {
  const el = document.createElement(tag);
  el.textContent = text;
  if (className) el.className = className;
  parent.append(el);
  return el;
}
async function list(table, queries=[]) {
  const result = await db.listRows({databaseId:CONFIG.database,tableId:table,queries:[...queries,Query.limit(100)]});
  return result.rows || [];
}
async function loadGroups() {
  const status = $("#admin-status");
  const target = $("#admin-groups");
  target.replaceChildren();
  status.textContent = "Loading group chats…";
  try {
    const groups = (await list(CONFIG.conversations,[Query.equal("type","group")]))
      .sort((a,b)=>String(b.$updatedAt||b.$createdAt).localeCompare(String(a.$updatedAt||a.$createdAt)));
    if (!groups.length) {
      status.textContent = "No group chats are available yet. New groups will appear here after this update.";
      return;
    }
    status.textContent = groups.length + " group chat(s) found.";
    for (const group of groups) {
      const card = document.createElement("section");
      card.className = "panel social-panel";
      card.style.marginBottom = "16px";
      addText(card,"h2",group.name || "Group chat");
      addText(card,"p","Created by account: " + group.createdBy,"muted-small");
      const members = await list(CONFIG.members,[Query.equal("conversationId",group.$id)]);
      addText(card,"h3","Members ("+members.length+")");
      const memberList = document.createElement("ul");
      for (const member of members) addText(memberList,"li",member.userId+" — "+member.role);
      card.append(memberList);
      const messages = await list(CONFIG.messages,[Query.equal("conversationId",group.$id),Query.orderAsc("$createdAt")]);
      addText(card,"h3","Messages ("+messages.length+")");
      const messageList = document.createElement("div");
      messageList.className = "social-list";
      for (const message of messages) {
        const item = document.createElement("div");
        item.className = "social-person";
        addText(item,"strong","Account: "+message.senderId);
        addText(item,"p",message.message);
        addText(item,"small",new Date(message.$createdAt).toLocaleString(),"muted-small");
        messageList.append(item);
      }
      if (!messages.length) addText(messageList,"p","No messages yet.","muted-small");
      card.append(messageList);
      target.append(card);
    }
  } catch (error) {
    status.textContent = "Access error: " + (error.message || "Your account may not have permission to view group chats.");
  }
}
async function start() {
  try { await account.get(); }
  catch { $("#admin-login").hidden = false; $("#admin-status").textContent = ""; return; }
  await loadGroups();
}
$("#admin-refresh").addEventListener("click",loadGroups);
start();
