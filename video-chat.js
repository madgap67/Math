// One-to-one WebRTC calls using the existing authenticated Appwrite friends and messages tables.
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
const $ = id => document.getElementById(id);
const SIGNAL = "[[SOCIAL_CALL]]";
const CHUNK_SIZE = 1350;
let me = null;
let friends = [];
let activeCall = null;
let pollBusy = false;
const packetParts = new Map();
const seenRows = new Set();

function status(message, error=false) {
  const el=$("call-status");
  el.textContent=message;
  el.classList.toggle("is-error",error);
}
function make(tag, text, className) {
  const el=document.createElement(tag);
  if(text!==undefined) el.textContent=text;
  if(className) el.className=className;
  return el;
}
async function list(table, queries=[], limit=100) {
  const result=await db.listRows({databaseId:CONFIG.database,tableId:table,queries:[...queries,Query.limit(limit)]});
  return result.rows||[];
}
async function profileFor(userId) {
  const rows=await list(CONFIG.tables.profiles,[Query.equal("userId",userId)],1);
  return rows[0]||null;
}
function profileName(p) {
  return p?(p.displayName||p.username||"Social member"):"Social member";
}
async function loadFriends() {
  const [sent,received]=await Promise.all([
    list(CONFIG.tables.friends,[Query.equal("userId",me.$id)],100),
    list(CONFIG.tables.friends,[Query.equal("friendId",me.$id)],100)
  ]);
  const accepted=[...sent,...received].filter(r=>r.status==="accepted");
  const unique=new Map();
  for(const row of accepted) {
    const id=row.userId===me.$id?row.friendId:row.userId;
    if(id!==me.$id) unique.set(id,id);
  }
  friends=[];
  for(const id of unique.keys()) {
    const profile=await profileFor(id);
    friends.push({id,profile});
  }
  const target=$("call-friends");
  target.replaceChildren();
  if(!friends.length) {
    target.append(make("p","No accepted friends yet. Add friends on the Messages page first.","muted-small"));
    return;
  }
  for(const friend of friends) {
    const row=make("div",undefined,"call-friend");
    const info=make("div",undefined,"call-friend-info");
    info.append(make("strong",profileName(friend.profile)));
    info.append(make("small",friend.profile&&friend.profile.username?"@"+friend.profile.username:"Your friend"));
    const button=make("button","Call","primary-button");
    button.type="button";
    button.addEventListener("click",()=>startCall(friend).catch(e=>status(e.message||"Couldn't start call.",true)));
    row.append(info,button);
    target.append(row);
  }
}
async function directConversation(friendId) {
  const own=await list(CONFIG.tables.members,[Query.equal("userId",me.$id)],100);
  for(const membership of own) {
    const conversation=await db.getRow({databaseId:CONFIG.database,tableId:CONFIG.tables.conversations,rowId:membership.conversationId}).catch(()=>null);
    if(!conversation||conversation.type!=="direct") continue;
    const members=await list(CONFIG.tables.members,[Query.equal("conversationId",conversation.$id)],100);
    if(members.some(m=>m.userId===friendId)) return conversation;
  }
  const ids=[me.$id,friendId];
  const conversation=await db.createRow({
    databaseId:CONFIG.database,tableId:CONFIG.tables.conversations,rowId:ID.unique(),
    data:{type:"direct",name:"",createdBy:me.$id},
    permissions:[
      ...ids.map(id=>Permission.read(Role.user(id))),
      Permission.update(Role.user(me.$id)),
      Permission.delete(Role.user(me.$id))
    ]
  });
  for(const id of ids) {
    await db.createRow({
      databaseId:CONFIG.database,tableId:CONFIG.tables.members,rowId:ID.unique(),
      data:{conversationId:conversation.$id,userId:id,role:id===me.$id?"owner":"member"},
      permissions:[
        ...ids.map(uid=>Permission.read(Role.user(uid))),
        Permission.delete(Role.user(id)),
        Permission.update(Role.user(me.$id))
      ]
    });
  }
  return conversation;
}
function encode(value) {
  const bytes=new TextEncoder().encode(JSON.stringify(value));
  let binary="";
  bytes.forEach(b=>binary+=String.fromCharCode(b));
  return btoa(binary);
}
function decode(value) {
  const binary=atob(value);
  const bytes=Uint8Array.from(binary,c=>c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}
async function sendPacket(call, kind, data={}) {
  const encoded=encode({callId:call.id,kind,data});
  const total=Math.ceil(encoded.length/CHUNK_SIZE);
  for(let i=0;i<total;i++) {
    const message=SIGNAL+call.id+"|"+kind+"|"+i+"|"+total+"|"+encoded.slice(i*CHUNK_SIZE,(i+1)*CHUNK_SIZE);
    await db.createRow({
      databaseId:CONFIG.database,tableId:CONFIG.tables.messages,rowId:ID.unique(),
      data:{senderId:me.$id,receiverId:call.peerId,message,conversationId:call.conversationId},
      permissions:[Permission.read(Role.user(me.$id)),Permission.read(Role.user(call.peerId))]
    });
  }
}
function attachStream(stream, local=true) {
  const video=$(local?"local-video":"remote-video");
  video.srcObject=stream;
  video.muted=local;
  video.play().catch(()=>{});
}
function makePeer(call) {
  const pc=new RTCPeerConnection({
    iceServers:[{urls:"stun:stun.l.google.com:19302"},{urls:"stun:stun.cloudflare.com:3478"}]
  });
  call.pc=pc;
  if(call.localStream) call.localStream.getTracks().forEach(track=>pc.addTrack(track,call.localStream));
  pc.ontrack=event=>{
    const stream=event.streams&&event.streams[0];
    if(stream) {call.remoteStream=stream;attachStream(stream,false);$("video-stage").hidden=false;}
  };
  pc.onicecandidate=event=>{
    if(event.candidate&&activeCall===call) sendPacket(call,"candidate",{candidate:event.candidate.toJSON()}).catch(e=>status("Connection signal failed: "+e.message,true));
  };
  pc.onconnectionstatechange=()=>{
    if(activeCall!==call)return;
    if(pc.connectionState==="connected") status("Connected. You are on a private one-to-one call.");
    else if(pc.connectionState==="failed") status("Could not connect. This network may require a TURN relay service.",true);
    else if(pc.connectionState==="disconnected") status("Connection interrupted. Trying to reconnect…");
  };
  return pc;
}
async function getMedia() {
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia) {
    throw new Error("Camera and microphone require HTTPS and a supported browser.");
  }
  return navigator.mediaDevices.getUserMedia({video:true,audio:true});
}
function showCallControls() {
  $("call-controls").hidden=false;
  $("video-stage").hidden=false;
  $("call-friends-panel").hidden=true;
}
function cleanupCall() {
  if(!activeCall)return;
  const call=activeCall;
  activeCall=null;
  if(call.pc) {call.pc.ontrack=null;call.pc.onicecandidate=null;call.pc.close();}
  if(call.localStream) call.localStream.getTracks().forEach(t=>t.stop());
  if(call.remoteStream) call.remoteStream.getTracks().forEach(t=>t.stop());
  $("local-video").srcObject=null;
  $("remote-video").srcObject=null;
  $("video-stage").hidden=true;
  $("call-controls").hidden=true;
  $("call-friends-panel").hidden=false;
  $("incoming-call").hidden=true;
  $("call-actions").hidden=true;
  $("camera-toggle").textContent="Turn camera off";
  $("mic-toggle").textContent="Mute microphone";
}
async function startCall(friend) {
  if(activeCall) throw new Error("Finish your current call first.");
  if(!friend.profile) throw new Error("Couldn't load this friend's profile.");
  if(!confirm("Start a video call with "+profileName(friend.profile)+"? Your camera and microphone will turn on after you confirm.")) return;
  status("Requesting camera and microphone permission…");
  const stream=await getMedia();
  const conversation=await directConversation(friend.id);
  const call={id:crypto.randomUUID(),peerId:friend.id,peerName:profileName(friend.profile),conversationId:conversation.$id,localStream:stream,remoteStream:null,pc:null,role:"caller",remoteDescription:false,queuedCandidates:[]};
  activeCall=call;
  attachStream(stream,true);
  showCallControls();
  $("call-title").textContent="Calling "+call.peerName;
  status("Calling "+call.peerName+"… waiting for them to answer.");
  const pc=makePeer(call);
  const offer=await pc.createOffer();
  await pc.setLocalDescription(offer);
  await sendPacket(call,"invite",{from:me.$id,name:me.name||"Social member"});
  await sendPacket(call,"offer",{description:pc.localDescription});
}
function showIncoming(call) {
  $("incoming-call").hidden=false;
  $("incoming-name").textContent=call.peerName+" is calling";
  $("call-actions").hidden=false;
  $("accept-call").disabled=true;
  $("accept-call").onclick=()=>acceptCall(call).catch(e=>status(e.message||"Couldn't accept call.",true));
  $("decline-call").onclick=()=>declineCall(call).catch(e=>status(e.message||"Couldn't decline call.",true));
}
async function acceptCall(call) {
  if(activeCall&&activeCall!==call) throw new Error("Finish your current call first.");
  if(!call.offer) throw new Error("Waiting for the call offer. Try again in a moment.");
  const stream=await getMedia();
  activeCall=call;
  call.localStream=stream;
  call.role="receiver";
  attachStream(stream,true);
  showCallControls();
  $("call-title").textContent="In a call with "+call.peerName;
  status("Connecting to "+call.peerName+"…");
  const pc=makePeer(call);
  await pc.setRemoteDescription(new RTCSessionDescription(call.offer));
  call.remoteDescription=true;
  for(const candidate of call.queuedCandidates) await pc.addIceCandidate(new RTCIceCandidate(candidate));
  call.queuedCandidates=[];
  const answer=await pc.createAnswer();
  await pc.setLocalDescription(answer);
  await sendPacket(call,"answer",{description:pc.localDescription});
  $("incoming-call").hidden=true;
  $("call-actions").hidden=true;
}
async function declineCall(call) {
  await sendPacket(call,"reject");
  incomingCalls.delete(call.id);
  $("incoming-call").hidden=true;
  $("call-actions").hidden=true;
  status("Call declined.");
}
async function handlePacket(packet,senderId,conversationId) {
  const {callId,kind,data}=packet;
  if(kind==="invite") {
    if(activeCall) {
      const busy={id:callId,peerId:senderId,conversationId};
      await sendPacket(busy,"reject");
      return;
    }
    if(activeCall&&activeCall.id===callId)return;
    if(incomingCalls.has(callId))return;
    const profile=await profileFor(senderId);
    const call={id:callId,peerId:senderId,peerName:profileName(profile),conversationId,offer:null,queuedCandidates:[],pc:null,localStream:null};
    incomingCalls.set(callId,call);
    showIncoming(call);
    status("Incoming video call from "+call.peerName+".");
    return;
  }
  const call=activeCall&&activeCall.id===callId?activeCall:incomingCalls.get(callId);
  if(!call)return;
  if(kind==="offer") {
    call.offer=data.description;
    if(incomingCalls.has(callId)) {
      $("incoming-name").textContent=call.peerName+" is calling — ready to answer";
      $("accept-call").disabled=false;
    }
  } else if(kind==="answer"&&activeCall===call&&call.pc&&!call.remoteDescription) {
    await call.pc.setRemoteDescription(new RTCSessionDescription(data.description));
    call.remoteDescription=true;
    for(const candidate of call.queuedCandidates) await call.pc.addIceCandidate(new RTCIceCandidate(candidate));
    call.queuedCandidates=[];
  } else if(kind==="candidate") {
    if(call.pc&&call.remoteDescription) await call.pc.addIceCandidate(new RTCIceCandidate(data.candidate));
    else call.queuedCandidates.push(data.candidate);
  } else if(kind==="reject") {
    if(activeCall===call) {cleanupCall();status(call.peerName+" declined the call.");}
    incomingCalls.delete(callId);
  } else if(kind==="hangup") {
    if(activeCall===call) {cleanupCall();status(call.peerName+" ended the call.");}
    incomingCalls.delete(callId);
  }
}
const incomingCalls=new Map();
async function pollSignals() {
  if(!me||pollBusy)return;
  pollBusy=true;
  try {
    const rows=await list(CONFIG.tables.messages,[Query.equal("receiverId",me.$id),Query.orderDesc("$createdAt")],100);
    for(const row of rows.reverse()) {
      if(seenRows.has(row.$id)||!row.message||!row.message.startsWith(SIGNAL))continue;
      seenRows.add(row.$id);
      const raw=row.message.slice(SIGNAL.length);
      const first=raw.indexOf("|"),second=raw.indexOf("|",first+1),third=raw.indexOf("|",second+1),fourth=raw.indexOf("|",third+1);
      if(first<0||second<0||third<0||fourth<0)continue;
      const id=raw.slice(0,first),kind=raw.slice(first+1,second);
      const index=Number(raw.slice(second+1,third)),total=Number(raw.slice(third+1,fourth));
      const chunk=raw.slice(fourth+1);
      const key=id+"|"+kind;
      if(!packetParts.has(key))packetParts.set(key,{total,parts:[]});
      const bucket=packetParts.get(key);bucket.parts[index]=chunk;
      if(bucket.parts.filter(x=>typeof x==="string").length===bucket.total) {
        packetParts.delete(key);
        const packet=decode(bucket.parts.join(""));
        const friend= friends.find(f=>f.id===row.senderId);
        if(!friend) continue;
        await handlePacket(packet,row.senderId,row.conversationId);
      }
    }
  } catch(e) {
    status("Call connection check failed: "+(e.message||"Check your connection."),true);
  } finally {pollBusy=false;}
}
$("end-call").addEventListener("click",async()=>{
  const call=activeCall;
  if(!call)return;
  try{await sendPacket(call,"hangup");}catch(e){status("Ending call…");}
  cleanupCall();
  status("Call ended.");
});
$("mic-toggle").addEventListener("click",()=>{
  if(!activeCall||!activeCall.localStream)return;
  const track=activeCall.localStream.getAudioTracks()[0];
  if(!track)return;
  track.enabled=!track.enabled;
  $("mic-toggle").textContent=track.enabled?"Mute microphone":"Unmute microphone";
});
$("camera-toggle").addEventListener("click",()=>{
  if(!activeCall||!activeCall.localStream)return;
  const track=activeCall.localStream.getVideoTracks()[0];
  if(!track)return;
  track.enabled=!track.enabled;
  $("camera-toggle").textContent=track.enabled?"Turn camera off":"Turn camera on";
});
$("refresh-call-friends").addEventListener("click",()=>loadFriends().then(()=>status("Friends list refreshed.")).catch(e=>status(e.message,true)));
async function start() {
  try {me=await account.get();}
  catch {$("call-login").hidden=false;status("Log in to make video calls.");return;}
  $("call-login").hidden=true;
  $("call-friends-panel").hidden=false;
  try {await loadFriends();status("Choose an accepted friend to call.");}
  catch(e){status("Couldn't load your friends: "+e.message,true);return;}
  await pollSignals();
  setInterval(pollSignals,1800);
}
window.addEventListener("beforeunload",()=>{
  if(activeCall) {
    if(activeCall.localStream)activeCall.localStream.getTracks().forEach(t=>t.stop());
    if(activeCall.pc)activeCall.pc.close();
  }
});
start();
