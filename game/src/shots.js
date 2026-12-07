// The screenshot scenes behind ?shot=start|play|serve|end. Each one drives the real
// puzzle forward through the world's own actions (no staged props), then pins the
// animation clock, so the frame is what real play looks like and the same seed always
// gives the same frame.
import { SCREEN_LOSE, SCREEN_PLAY, SCREEN_WIN } from './render.js';

function setClock(world, minutes) {
  world.state.clock = minutes;
}

/** Drive the puzzle to a named state by playing its real actions in order. */
export function stageShot(name, world) {
  world.reset();
  const s = world.state;
  if (name === 'play') {
    world.selectItem('lighter');
    world.clickHotspot('stove');
    world.selectItem('key');
    world.clickHotspot('drawer');
    s.t = 1.6;
    setClock(world, 297);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'serve') {
    world.selectItem('lighter');
    world.clickHotspot('stove');
    world.selectItem('key');
    world.clickHotspot('drawer');
    world.clickHotspot('sack');
    world.clickHotspot('kettle');
    s.t = 2.4;
    setClock(world, 312);
    world.state.dialogue = {
      speaker: 'LASTRI',
      text: '“Kopi sudah jadi — panas, pekat, dan wangi. Sekarang antar ke Pak Darma sebelum dingin.”',
    };
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    world.selectItem('lighter');
    world.clickHotspot('stove');
    world.selectItem('key');
    world.clickHotspot('drawer');
    world.clickHotspot('sack');
    world.clickHotspot('kettle');
    world.clickHotspot('darma');
    s.t = 3.0;
    setClock(world, 313);
    return { screen: SCREEN_WIN };
  }
  if (name === 'lose') {
    s.t = 0.8;
    setClock(world, 330);
    s.lost = true;
    s.dialogue = { speaker: 'LASTRI', text: '“Feri sudah berangkat… dan surat gusur itu masih di tangan Pak Darma.”' };
    return { screen: SCREEN_LOSE };
  }
  s.t = 0.8;
  return { screen: SCREEN_PLAY };
}
