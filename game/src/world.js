// The game's rules and state, with no drawing and no browser in it: Bu Lastri's warung,
// the five hotspots, the inventory, the clock running to the 05:30 ferry, the dialogue
// line and the win/lose screens. clickHotspot() / selectItem() are the only way the
// state changes; every meaningful action advances the game clock by CLOCK_PER_ACTION.
import { CLOCK_DEADLINE, CLOCK_PER_ACTION, CLOCK_START, HOTSPOTS } from './config.js';

export const EVENT_SOUND = 1;
export const EVENT_WIN = 2;
export const EVENT_LOSE = 4;

const DIALOGUE = {
  open: { speaker: 'LASTRI', text: '“Feri terakhir berangkat 05:30. Kalau kopi ini tidak sempurna, warungku digusur pagi ini.”' },
  stoveNoLighter: { speaker: 'LASTRI', text: '“Kompor ini dingin. Aku butuh api — pilih KOREK API di tas, lalu klik kompor.”' },
  stoveLit: { speaker: 'LASTRI', text: '“Api menyala! Biru dan tenang — seperti dulu waktu Bapak masih memasak.”' },
  stoveAlready: { speaker: 'LASTRI', text: '“Api sudah menyala. Jangan dibiarkan padam, sayang.”' },
  drawerLocked: { speaker: 'LASTRI', text: '“Laci kasir terkunci. Kuncinya… ah, KUNCI KUNINGAN di tasku.”' },
  drawerOpen: { speaker: 'LASTRI', text: '“Cangkir pusaka Bapak! Porselennya retak sedikit — tapi inilah yang Pak Darma kenali.”' },
  drawerAlready: { speaker: 'LASTRI', text: '“Laci sudah terbuka. Cangkirnya sudah di tanganku.”' },
  sack: { speaker: 'LASTRI', text: '“Biji robusta dari Temanggung — masih wangi, masih berminyak. Masukkan ke ceret.”' },
  sackAgain: { speaker: 'LASTRI', text: '“Biji sudah masuk ceret. Cukup segenggam — kopi yang baik tidak perlu banyak.”' },
  kettleCold: { speaker: 'LASTRI', text: '“Airnya masih dingin. Nyalakan kompor dulu, baru ceret bisa mendidih.”' },
  kettleNoCup: { speaker: 'LASTRI', text: '“Air mendidih, tapi kopinya mau dituang ke mana? Cangkir pusaka masih di laci.”' },
  kettleNoBeans: { speaker: 'LASTRI', text: '“Ceret mendidih, tapi belum ada biji di dalamnya. Ambil dari KARUNG KOPI.”' },
  kettleBrew: { speaker: 'LASTRI', text: '“Dengar itu… mendesis! Kopi tubruk mengepul — pekat, manis, dan jujur.”' },
  kettleReady: { speaker: 'LASTRI', text: '“Kopi sudah jadi. Panasnya pas — jangan sampai dingin sebelum sampai ke meja.”' },
  darmaTooSoon: { speaker: 'PAK DARMA', text: '“Bu Lastri… surat gusur ini sudah di tangan saya. Kopinya mana?”' },
  darmaNoCoffee: { speaker: 'LASTRI', text: '“Belum, Pak. Tangan kosong menemui kepala pelabuhan — itu tidak sopan.”' },
  darmaWin: { speaker: 'PAK DARMA', text: '“Hmm… persis seperti kopi almarhum bapakmu. Surat ini — saya robek saja.”' },
  wrongItem: { speaker: 'LASTRI', text: '“Bukan begitu caranya. Benda itu tidak cocok di sini.”' },
  empty: { speaker: 'LASTRI', text: '“Pelan-pelan. Klik hotspot yang berlabel emas — semua yang bisa dipakai bersinar.”' },
};

export function createWorld() {
  const state = freshState();

  function freshState() {
    return {
      clock: CLOCK_START,
      steps: 0,
      stoveOn: false,
      drawerOpen: false,
      beansInPot: false,
      coffeeReady: false,
      served: false,
      won: false,
      lost: false,
      selected: null,
      inventory: ['lighter', 'key'],
      dialogue: DIALOGUE.open,
      /** 0..1 animation clock, advanced by the loop; shots pin it. */
      t: 0,
      hover: null,
      muted: false,
      best: 0,
    };
  }

  function reset() {
    const keep = state.best;
    Object.assign(state, freshState());
    state.best = keep;
  }

  function advanceClock() {
    state.clock += CLOCK_PER_ACTION;
    if (state.clock >= CLOCK_DEADLINE && !state.served) {
      state.lost = true;
      state.dialogue = { speaker: 'LASTRI', text: '“Feri sudah berangkat… dan surat gusur itu masih di tangan Pak Darma.”' };
      return EVENT_LOSE;
    }
    return 0;
  }

  function say(key) {
    state.dialogue = DIALOGUE[key];
  }

  function has(id) {
    return state.inventory.includes(id);
  }

  function give(id) {
    if (!has(id)) state.inventory.push(id);
  }

  function selectItem(id) {
    if (state.won || state.lost) return 0;
    if (!has(id)) return 0;
    state.selected = state.selected === id ? null : id;
    return EVENT_SOUND;
  }

  function clickHotspot(id) {
    if (state.won || state.lost) return 0;
    if (!HOTSPOTS[id]) return 0;
    state.steps += 1;
    let events = EVENT_SOUND;
    const sel = state.selected;
    if (id === 'stove') {
      if (state.stoveOn) say('stoveAlready');
      else if (sel === 'lighter') {
        state.stoveOn = true;
        state.selected = null;
        say('stoveLit');
      } else say(sel ? 'wrongItem' : 'stoveNoLighter');
    } else if (id === 'drawer') {
      if (state.drawerOpen) say('drawerAlready');
      else if (sel === 'key') {
        state.drawerOpen = true;
        state.selected = null;
        give('cup');
        say('drawerOpen');
      } else say(sel ? 'wrongItem' : 'drawerLocked');
    } else if (id === 'sack') {
      if (state.beansInPot) say('sackAgain');
      else {
        state.beansInPot = true;
        say('sack');
      }
    } else if (id === 'kettle') {
      if (state.coffeeReady) say('kettleReady');
      else if (!state.stoveOn) say('kettleCold');
      else if (!has('cup')) say('kettleNoCup');
      else if (!state.beansInPot) say('kettleNoBeans');
      else {
        state.coffeeReady = true;
        give('coffee');
        state.selected = 'coffee';
        say('kettleBrew');
      }
    } else if (id === 'darma') {
      if (state.coffeeReady && sel === 'coffee') {
        state.served = true;
        state.won = true;
        state.selected = null;
        say('darmaWin');
        events |= EVENT_WIN;
      } else if (!state.coffeeReady) {
        say(state.steps <= 1 ? 'darmaTooSoon' : 'darmaNoCoffee');
      } else say('darmaNoCoffee');
    }
    events |= advanceClock();
    return events;
  }

  function clickEmpty() {
    if (state.won || state.lost) return 0;
    say('empty');
    return EVENT_SOUND;
  }

  /** Stars from steps: a tight, confident run earns three. */
  function stars() {
    if (state.steps <= 9) return 3;
    if (state.steps <= 14) return 2;
    return 1;
  }

  function clockText() {
    const h = Math.floor(state.clock / 60);
    const m = state.clock % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  function objectives() {
    return [
      { done: state.stoveOn, label: 'Nyalakan kompor' },
      { done: state.coffeeReady, label: 'Seduh kopi tubruk' },
      { done: state.served, label: 'Antar ke Pak Darma' },
    ];
  }

  return { state, reset, selectItem, clickHotspot, clickEmpty, stars, clockText, objectives, DIALOGUE };
}
