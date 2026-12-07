import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Server } from "socket.io";
import { generateVoxelWorld, WORLD_SEED, WORLD_VERSION, WORLD_RADIUS, VILLAGE_SPAWN, VILLAGE_GROUND } from "./terrain-generator.js";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const HOST = "0.0.0.0";
const PORT = Number(process.env.PORT || 10000);
const MAX_PLAYERS_PER_ROOM = 12;
const MAX_ROOMS = 40;
const MAX_BLOCK_CHANGES_PER_ROOM = 4000;
const MOVE_RATE_MS = 70;
const CHAT_RATE_MS = 750;
const BLOCK_TYPES = new Set([
  "grass","dirt","stone","wood","leaves","sand","brick","glass","water",
  "cobble","planks","snow","ice","crystal"
]);

const baseWorld = generateVoxelWorld({ seed: WORLD_SEED, radius: WORLD_RADIUS }).blocks;
const rooms = new Map();

const MIME = {
  ".html":"text/html; charset=utf-8",
  ".js":"text/javascript; charset=utf-8",
  ".mjs":"text/javascript; charset=utf-8",
  ".css":"text/css; charset=utf-8",
  ".json":"application/json; charset=utf-8",
  ".png":"image/png",
  ".jpg":"image/jpeg",
  ".jpeg":"image/jpeg",
  ".svg":"image/svg+xml",
  ".ico":"image/x-icon",
  ".bbmodel":"application/json; charset=utf-8",
  ".md":"text/markdown; charset=utf-8"
};

function json(res,status,body) {
  res.writeHead(status,{
    "Content-Type":"application/json; charset=utf-8",
    "Cache-Control":"no-store",
    "X-Content-Type-Options":"nosniff"
  });
  res.end(JSON.stringify(body));
}

function safeName(value) {
  const name=String(value||"Explorateur")
    .replace(/[<>"'&]/g,"")
    .replace(/[\u0000-\u001f\u007f]/g,"")
    .trim()
    .slice(0,16);
  return name || "Explorateur";
}

function safeRoom(value) {
  const room=String(value||"VILLAGE").toUpperCase().replace(/[^A-Z0-9_-]/g,"").slice(0,16);
  return room.length>=3 ? room : "VILLAGE";
}

function getRoom(code) {
  let room=rooms.get(code);
  if(!room) {
    if(rooms.size>=MAX_ROOMS) {
      const oldest=[...rooms.entries()].find(([,candidate])=>candidate.players.size===0);
      if(oldest) rooms.delete(oldest[0]);
      else return null;
    }
    room={players:new Map(),changes:new Map(),createdAt:Date.now()};
    rooms.set(code,room);
  }
  return room;
}

function safeCoordinate(value,min,max) {
  const n=Number(value);
  if(!Number.isFinite(n)) return null;
  if(n<min||n>max) return null;
  return n;
}

function parseBlockPosition(data) {
  if(!data||typeof data!=="object") return null;
  const x=safeCoordinate(data.x,-WORLD_RADIUS,WORLD_RADIUS);
  const y=safeCoordinate(data.y,-5,48);
  const z=safeCoordinate(data.z,-WORLD_RADIUS,WORLD_RADIUS);
  if(x===null||y===null||z===null) return null;
  if(!Number.isInteger(x)||!Number.isInteger(y)||!Number.isInteger(z)) return null;
  return {x,y,z,key:String(x)+","+String(y)+","+String(z)};
}

function currentBlock(room,key) {
  if(room.changes.has(key)) return room.changes.get(key);
  return baseWorld.get(key) || null;
}

async function serveStatic(req,res) {
  let pathname;
  try {
    pathname=decodeURIComponent(new URL(req.url||"/","http://localhost").pathname);
  } catch {
    json(res,400,{error:"URL invalide"}); return;
  }
  if(pathname==="/") pathname="/index.html";
  const file=path.resolve(ROOT,"."+pathname);
  if(file!==ROOT&&!file.startsWith(ROOT+path.sep)) {
    json(res,403,{error:"Accès refusé"}); return;
  }
  try {
    const stat=await fs.stat(file);
    if(!stat.isFile()) throw new Error("not a file");
    const content=await fs.readFile(file);
    const ext=path.extname(file).toLowerCase();
    res.writeHead(200,{
      "Content-Type":MIME[ext]||"application/octet-stream",
      "Cache-Control":ext===".html"?"no-store":"public, max-age=300",
      "X-Content-Type-Options":"nosniff"
    });
    res.end(content);
  } catch {
    json(res,404,{error:"Fichier introuvable"});
  }
}

const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url||"/","http://localhost");
  if(req.method==="GET"&&url.pathname==="/healthz") {
    json(res,200,{
      ok:true,
      game:"BLOCKLAND",
      worldVersion:WORLD_VERSION,
      worldSeed:WORLD_SEED,
      players:[...rooms.values()].reduce((sum,r)=>sum+r.players.size,0),
      rooms:rooms.size
    });
    return;
  }
  if(req.method==="GET"&&url.pathname==="/api/world") {
    json(res,200,{
      seed:WORLD_SEED,
      version:WORLD_VERSION,
      radius:WORLD_RADIUS,
      spawn:{x:VILLAGE_SPAWN.x,y:VILLAGE_GROUND-0.5+0.035,z:VILLAGE_SPAWN.z}
    });
    return;
  }
  if(req.method==="GET"||req.method==="HEAD") {
    await serveStatic(req,res);
    return;
  }
  json(res,405,{error:"Méthode non autorisée"});
});

const io=new Server(server,{
  serveClient:true,
  maxHttpBufferSize:100_000,
  pingInterval:25_000,
  pingTimeout:20_000,
  transports:["websocket","polling"],
  allowUpgrades:true
});

io.on("connection",socket=>{
  const auth=socket.handshake.auth||{};
  const roomCode=safeRoom(auth.room);
  const room=getRoom(roomCode);
  if(!room||room.players.size>=MAX_PLAYERS_PER_ROOM) {
    socket.emit("room:error",{message:"Ce salon est complet. Essaie un autre code de salon."});
    socket.disconnect(true);
    return;
  }

  const profile={
    id:socket.id,
    name:safeName(auth.name),
    room:roomCode,
    skin:"blockland-explorer",
    position:{
      x:VILLAGE_SPAWN.x,
      y:VILLAGE_GROUND-0.5+0.035,
      z:VILLAGE_SPAWN.z
    },
    yaw:0,
    joinedAt:Date.now()
  };

  room.players.set(socket.id,{profile,lastMoveAt:Date.now(),lastChatAt:0});
  socket.join(roomCode);

  socket.emit("world:welcome",{
    selfId:socket.id,
    room:roomCode,
    seed:WORLD_SEED,
    version:WORLD_VERSION,
    players:[...room.players.values()].map(item=>item.profile),
    blockChanges:[...room.changes.entries()]
  });
  socket.to(roomCode).emit("player:joined",profile);

  socket.on("player:move",data=>{
    const entry=room.players.get(socket.id);
    if(!entry||!data||typeof data!=="object") return;
    const now=Date.now();
    if(now-entry.lastMoveAt<MOVE_RATE_MS) return;

    const x=safeCoordinate(data.x,-WORLD_RADIUS,WORLD_RADIUS);
    const y=safeCoordinate(data.y,-10,42);
    const z=safeCoordinate(data.z,-WORLD_RADIUS,WORLD_RADIUS);
    const yaw=safeCoordinate(data.yaw,-100,100);
    if(x===null||y===null||z===null||yaw===null) return;

    const previous=entry.profile.position;
    const elapsed=Math.max(0.07,(now-entry.lastMoveAt)/1000);
    const horizontalDistance=Math.hypot(x-previous.x,z-previous.z);
    const allowedDistance=Math.max(1.6,elapsed*10+0.4);
    if(entry.lastMoveAt&&horizontalDistance>allowedDistance) return;

    entry.lastMoveAt=now;
    entry.profile.position={x,y,z};
    entry.profile.yaw=yaw;
    socket.to(roomCode).volatile.emit("player:moved",{
      id:socket.id,x,y,z,yaw,at:now
    });
  });

  socket.on("chat:send",data=>{
    const entry=room.players.get(socket.id);
    if(!entry) return;
    const now=Date.now();
    if(now-entry.lastChatAt<CHAT_RATE_MS) return;
    const text=String(data?.text||"")
      .replace(/[\u0000-\u001f\u007f]/g," ")
      .trim()
      .slice(0,180);
    if(!text) return;
    entry.lastChatAt=now;
    io.to(roomCode).emit("chat:message",{
      id:socket.id,
      name:entry.profile.name,
      text,
      at:now
    });
  });

  socket.on("block:break",data=>{
    const pos=parseBlockPosition(data);
    if(!pos||pos.y<=-2) return;
    const playerPosition=room.players.get(socket.id)?.profile.position;
    if(!playerPosition||Math.hypot(pos.x-playerPosition.x,pos.y-playerPosition.y,pos.z-playerPosition.z)>7.5) return;
    const existing=currentBlock(room,pos.key);
    if(!existing||existing==="water") return;
    if(!room.changes.has(pos.key)&&room.changes.size>=MAX_BLOCK_CHANGES_PER_ROOM) {
      socket.emit("room:error",{message:"Limite de modifications de blocs atteinte dans ce salon."});
      return;
    }
    room.changes.set(pos.key,null);
    socket.to(roomCode).emit("block:changed",{x:pos.x,y:pos.y,z:pos.z,type:null,by:socket.id});
  });

  socket.on("block:place",data=>{
    const pos=parseBlockPosition(data);
    const type=String(data?.type||"");
    if(!pos||!BLOCK_TYPES.has(type)) return;
    const playerPosition=room.players.get(socket.id)?.profile.position;
    if(!playerPosition||Math.hypot(pos.x-playerPosition.x,pos.y-playerPosition.y,pos.z-playerPosition.z)>7.5) return;
    if(currentBlock(room,pos.key)) return;
    if(room.changes.size>=MAX_BLOCK_CHANGES_PER_ROOM&&!room.changes.has(pos.key)) {
      socket.emit("room:error",{message:"Limite de modifications de blocs atteinte dans ce salon."});
      return;
    }
    room.changes.set(pos.key,type);
    socket.to(roomCode).emit("block:changed",{x:pos.x,y:pos.y,z:pos.z,type,by:socket.id});
  });

  socket.on("disconnect",()=>{
    if(!room.players.has(socket.id)) return;
    room.players.delete(socket.id);
    socket.to(roomCode).emit("player:left",{id:socket.id});
  });
});

server.listen(PORT,HOST,()=>{
  console.log("BLOCKLAND multiplayer server listening on "+HOST+":"+PORT);
  console.log("World "+WORLD_VERSION+" / seed "+WORLD_SEED+" / "+baseWorld.size+" fixed blocks");
});

process.on("SIGTERM",()=>{
  io.close();
  server.close(()=>process.exit(0));
});
