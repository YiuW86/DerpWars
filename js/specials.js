// DerpWars — special moves: light alt (▼+X), special 1 (▶+X toward the foe), special 2 (▲+X) and the ultimate
// (B+X with a full meter). Only fighters with a MOVES and an FX sprite sheet have them (assets/sprites/moves.js);
// fighters without them (frog, cat for now) just have none and no meter; their opponent still has theirs.
// Loaded after game.js and uses its globals (Fighter, FightScene, PROJ, BODY_H, GROUND, rand, sfx, …).
'use strict';

const MOVES_META = window.MOVES_META || { chars: {}, fx: {} };
const SP_COOL = 3;        // seconds before special 1 / special 2 can be used again
const METER_MAX = 100;    // the ultimate needs a full meter
const METER_DEAL = 1.0;   // meter gained per point of damage dealt
const METER_TAKE = 0.6;   // ... and per point of damage taken
const SLOW_SPEED = 0.55;  // walking speed while egg-slowed

// Size of the moves/FX pictures so they match the fighter's normal size on screen.
const moveScale = id => BODY_H * (CHAR_BY_ID[id].size || 1) / MOVES_META.chars[id].bodyH;

// Draw a frame of a MOVES sheet (those face RIGHT, so flip for facing left).
// feet: anchor at the picture's bottom (for poses drawn "raised in the cell" while the physics lifts the body).
function drawMoveFrame(id, index, x, y, facing, flash = 0, feet = false, rot = 0) {
  const m = MOVES_META.chars[id], f = m && m.frames[index], img = IMG[id + '_moves'];
  if (!f || !img) return;
  const [sx, sy, w, h, ax, ay0] = f, ay = feet ? h : ay0, s = moveScale(id);
  const paint = () => {
    ctx.translate(x, y);
    if (rot) { ctx.translate(0, -BODY_H * 0.4); ctx.rotate(rot); ctx.translate(0, BODY_H * 0.4); }
    if (facing < 0) ctx.scale(-1, 1);
    ctx.drawImage(img, sx, sy, w, h, -ax * s, -ay * s, w * s, h * s);
  };
  ctx.save(); paint(); ctx.restore();
  if (flash > 0) { ctx.save(); ctx.globalAlpha = Math.min(1, flash) * 0.6; ctx.globalCompositeOperation = 'lighter'; paint(); ctx.restore(); }
}
// Draw a frame of an FX sheet, centred on (x, y), or standing on y when ground is set.
function drawFx(id, index, x, y, scale = 1, facing = 1, alpha = 1, rot = 0, ground = false) {
  const f = MOVES_META.fx[id] && MOVES_META.fx[id].frames[index], img = IMG[id + '_fx'];
  if (!f || !img) return;
  const [sx, sy, w, h, ax, ay, ab] = f, s = moveScale(id) * scale;
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y);
  if (rot) ctx.rotate(rot);
  if (facing < 0) ctx.scale(-1, 1);
  ctx.drawImage(img, sx, sy, w, h, -ax * s, -(ground ? ab : ay) * s, w * s, h * s);
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Helpers for the move scripts
// ---------------------------------------------------------------------------
// One melee hit: a box in front (and `back` pixels behind, for wide swings). Returns true if it connected.
function meleeHit(f, fight, opp, h) {
  sfx('swing');
  const top = h.low ? 0.45 : 0.85;
  const front = { x: f.facing > 0 ? f.x : f.x - h.range, y: f.y - BODY_H * top, w: h.range, h: BODY_H * (top - 0.05) };
  const back = h.back ? { x: f.facing > 0 ? f.x - h.back : f.x, y: f.y - BODY_H * 0.85, w: h.back, h: BODY_H * 0.8 } : null;
  const ob = opp.box();
  if (opp.state === 'ko' || !(overlap(front, ob) || (back && overlap(back, ob)))) return false;
  const dir = Math.sign(opp.x - f.x) || f.facing;
  fight.hit(f, opp, h.dmg, h.kb * dir, opp.x, f.y - BODY_H * 0.5, !!h.smash, h);
  return true;
}
const touching = (f, opp) => opp.state !== 'ko' && overlap(f.box(), opp.box());
const atWall = f => f.x <= LEFT + 1 || f.x >= RIGHT - 1;
const next = f => { f.mft = 1e9; f.mhold = 0; }; // leave the current frame on the next step
const anim = (fight, id, row, x, y, o) => fight.anim(id, row, x, y, o);

// ---------------------------------------------------------------------------
// The moves. row: the row of the MOVES sheet. times: seconds per frame (frame 0 = the ready pose).
// hits: melee hits when a frame starts. on: code when a frame starts. tick: code every step.
// stay(f): keep the current frame while true. show(f): the frame to draw. feet: frames anchored at the feet.
// armor: hits do damage but don't interrupt (ultimates). reach: how close the CPU wants to be to use it.
// ---------------------------------------------------------------------------
const SPECIALS = {
  chicken: {
    light: { name: 'PECK PECK PECK', row: 0, times: [0.05, 0.06, 0.07, 0.06, 0.08, 0.16], reach: 210,
      desc: 'Three lightning-fast beak pecks. Short reach, but the last peck pushes the foe away.',
      hits: { 1: { dmg: 4, range: 200, kb: 120 }, 2: { dmg: 4, range: 200, kb: 120 }, 3: { dmg: 5, range: 210, kb: 520 } } },
    sp1: { name: 'EGG LOB', row: 1, times: [0.06, 0.1, 0.1, 0.12, 0.12, 0.14], reach: 760,
      desc: 'Lobs an egg in a high arc. SPLAT! Whoever it hits is covered in yolk and walks slowly for a few seconds.',
      on: { 3: (f, fight) => fight.spawn(f, 'egg', false, { vy: -950 }) } },
    sp2: { name: 'FEATHER TORNADO', row: 2, times: [0.05, 0.08, 0.08, 0.75, 0.12, 0.25], reach: 380, demo: { dist: 300 },
      desc: 'Spins like a feathery blender and drifts forward. Hits again and again, in front AND behind.',
      show: f => (f.mf === 3 ? (Math.floor(f.mft * 16) % 2 ? 2 : 3) : f.mf),
      tick(f, dt, fight, opp) {
        if (f.mf !== 3) { if (f.grounded) f.vx = 0; return; }
        f.vx = f.facing * 380;
        if (f.mtick >= 0.11) { f.mtick = 0; meleeHit(f, fight, opp, { dmg: 2, range: 175, back: 175, kb: 160 }); }
        if (rand() < dt * 18) anim(fight, 'chicken', 3, f.x, f.y - BODY_H * (0.2 + rand() * 0.6), { frames: [2 + (rand() < 0.5 ? 1 : 0)], fps: 1, life: 0.6, vx: (rand() - 0.5) * 900, vy: -200 - rand() * 300, g: 600, vr: 8, scale: 0.35, fade: true });
      } },
    ult: { name: 'TIMBERRR!', row: 3, times: [0.18, 0.1, 0.2, 0.1, 0.55, 0.3], armor: true, reach: 480, feet: [1, 2, 3],
      desc: 'Flaps up high and brings the axe down so hard the floor explodes. The shockwave hits both sides and launches. Long recovery if you miss!',
      on: {
        1: f => { f.vy = -1500; f.y -= 1; f.vx = f.facing * 200; sfx('jump'); },
        3: f => { f.vy = 2600; f.vx = 0; },
        4: (f, fight, opp) => {
          f.vx = 0; fight.shake = 32; sfx('boom');
          anim(fight, 'chicken', 2, f.x + f.facing * 60, GROUND + 10, { fps: 14, scale: 1.15, ground: true });
          anim(fight, 'chicken', 2, f.x - f.facing * 260, GROUND + 10, { fps: 14, scale: 0.8, ground: true, delay: 0.08 });
          anim(fight, 'chicken', 2, f.x + f.facing * 380, GROUND + 10, { fps: 14, scale: 0.8, ground: true, delay: 0.08 });
          if (opp.state !== 'ko' && Math.abs(opp.x - f.x) < 560 && opp.y > GROUND - 200)
            fight.hit(f, opp, 22, 900 * (Math.sign(opp.x - f.x) || f.facing), opp.x, opp.y - BODY_H * 0.4, true);
        },
      },
      stay: (f) => (f.mf === 2 && f.vy < 0) || (f.mf === 3 && !f.grounded),
      tick(f) { if (f.mf >= 4 && f.grounded) f.vx = 0; } },
  },

  panda: {
    light: { name: 'BELLY BUMP', row: 0, times: [0.05, 0.08, 0.08, 0.1, 0.1, 0.14], reach: 200,
      desc: 'A big bouncy belly shove. Short reach, but sends the foe flying back.',
      hits: { 3: { dmg: 7, range: 195, kb: 980 } },
      on: { 2: f => { f.vx = f.facing * 320; } },
      tick(f, dt) { if (f.grounded) f.vx *= Math.pow(0.02, dt); } },
    sp1: { name: 'PANDA ROLL', row: 1, times: [0.06, 0.08, 0.55, 0.08, 0.12, 0.12], reach: 600,
      desc: 'Curls into a ball and rolls forward. Rolls right through shots and knocks the foe off their feet.',
      show: f => (f.mf === 2 ? 2 + (Math.floor(f.mft * 10) % 2) : f.mf),
      rot: f => (f.mf === 2 ? f.facing * f.mft * 22 : 0),
      on: { 2: f => { f.dodgeProj = true; f.vx = f.facing * 1150; } , 3: f => { f.dodgeProj = false; f.vx = f.facing * 200; } },
      tick(f, dt, fight, opp) {
        if (f.mf === 2) {
          if (rand() < dt * 20) fight.fx.push({ x: f.x - f.facing * 60, y: GROUND - 10, vx: -f.facing * 200, vy: -150 - rand() * 150, t: 0, life: 0.3, color: '#e8dcc0', r: 8 + rand() * 8 });
          if (!f.mdone && touching(f, opp)) { f.mdone = true; fight.hit(f, opp, 9, 650 * f.facing, opp.x, f.y - BODY_H * 0.4, false, { trip: true }); next(f); }
        } else if (f.grounded) f.vx *= Math.pow(0.02, dt);
      } },
    sp2: { name: 'SNACK BREAK', row: 2, times: [0.08, 0.15, 0.3, 0.35, 0.35, 0.22], reach: 9999, demo: { dist: 900 },
      desc: 'Time for bamboo! Heals 12 HP, but the panda can\'t move or block while munching. Pick your moment.',
      on: {
        2: (f, fight) => { f.hp = Math.min(100, f.hp + 4); anim(fight, 'panda', 0, f.x, f.y - BODY_H * 1.05, { fps: 10, scale: 0.6 }); },
        3: (f, fight) => { f.hp = Math.min(100, f.hp + 4); fight.popups.push({ text: '+12 HP', x: f.x, y: f.y - BODY_H - 40, t: 0, size: 64, color: '#7dff6a' }); },
        4: f => { f.hp = Math.min(100, f.hp + 4); },
      } },
    ult: { name: 'HUNDRED PAW PUNCH', row: 3, times: [0.14, 0.1, 1.0, 0.04, 0.3, 0.35], armor: true, reach: 320,
      desc: 'Dashes in and throws a blur of punches, then finishes with a giant uppercut that launches the foe.',
      show: f => (f.mf === 2 ? 2 + (Math.floor(f.mft * 18) % 2) : f.mf),
      on: {
        1: f => { f.vx = f.facing * 650; },
        4: (f, fight, opp) => {
          f.vx = 0;
          if (meleeHit(f, fight, opp, { dmg: 12, range: 250, kb: 900, smash: true })) anim(fight, 'panda', 2, opp.x, GROUND + 10, { fps: 14, scale: 0.9, ground: true });
        },
      },
      tick(f, dt, fight, opp) {
        if (f.mf === 1 || f.mf === 2) f.vx *= Math.pow(0.004, dt);
        if (f.mf === 2 && f.mtick >= 0.07) {
          f.mtick = 0;
          if (meleeHit(f, fight, opp, { dmg: 2, range: 240, kb: 60 })) {
            anim(fight, 'panda', 1, opp.x - f.facing * 30 + (rand() - 0.5) * 60, opp.y - BODY_H * (0.35 + rand() * 0.35), { fps: 24, scale: 0.45 });
            if (Math.abs(opp.x - f.x) > 170) opp.x -= f.facing * 30; // keep the foe in the flurry
          }
        }
      } },
  },

  fox: {
    light: { name: 'TAIL WHIP', row: 0, times: [0.05, 0.07, 0.08, 0.08, 0.08, 0.12], reach: 220,
      desc: 'Spins and swats with the fluffy tail. Wide: it hits in front and right behind the fox.',
      hits: { 2: { dmg: 6, range: 230, back: 170, kb: 480 } } },
    sp1: { name: 'TRIPLE SHOT', row: 1, times: [0.06, 0.1, 0.1, 0.12, 0.12, 0.14], reach: 1400, demo: { dist: 900 },
      desc: 'Three rocks at once, fanned up, straight and down. Hard to jump over, hard to duck under.',
      on: { 3: (f, fight) => { for (const vy of [-330, 0, 230]) fight.spawn(f, 'rock', false, { vy, dmg: 5 }); } } },
    sp2: { name: 'MOUSE POUNCE', row: 2, times: [0.06, 0.12, 0.1, 0.1, 0.22, 0.2], reach: 620, feet: [2, 3],
      desc: 'Leaps up and dives nose-first like a fox hunting mice. Knocks the foe down, but a miss leaves the fox stuck in the dirt!',
      on: {
        2: f => { f.vy = -1250; f.y -= 1; f.vx = f.facing * 850; sfx('jump'); },
        4: (f, fight, opp) => {
          f.vx = 0; anim(fight, 'fox', 0, f.x + f.facing * 40, GROUND + 8, { fps: 14, scale: 0.8, ground: true });
          if (!f.mdone && Math.abs(opp.x - f.x) < 170 && opp.grounded) { f.mdone = true; fight.hit(f, opp, 12, 500 * f.facing, opp.x, GROUND - 60, false, { trip: true }); }
          if (!f.mdone) { f.mhold = 0.6; fight.popups.push({ text: 'STUCK!', x: f.x, y: f.y - BODY_H - 20, t: 0, size: 64 }); }
        },
      },
      stay: f => (f.mf === 2 && f.vy < 0) || (f.mf === 3 && !f.grounded),
      tick(f, dt, fight, opp) {
        if ((f.mf === 2 || f.mf === 3) && !f.mdone && touching(f, opp)) { f.mdone = true; fight.hit(f, opp, 12, 500 * f.facing, opp.x, opp.y - BODY_H * 0.4, false, { trip: true }); }
        if (f.mf >= 4 && f.grounded) f.vx = 0;
      } },
    ult: { name: 'ROCKET RAM', row: 3, times: [0.16, 0.12, 0.08, 1.6, 0.35, 0.35], armor: true, reach: 1800, demo: { dist: 900 },
      desc: 'Straps on the rocket boots and blasts across the whole stage. Whatever is in the way gets launched.',
      show: f => (f.mf === 3 ? 2 + (Math.floor(f.mft * 12) % 2) : f.mf),
      on: {
        2: f => { f.vx = f.facing * 2300; f.ghost = true; sfx('boom'); },
        4: (f, fight) => { f.ghost = false; f.vx = -f.facing * 250; fight.shake = 22; anim(fight, 'fox', 1, f.x + f.facing * 90, f.y - BODY_H * 0.45, { fps: 16, scale: 0.9 }); },
      },
      tick(f, dt, fight, opp) {
        if (f.mf !== 2 && f.mf !== 3) { if (f.grounded) f.vx *= Math.pow(0.05, dt); return; }
        if (f.mtick > 0.05) { f.mtick = 0; anim(fight, 'fox', 2, f.x - f.facing * 120, f.y - BODY_H * 0.3, { fps: 14, scale: 0.6, vx: -f.facing * 100, vy: -40 }); }
        if (!f.mdone && touching(f, opp)) { f.mdone = true; fight.hit(f, opp, 24, 950 * f.facing, opp.x, opp.y - BODY_H * 0.5, true); next(f); }
        else if (atWall(f) && f.mft > 0.05) next(f);
      } },
  },

  hamster: {
    light: { name: 'BAZOOKA BONK', row: 0, times: [0.06, 0.08, 0.1, 0.08, 0.12, 0.14], reach: 210,
      desc: 'Who needs ammo? Swings the bazooka like a club. Close range, solid knockback.',
      hits: { 3: { dmg: 8, range: 215, kb: 650 } } },
    sp1: { name: 'SEED SPITTER', row: 1, times: [0.06, 0.1, 0.14, 0.5, 0.1, 0.14], reach: 1100, demo: { dist: 800 },
      desc: 'Machine-guns sunflower seeds from the cheek pouches. Each seed is tiny, but they add up fast.',
      tick(f, dt, fight) {
        if (f.mf === 3 && f.mtick >= 0.08) { f.mtick = 0; fight.spawn(f, 'seed', false, { vy: (rand() - 0.5) * 180 }); }
      } },
    sp2: { name: 'RECOIL HOP', row: 2, times: [0.05, 0.08, 0.1, 0.14, 0.1, 0.2], reach: 240, demo: { me: 800, dist: 180 }, feet: [3, 4],
      desc: 'Fires the bazooka into the floor and rockets up and back. The blast hurts anyone standing close. Great escape!',
      on: {
        3: (f, fight, opp) => {
          anim(fight, 'hamster', 1, f.x, GROUND + 10, { fps: 16, scale: 0.7, ground: true }); sfx('boom'); fight.shake = 12;
          f.vy = -1350; f.y -= 1; f.vx = -f.facing * 520;
          if (opp.state !== 'ko' && Math.abs(opp.x - f.x) < 240 && opp.y > GROUND - 220) fight.hit(f, opp, 9, 720 * (Math.sign(opp.x - f.x) || f.facing), opp.x, GROUND - 80);
        },
      },
      stay: f => f.mf === 4 && !f.grounded,
      tick(f) { if (f.mf === 5 && f.grounded) f.vx = 0; } },
    ult: { name: 'BAZOOKA RIDE', row: 3, times: [0.16, 0.12, 0.16, 1.6, 0.4, 0.5], armor: true, reach: 1800, demo: { dist: 900 },
      desc: 'Rides the bazooka like a rocket across the stage and explodes on impact. Biggest hit in the game, but the hamster gets singed too.',
      on: {
        3: f => { f.vx = f.facing * 1900; f.ghost = true; sfx('boom'); },
        4: (f, fight, opp) => {
          f.ghost = false; f.vx = 0; fight.shake = 34; sfx('boom');
          const x = f.x + f.facing * 110, y = f.y - BODY_H * 0.4;
          anim(fight, 'hamster', 1, x, GROUND + 10, { fps: 14, scale: 1.1, ground: true });
          anim(fight, 'hamster', 2, x, y, { fps: 12, scale: 1.0 });
          if (opp.state !== 'ko' && Math.abs(opp.x - x) < 280 && Math.abs(opp.y - f.y) < 300) fight.hit(f, opp, 28, 1000 * f.facing, opp.x, y, true);
          f.hp = Math.max(1, f.hp - 8); f.flash = 1; // the price of riding a bazooka
        },
      },
      tick(f, dt, fight, opp) {
        if (f.mf !== 3) { if (f.grounded) f.vx *= Math.pow(0.05, dt); return; }
        if (f.mtick > 0.05) { f.mtick = 0; anim(fight, 'hamster', 3, f.x - f.facing * 140, f.y - BODY_H * 0.25, { frames: [3], fps: 1, life: 0.5, scale: 0.45, vx: -f.facing * 120, vy: -60, fade: true }); }
        if ((touching(f, opp) && !f.mdone) || atWall(f)) { f.mdone = true; next(f); }
      } },
  },

  raccoon: {
    light: { name: 'ANKLE SLICER', row: 0, times: [0.05, 0.06, 0.08, 0.08, 0.1, 0.14], reach: 260,
      desc: 'Slides in low and slices at the ankles. Can\'t be blocked standing up, and trips the foe.',
      hits: { 3: { dmg: 7, range: 250, kb: 350, low: true, unblock: true, trip: true } },
      on: { 2: f => { f.vx = f.facing * 520; } },
      tick(f, dt) { if (f.grounded) f.vx *= Math.pow(0.03, dt); } },
    sp1: { name: 'STICKY PAWS', row: 1, times: [0.06, 0.08, 0.45, 0.1, 0.15, 0.25], reach: 450, demo: { foeMeter: 70 },
      desc: 'Dashes straight through the foe and pickpockets them on the way: steals a chunk of their ULT meter.',
      on: { 2: f => { f.vx = f.facing * 1500; f.ghost = true; }, 3: f => { f.vx = f.facing * 150; f.ghost = false; } },
      tick(f, dt, fight, opp) {
        if (f.mf === 2 && !f.mdone && touching(f, opp)) {
          f.mdone = true;
          const steal = Math.min(25, opp.meter);
          fight.hit(f, opp, 5, 60 * f.facing, opp.x, opp.y - BODY_H * 0.5);
          opp.meter -= steal; f.meter = Math.min(METER_MAX, f.meter + steal);
          anim(fight, 'raccoon', 1, opp.x, opp.y - BODY_H * 0.7, { fps: 14, scale: 0.4, life: 0.8, vx: f.facing * 300, vy: -500, g: 1400, loop: true });
          fight.popups.push({ text: 'YOINK!', x: opp.x, y: opp.y - BODY_H - 30, t: 0, size: 72, color: '#ffe066' });
        }
        if (f.mf >= 3 && f.grounded) f.vx *= Math.pow(0.02, dt);
      } },
    sp2: { name: 'BANANA PEEL', row: 2, times: [0.06, 0.1, 0.12, 0.1, 0.12, 0.15], reach: 700, demo: { dist: 1100, walkIn: true },
      desc: 'Tosses a banana peel on the floor. The next foe to walk over it slips and falls flat. Only one peel at a time.',
      on: { 3: (f, fight) => { fight.traps = fight.traps.filter(t => t.op !== f.p); fight.spawn(f, 'banana', false, { vy: -700 }); } } },
    ult: { name: 'EXCALI-BIN', row: 3, times: [0.16, 0.16, 0.25, 0.1, 0.25, 0.4], armor: true, reach: 1800, demo: { dist: 1000 },
      desc: 'Raises the legendary golden sword and swings a huge golden wave across the whole stage. It launches and breaks guards.',
      on: {
        2: (f, fight) => { anim(fight, 'raccoon', 3, f.x + f.facing * 20, f.y - BODY_H * 1.05, { frames: [0], fps: 1, life: 0.3, scale: 1.2, fade: true }); },
        3: (f, fight) => { fight.spawn(f, 'wave', true); fight.shake = 16; },
      } },
  },
};
const hasSpecials = id => !!(SPECIALS[id] && MOVES_META.chars[id] && MOVES_META.fx[id]);

// New projectiles. grav: falls in an arc. pierce: keeps going after a hit. Drawn from the FX sheets.
Object.assign(PROJ, {
  egg:    { speed: 760, dmg: 6, kb: 200, r: 30, y: 0.75, grav: 2200, slow: 3, sound: 'swing',
            draw: pr => drawFx('chicken', Math.floor(pr.t * 14) % 6, 0, 0, 0.32, Math.sign(pr.vx) || 1) },
  seed:   { speed: 1500, dmg: 2, kb: 60, r: 16, y: 0.62, sound: 'swing',
            draw: pr => drawFx('hamster', 0, 0, 0, 0.18, 1, 1, Math.atan2(pr.vy, pr.vx) + Math.PI / 2 + pr.t * 3) },
  banana: { speed: 560, dmg: 0, kb: 0, r: 0, y: 0.75, grav: 2400, sound: 'swing', harmless: true,
            draw: pr => drawFx('raccoon', Math.floor(pr.t * 10) % 2, 0, 0, 0.42, Math.sign(pr.vx) || 1) },
  wave:   { speed: 1500, dmg: 22, kb: 950, r: 110, y: 0.5, pierce: true, smash: true, sound: 'boom',
            draw: pr => drawFx('raccoon', 12 + 1 + Math.floor(pr.t * 12) % 3, 0, 0, 1.25, Math.sign(pr.vx) || 1) },
});

// ---------------------------------------------------------------------------
// Fighter: starting, running, ending and drawing a special move
// ---------------------------------------------------------------------------
// Inputs: ▼+X light alt, ▲+X special 2, toward the foe + X special 1 (before a run charges a smash),
// B+X (without ▼) ultimate when the meter is full. On a keyboard S is both ▼ and block, so ▼+X wins there.
// Forgiving timing: the direction (or B) may come a moment after X, as when both are tapped "at the same time"
// with two thumbs. X starts a normal attack, and if the direction follows within SP_BUFFER the attack turns
// into the special (see the call in Fighter.update, which allows that during the attack's first moment).
const SP_BUFFER = 0.15;
Fighter.prototype.trySpecial = function (fight, opp) {
  const p = this.p;
  if (!fight.specialsOn || !hasSpecials(this.id)) return false;
  const late = this.atkBuf > 0 && ['down', 'up', 'left', 'right', 'block'].some(a => pressed(p, a));
  if (!pressed(p, 'attack') && !late) return false;
  const fwd = held(p, this.facing > 0 ? 'right' : 'left');
  let key = null;
  if (held(p, 'block') && !held(p, 'down') && this.meter >= METER_MAX) key = 'ult';
  else if (held(p, 'down') && this.grounded && this.cool <= 0) key = 'light';
  else if (held(p, 'up') && this.spCool <= 0) key = 'sp2';
  else if (fwd && this.grounded && !this.smashReady && this.spCool <= 0) key = 'sp1';
  if (!key) return false;
  const def = SPECIALS[this.id][key];
  this.atkBuf = 0;
  this.set('special');
  Object.assign(this, { move: key, mf: 0, mft: 0, mtick: 0, mhold: 0, mdone: false, armor: !!def.armor, runT: 0 });
  if (this.grounded) this.vx = 0;
  if (key === 'sp1' || key === 'sp2') this.spCool = SP_COOL;
  if (key === 'ult') {
    this.meter = 0; fight.shake = Math.max(fight.shake, 10); sfx('lock');
    fight.popups.push({ text: def.name, x: this.x, y: this.y - BODY_H - 60, t: 0, size: 72, color: '#ffe066' });
  }
  specialEnter(this, def, fight, opp);
  return true;
};
function specialEnter(f, def, fight, opp) {
  const h = def.hits && def.hits[f.mf];
  if (h) meleeHit(f, fight, opp, h);
  const fn = def.on && def.on[f.mf];
  if (fn) fn(f, fight, opp);
}
function updateSpecial(f, dt, fight, opp) {
  const def = SPECIALS[f.id][f.move];
  f.mft += dt; f.mtick += dt; f.mhold -= dt;
  if (def.tick) def.tick(f, dt, fight, opp);
  for (let g = 0; g < 6 && f.state === 'special'; g++) {
    if (f.mft < def.times[f.mf]) break;
    if (f.mhold > 0 || (def.stay && def.stay(f, fight, opp))) { f.mft = def.times[f.mf]; break; }
    f.mft = Math.min(f.mft - def.times[f.mf], 0.05); f.mf++; f.mtick = 0;
    if (f.mf >= 6) {
      f.set(f.grounded ? 'idle' : 'air'); f.cool = def.recover || 0.15;
      if (f.grounded) f.vx = 0;
      return;
    }
    specialEnter(f, def, fight, opp);
  }
}
function drawSpecial(f) {
  const def = SPECIALS[f.id][f.move];
  const fr = def.show ? def.show(f) : f.mf;
  if (def.armor) { // golden glow while an ultimate is going
    ctx.save(); ctx.globalAlpha = 0.28 + 0.12 * Math.sin(performance.now() / 50); ctx.fillStyle = '#ffd23f';
    ctx.beginPath(); ctx.ellipse(f.x, f.y - BODY_H * 0.45, BODY_H * 0.5, BODY_H * 0.62, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  drawMoveFrame(f.id, def.row * 6 + fr, f.x, f.y, f.facing, f.flash, !!(def.feet && def.feet.includes(fr)), def.rot ? def.rot(f) : 0);
}

// ---------------------------------------------------------------------------
// FightScene: effect animations, banana traps, landing projectiles, the meter, the CPU's specials
// ---------------------------------------------------------------------------
// An animation from an FX sheet: frames of `row` (all 6 unless `frames`), at `fps`; moves with vx/vy (and gravity g).
FightScene.anim = function (id, row, x, y, o = {}) {
  const frames = o.frames || [0, 1, 2, 3, 4, 5];
  this.anims.push({ id, row, frames, x, y, t: -(o.delay || 0), fps: o.fps || 12, life: o.life || frames.length / (o.fps || 12),
    vx: o.vx || 0, vy: o.vy || 0, g: o.g || 0, rot: 0, vr: o.vr || 0, scale: o.scale || 1, facing: o.facing || 1,
    ground: !!o.ground, loop: !!o.loop, fade: !!o.fade });
};
FightScene.updateExtras = function (dt) {
  for (const a of this.anims) {
    a.t += dt; if (a.t < 0) continue;
    a.x += a.vx * dt; a.y += a.vy * dt; a.vy += a.g * dt; a.rot += a.vr * dt;
  }
  this.anims = this.anims.filter(a => a.t < a.life);
  for (const tr of this.traps) {
    tr.t += dt;
    if (tr.slip >= 0) { tr.slip += dt; continue; }
    const v = this.f[1 - tr.op];
    if (this.phase === 'fight' && v.grounded && Math.abs(v.x - tr.x) < 70 && !['ko', 'launched'].includes(v.state)) {
      tr.slip = 0;
      this.hit(this.f[tr.op], v, 6, (v.vx ? Math.sign(v.vx) : v.facing) * 300, v.x, GROUND - 40, false, { unblock: true, trip: true });
      this.popups.push({ text: 'SLIP!', x: v.x, y: v.y - BODY_H - 30, t: 0, size: 80 });
    }
  }
  this.traps = this.traps.filter(tr => tr.t < 12 && !(tr.slip > 0.5));
  for (const f of this.f) {
    f.spCool = Math.max(0, (f.spCool || 0) - dt);
    if (game.mode === 'practice' && this.phase === 'fight' && f.state !== 'special') f.meter = Math.min(METER_MAX, f.meter + 25 * dt); // practice: the ULT meter refills by itself
    if (f.slow > 0) {
      f.slow -= dt;
      if (rand() < dt * 8) this.fx.push({ x: f.x + (rand() - 0.5) * 80, y: f.y - BODY_H * (0.4 + rand() * 0.4), vx: 0, vy: 0, t: 0, life: 0.5, color: '#ffd23f', r: 7 });
    }
  }
};
// A falling projectile reaching the floor.
FightScene.landProjectile = function (pr) {
  pr.dead = true;
  if (pr.kind === 'egg') this.anim('chicken', 1, pr.x, GROUND + 8, { fps: 14, scale: 0.5, ground: true });
  else if (pr.kind === 'banana') this.traps.push({ op: pr.op, x: Math.max(LEFT, Math.min(RIGHT, pr.x)), t: 0, slip: -1 });
  else this.burst(pr.x, GROUND - 10, '#e8dcc0', 6);
};
// Things that hit: spawn the right splash.
FightScene.projectileHitFx = function (pr) {
  if (pr.kind === 'egg') this.anim('chicken', 1, pr.x, pr.y + 40, { fps: 14, scale: 0.45 });
  if (pr.kind === 'wave') this.anim('raccoon', 2, pr.x, pr.y, { frames: [4, 5], fps: 8, scale: 1.1 });
};
FightScene.drawTraps = function () {
  for (const tr of this.traps) {
    const fr = tr.slip < 0 ? 3 : (tr.slip < 0.25 ? 4 : 5);
    drawFx('raccoon', fr, tr.x, GROUND + 6, 0.42, 1, tr.t > 10 ? Math.max(0, (12 - tr.t) / 2) : 1, 0, true);
  }
};
FightScene.drawAnims = function () {
  for (const a of this.anims) {
    if (a.t < 0) continue;
    const k = Math.floor(a.t * a.fps), i = a.loop ? k % a.frames.length : Math.min(a.frames.length - 1, k);
    drawFx(a.id, a.row * 6 + a.frames[i], a.x, a.y, a.scale, a.facing, a.fade ? Math.max(0, 1 - a.t / a.life) : 1, a.rot, a.ground);
  }
};
// The ULT meter under a health bar.
FightScene.drawMeter = function (f, x, y, w, rightAlign) {
  const full = f.meter >= METER_MAX, v = Math.min(1, f.meter / METER_MAX), h = 20;
  ctx.fillStyle = 'rgba(20,10,40,0.8)'; roundRect(x - 4, y - 4, w + 8, h + 8, 10); ctx.fill();
  if (v > 0) {
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, '#ffb020'); g.addColorStop(1, full ? '#fff3a0' : '#ff8a1f');
    ctx.save(); if (full) { ctx.shadowColor = '#ffe066'; ctx.shadowBlur = 16 + 10 * Math.sin(performance.now() / 90); }
    ctx.fillStyle = g; roundRect(rightAlign ? x + w * (1 - v) : x, y, w * v, h, 8); ctx.fill(); ctx.restore();
  }
  const label = full ? 'ULT READY!  B + X' : 'ULT';
  text(label, rightAlign ? x - 16 : x + w + 16, y + h / 2 + 1, full ? 26 : 22, full ? '#ffe066' : '#c8b8ff', rightAlign ? 'right' : 'left');
  if ((f.spCool || 0) > 0) {
    const sx = rightAlign ? x + w - 4 : x + 4;
    text('SP ' + Math.ceil(f.spCool), sx, y + h + 22, 20, '#9a8acc', rightAlign ? 'right' : 'left');
  }
};
// VS PC: now and then use a special. Returns the buttons to press, or null.
function cpuSpecial(fight, me, op, D, dt, ad) {
  if (!fight.specialsOn || !hasSpecials(me.id) || !['idle', 'walk', 'land'].includes(me.state) || op.state === 'ko') return null;
  const S = SPECIALS[me.id], toward = op.x > me.x ? 'right' : 'left';
  if (me.meter >= METER_MAX && ad < S.ult.reach && rand() < dt * 1.5 * D.atk) return { attack: true, block: true };
  if (me.spCool <= 0 && rand() < dt * 0.6 * D.atk) {
    const k = rand() < 0.5 ? 'sp1' : 'sp2';
    if (me.id === 'panda' && k === 'sp2' && (me.hp > 75 || ad < 500)) return null; // snack only when hurt and safe
    if (ad < S[k].reach) return k === 'sp1' ? { attack: true, [toward]: true } : { attack: true, up: true };
  }
  if (me.cool <= 0 && ad < S.light.reach && rand() < dt * 1.5 * D.atk) return { attack: true, down: true };
  return null;
}
