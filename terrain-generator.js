// BLOCKLAND — monde fixe, dessiné par règles déterministes.
// Aucun Math.random, aucun bruit aléatoire : seed, relief, arbres et bâtiments sont fixes.

export const WORLD_SEED = 31415926;
export const WORLD_VERSION = "atlas-1";
export const VILLAGE_GROUND = 7;
export const VILLAGE_SPAWN = Object.freeze({ x: 0, z: 8 });
export const WORLD_RADIUS = 64;

const VALID_BLOCKS = new Set([
  "grass","dirt","stone","wood","leaves","sand","brick","glass","water",
  "cobble","planks","snow","ice","crystal"
]);

const TREE_PLAN = [
  [-20,-18,"oak"],[-24,-24,"oak"],[-30,-14,"oak"],[-34,-26,"oak"],[-26,-34,"oak"],
  [-18,-30,"pine"],[-40,-18,"pine"],[-40,-30,"pine"],[-29,-42,"pine"],[-14,-42,"pine"],
  [-24,12,"oak"],[-34,10,"oak"],[-42,18,"oak"],[-30,27,"oak"],[-42,35,"pine"],
  [-20,37,"pine"],[-14,25,"oak"],[-50,0,"pine"],[-48,-12,"pine"],[-51,27,"pine"],
  [15,-42,"pine"],[25,-42,"pine"],[39,-37,"pine"],[48,-28,"pine"],[52,-12,"pine"]
];

const LAKES = [
  { x:-29, z:-4, rx:12, rz:8, level:6, depth:4 },
  { x:27, z:31, rx:6, rz:4, level:8, depth:3 }
];

function clamp(n,min,max) { return Math.max(min,Math.min(max,n)); }
function smooth(t) { return t*t*(3-2*t); }

function lakeAt(x,z) {
  let best=null;
  for(const lake of LAKES) {
    const dx=(x-lake.x)/lake.rx;
    const dz=(z-lake.z)/lake.rz;
    const d=dx*dx+dz*dz;
    if(d>=1) continue;
    const depth=Math.round(lake.depth*smooth(1-Math.sqrt(d)));
    if(depth>0&&(!best||depth>best.depth)) best={...lake,depth};
  }
  return best;
}

export function biomeAt(x,z) {
  if(z < -27) return "snow";
  if(x > 23 && z > -12) return "desert";
  if(x < -15 || (z > 25 && x < 20)) return "forest";
  return "plains";
}

export function heightAt(x,z) {
  // La place du village est un plateau construit, pas un résultat de génération aléatoire.
  if(Math.abs(x)<=11&&Math.abs(z)<=11) return VILLAGE_GROUND;

  const rolling =
    Math.sin((x+13)*0.092)*1.35 +
    Math.cos((z-8)*0.084)*1.55 +
    Math.sin((x+z)*0.061)*0.85;

  // Crête principale à l'est et montagnes froides au nord-ouest.
  const eastRidge =
    Math.max(0,1-Math.abs(x-34)/17) *
    Math.max(0,1-Math.abs(z+24)/22) * 10;
  const northRidge =
    Math.max(0,1-Math.abs(z+38)/13) *
    Math.max(0,1-Math.abs(x+13)/27) * 7;

  const lake=lakeAt(x,z);
  const lakeFloor=lake?lake.depth:0;
  let height=Math.round(7+rolling+eastRidge+northRidge-lakeFloor);

  if(biomeAt(x,z)==="snow") height+=2;
  if(biomeAt(x,z)==="desert") height=Math.round(height*0.8+2);
  return clamp(height,3,22);
}

export function generateVoxelWorld({ seed = WORLD_SEED, radius = WORLD_RADIUS } = {}) {
  // Refuser silencieusement les graines inconnues : le monde BLOCKLAND est fixe.
  const fixedSeed=WORLD_SEED;
  const blocks=new Map();

  function setBlock(x,y,z,type) {
    if(Math.abs(x)>radius||Math.abs(z)>radius||y < -5||y>48) return;
    if(!VALID_BLOCKS.has(type)) throw new Error("Unknown voxel material: "+type);
    blocks.set(String(x)+","+String(y)+","+String(z),type);
  }
  function fillColumn(x,z) {
    const h=heightAt(x,z);
    const biome=biomeAt(x,z);
    const top=biome==="desert"?"sand":(biome==="snow"?"snow":"grass");
    for(let y=-3;y<h;y++) {
      let type="stone";
      if(y===h-1) type=top;
      else if(y>=h-4) type=(biome==="desert"?"sand":"dirt");
      setBlock(x,y,z,type);
    }
    const lake=lakeAt(x,z);
    if(lake&&h<lake.level) {
      for(let y=h;y<lake.level;y++) setBlock(x,y,z,"water");
    }
  }

  // Couche de terrain entièrement déterministe.
  for(let x=-radius;x<=radius;x++) {
    for(let z=-radius;z<=radius;z++) fillColumn(x,z);
  }

  function buildTree(cx,cz,kind="oak") {
    const ground=heightAt(cx,cz);
    if(biomeAt(cx,cz)==="desert"||ground<3) return;
    const trunkHeight=kind==="pine"?5:4;
    for(let y=0;y<trunkHeight;y++) setBlock(cx,ground+y,cz,"wood");
    const crown=ground+trunkHeight-1;
    if(kind==="pine") {
      const layers=[2,2,1,1];
      for(let layer=0;layer<layers.length;layer++) {
        const radius=layers[layer];
        const y=crown-1+layer;
        for(let dx=-radius;dx<=radius;dx++) for(let dz=-radius;dz<=radius;dz++) {
          if(Math.abs(dx)+Math.abs(dz)>radius+1) continue;
          setBlock(cx+dx,y,cz+dz,"leaves");
        }
      }
      setBlock(cx,crown+3,cz,"leaves");
    } else {
      for(let dx=-2;dx<=2;dx++) for(let dz=-2;dz<=2;dz++) {
        for(let dy=-1;dy<=2;dy++) {
          if(Math.abs(dx)+Math.abs(dz)+Math.max(0,dy)>4) continue;
          if(dx===0&&dz===0&&dy<1) continue;
          setBlock(cx+dx,crown+dy,cz+dz,"leaves");
        }
      }
    }
  }

  // La forêt est composée d'emplacements fixés à la main.
  for(const [x,z,kind] of TREE_PLAN) buildTree(x,z,kind);

  function buildHouse(cx,cz,floorY,style="wood") {
    const frontZ=cz<0?cz+2:cz-2;
    for(let dx=-2;dx<=2;dx++) for(let dz=-2;dz<=2;dz++) setBlock(cx+dx,floorY,cz+dz,"planks");
    for(let y=floorY+1;y<=floorY+3;y++) {
      for(let dx=-2;dx<=2;dx++) for(let dz=-2;dz<=2;dz++) {
        if(Math.abs(dx)!==2&&Math.abs(dz)!==2) continue;
        const door=(cx+dx===cx&&cz+dz===frontZ&&y<=floorY+2);
        if(door) continue;
        const window=y===floorY+2&&dz===0&&Math.abs(dx)===2;
        setBlock(cx+dx,y,cz+dz,window?"glass":(style==="stone"?"cobble":"wood"));
      }
    }
    for(let layer=0;layer<3;layer++) {
      const inset=layer, roofY=floorY+4+layer;
      for(let dx=-3+inset;dx<=3-inset;dx++)
        for(let dz=-3+inset;dz<=3-inset;dz++)
          setBlock(cx+dx,roofY,cz+dz,"brick");
    }
    setBlock(cx+2,floorY+5,cz-1,"stone");
    setBlock(cx+2,floorY+6,cz-1,"stone");
    const step=cz<0?1:-1;
    for(let z=frontZ;step>0?z<=0:z>=0;z+=step) setBlock(cx,floorY,z,"cobble");
  }

  function buildWatchtower(cx,cz) {
    const y=heightAt(cx,cz)-1;
    for(let dx=-2;dx<=2;dx++) for(let dz=-2;dz<=2;dz++) setBlock(cx+dx,y,cz+dz,"cobble");
    for(let h=1;h<=8;h++) {
      for(const [dx,dz] of [[-2,-2],[2,-2],[-2,2],[2,2]]) setBlock(cx+dx,y+h,cz+dz,"wood");
      if(h===4) for(let dx=-1;dx<=1;dx++) for(let dz=-1;dz<=1;dz++) setBlock(cx+dx,y+h,cz+dz,"planks");
    }
    for(let dx=-3;dx<=3;dx++) for(let dz=-3;dz<=3;dz++) setBlock(cx+dx,y+9,cz+dz,"planks");
    setBlock(cx,y+10,cz,"crystal");
  }

  function buildMineEntrance(cx,cz) {
    const y=heightAt(cx,cz)-1;
    for(let x=-3;x<=3;x++) {
      setBlock(cx+x,y,cz,"cobble");
      setBlock(cx+x,y+1,cz,"cobble");
      if(Math.abs(x)>=2) {
        setBlock(cx+x,y+2,cz,"cobble");
        setBlock(cx+x,y+3,cz,"cobble");
      }
    }
    for(let h=1;h<=3;h++) {
      setBlock(cx-2,y+h,cz+1,"wood");
      setBlock(cx+2,y+h,cz+1,"wood");
    }
    setBlock(cx,y+1,cz+1,"crystal");
  }

  // Village initial — quatre maisons, une place, routes et puits.
  const floorY=VILLAGE_GROUND-1;
  for(let t=-15;t<=15;t++) {
    for(let w=-1;w<=1;w++) {
      setBlock(w,floorY,t,"cobble");
      setBlock(t,floorY,w,"cobble");
    }
  }
  buildHouse(-7,-7,floorY);
  buildHouse(7,-7,floorY);
  buildHouse(-7,7,floorY);
  buildHouse(7,7,floorY,"stone");

  for(let x=-2;x<=2;x++) for(let z=-2;z<=2;z++) {
    if(Math.abs(x)===2||Math.abs(z)===2) setBlock(x,VILLAGE_GROUND,z,"stone");
  }
  setBlock(0,floorY,0,"water");
  for(let t=-6;t<=6;t++) for(let w=-1;w<=1;w++) {
    setBlock(t,floorY,3+w,"dirt");
    setBlock(t,floorY,-3+w,"dirt");
    setBlock(3+w,floorY,t,"dirt");
    setBlock(-3+w,floorY,t,"dirt");
  }
  // Lampes de la place et panneaux d'entrée.
  for(const [x,z] of [[-5,-5],[5,-5],[-5,5],[5,5]]) {
    setBlock(x,VILLAGE_GROUND,z,"wood");
    setBlock(x,VILLAGE_GROUND+1,z,"crystal");
  }

  // Points d'intérêt fixes : tour de guet, entrée de mine et pont du lac.
  buildWatchtower(36,-24);
  buildMineEntrance(-15,-32);
  for(let x=-30;x<=-22;x++) {
    const z=-3;
    const y=heightAt(x,z);
    setBlock(x,y,z,"planks");
    if(x%2===0) {
      setBlock(x,y-1,z-1,"wood");
      setBlock(x,y-1,z+1,"wood");
    }
  }

  const biomes=["plains","forest","desert","snow"];
  return {
    blocks,heightAt,biomeAt,trees:TREE_PLAN.length,
    seed:fixedSeed,version:WORLD_VERSION,
    biomes,spawn:VILLAGE_SPAWN,villageGround:VILLAGE_GROUND,
    landmarks:["Village des Lanternes","Tour du Guetteur","Mine des Cristaux","Lac des Brumes"]
  };
}
