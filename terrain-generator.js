// Générateur procédural de monde voxel pour BLOCKLAND.
// Module indépendant : aucun rendu Three.js n'est requis pour calculer le terrain.

export const VILLAGE_GROUND = 7;
export const VILLAGE_SPAWN = Object.freeze({ x: 0, z: 8 });

const WORLD_BLOCKS = new Set(["grass","dirt","stone","wood","leaves","sand","brick","glass","water"]);

function lerp(a,b,t) { return a + (b-a)*t; }
function smooth(t) { return t*t*(3-2*t); }

export function createNoise(seed) {
  function hash(x,z) {
    const n=Math.sin(x*127.1+z*311.7+seed*0.017+78.233)*43758.5453;
    return n-Math.floor(n);
  }
  function valueNoise(x,z) {
    const x0=Math.floor(x), z0=Math.floor(z);
    const tx=smooth(x-x0), tz=smooth(z-z0);
    const a=lerp(hash(x0,z0),hash(x0+1,z0),tx);
    const b=lerp(hash(x0,z0+1),hash(x0+1,z0+1),tx);
    return lerp(a,b,tz);
  }
  return { hash, valueNoise };
}

export function generateVoxelWorld({ seed = 20261206, radius = 40 } = {}) {
  const { hash, valueNoise }=createNoise(seed);
  const blocks=new Map();

  function setBlock(x,y,z,type) {
    if(Math.abs(x)>radius||Math.abs(z)>radius||y < -5||y>45) return;
    if(!WORLD_BLOCKS.has(type)) throw new Error("Unknown voxel material: "+type);
    blocks.set(String(x)+","+String(y)+","+String(z),type);
  }

  function biomeAt(x,z) {
    const climate=valueNoise(x*0.045+73.2+seed*0.0001,z*0.045-31.7-seed*0.0001);
    if(climate<0.24) return "desert";
    if(climate>0.70) return "forest";
    return "plains";
  }

  const lakeCenters=[
    {x:-25+Math.round(hash(801,1)*5)-2,z:-25+Math.round(hash(802,2)*5)-2,radius:9,level:8},
    {x:25+Math.round(hash(803,3)*5)-2,z:23+Math.round(hash(804,4)*5)-2,radius:8,level:8},
    {x:-24+Math.round(hash(805,5)*5)-2,z:27+Math.round(hash(806,6)*5)-2,radius:7,level:7}
  ];

  function lakeAt(x,z) {
    let best=null;
    for(const lake of lakeCenters) {
      const distance=Math.hypot(x-lake.x,z-lake.z);
      const edge=1-distance/lake.radius;
      if(edge<=0) continue;
      const depth=Math.round(7*smooth(edge));
      if(depth>0&&(!best||depth>best.depth)) best={depth,level:lake.level};
    }
    return best;
  }

  function heightAt(x,z) {
    // Zone plate autour du village : sûre, plate et sans eau.
    if(Math.abs(x)<=10&&Math.abs(z)<=10) return VILLAGE_GROUND;
    const continent=valueNoise(x*0.035+12+seed*0.0002,z*0.035-9);
    const hills=valueNoise(x*0.11-37,z*0.11+21+seed*0.0003);
    const ridges=1-Math.abs(valueNoise(x*0.065+91,z*0.065+47)-0.5)*2;
    const detail=valueNoise(x*0.27+8,z*0.27+14);
    const base=4+continent*6+hills*3+ridges*4+(detail-0.5)*1.5;
    const lake=lakeAt(x,z);
    return Math.max(3,Math.min(18,Math.floor(base-(lake?lake.depth:0))));
  }

  function buildHouse(cx,cz,groundY) {
    const frontZ=cz<0?cz+2:cz-2;
    for(let dx=-2;dx<=2;dx++) for(let dz=-2;dz<=2;dz++) setBlock(cx+dx,groundY,cz+dz,"wood");
    for(let y=groundY+1;y<=groundY+3;y++) {
      for(let dx=-2;dx<=2;dx++) for(let dz=-2;dz<=2;dz++) {
        if(Math.abs(dx)!==2&&Math.abs(dz)!==2) continue;
        const door=cx+dx===cx&&cz+dz===frontZ&&y<=groundY+2;
        if(door) continue;
        const window=y===groundY+2&&dz===0&&Math.abs(dx)===2;
        setBlock(cx+dx,y,cz+dz,window?"glass":"wood");
      }
    }
    for(let layer=0;layer<3;layer++) {
      const inset=layer, roofY=groundY+4+layer;
      for(let dx=-3+inset;dx<=3-inset;dx++)
        for(let dz=-3+inset;dz<=3-inset;dz++)
          setBlock(cx+dx,roofY,cz+dz,"brick");
    }
    setBlock(cx+2,groundY+5,cz-1,"stone");
    setBlock(cx+2,groundY+6,cz-1,"stone");
    // Sentier depuis la porte vers la place centrale.
    const step=cz<0?1:-1;
    for(let z=frontZ;step>0?z<=0:z>=0;z+=step) setBlock(cx,groundY,z,"dirt");
  }

  // Terrain de base : bruit lissé à plusieurs échelles et biomes régionaux.
  for(let x=-radius;x<=radius;x++) {
    for(let z=-radius;z<=radius;z++) {
      const h=heightAt(x,z), biome=biomeAt(x,z);
      const surface=biome==="desert"?"sand":(h>=14?"stone":"grass");
      for(let y=-3;y<h;y++) {
        const type=y===h-1?surface:(y>=h-4?(biome==="desert"?"sand":"dirt"):"stone");
        setBlock(x,y,z,type);
      }
      // Bassins d'eau formés dans le relief, avec rives en pente et niveau constant.
      const lake=lakeAt(x,z);
      const villageSafe=Math.abs(x)<=13&&Math.abs(z)<=13;
      if(!villageSafe&&lake&&h<lake.level) {
        for(let y=h;y<lake.level;y++) setBlock(x,y,z,"water");
      }
    }
  }

  // Arbres espacés, regroupés dans les zones forestières.
  let trees=0;
  for(let x=-radius+2;x<radius-2;x+=3) {
    for(let z=-radius+2;z<radius-2;z+=3) {
      if(trees>=125) break;
      if(Math.hypot(x,z)<13) continue;
      const biome=biomeAt(x,z);
      if(biome==="desert") continue;
      const chance=biome==="forest"?0.43:0.88;
      if(hash(x*3,z*7)<chance) continue;
      const h=heightAt(x,z);
      if(h<5||h>14) continue;
      const trunk=3+Math.floor(hash(z,x)*3);
      for(let y=0;y<trunk;y++) setBlock(x,h+y,z,"wood");
      const crown=h+trunk-1;
      for(let dx=-2;dx<=2;dx++) for(let dz=-2;dz<=2;dz++) for(let dy=-1;dy<=2;dy++) {
        if(Math.abs(dx)+Math.abs(dz)+Math.max(0,dy)>4) continue;
        if(dx===0&&dz===0&&dy<1) continue;
        if(hash(x+dx*11,z+dz*13+dy)>0.10) setBlock(x+dx,crown+dy,z+dz,"leaves");
      }
      trees++;
    }
  }

  // Village en étoile : quatre maisons, une place, un puits et des rues.
  const floorY=VILLAGE_GROUND-1;
  for(let t=-13;t<=13;t++) {
    for(let w=-1;w<=1;w++) {
      setBlock(w,floorY,t,"stone");
      setBlock(t,floorY,w,"stone");
    }
  }
  buildHouse(-7,-7,floorY);
  buildHouse(7,-7,floorY);
  buildHouse(-7,7,floorY);
  buildHouse(7,7,floorY);

  // Place dégagée et puits central.
  for(let x=-2;x<=2;x++) for(let z=-2;z<=2;z++) {
    if(Math.abs(x)===2||Math.abs(z)===2) setBlock(x,VILLAGE_GROUND,z,"stone");
  }
  setBlock(0,floorY,0,"water");
  for(let t=-5;t<=5;t++) {
    for(let w=-1;w<=1;w++) {
      setBlock(t,floorY,3+w,"dirt");
      setBlock(t,floorY,-3+w,"dirt");
      setBlock(3+w,floorY,t,"dirt");
      setBlock(-3+w,floorY,t,"dirt");
    }
  }

  return {
    blocks,
    heightAt,
    biomeAt,
    trees,
    spawn: VILLAGE_SPAWN,
    villageGround: VILLAGE_GROUND
  };
}
