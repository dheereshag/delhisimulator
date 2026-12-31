import { Howler } from 'howler';
import { seasonOf } from '../calendar.ts';
import { patchLife } from '../life/index.ts';
import { hostLine } from '../music/host.ts';
import { MusicPlayer } from '../music/player.ts';
import { STATIONS, type StationId } from '../music/stations.ts';
import { raining } from '../weather.ts';
import type { System, World } from './world.ts';

const ORDER = Object.keys(STATIONS) as StationId[];

/** Music from the phone in his shirt pocket. R changes the station. */
export function createRadio(world: World): System {
  let player: MusicPlayer | null = null;
  let level = -1;

  function mood() {
    const { day, minuteOfDay } = world.state;
    return { hour: Math.floor(minuteOfDay / 60), season: seasonOf(day).id, raining: raining(day, minuteOfDay) };
  }

  /** The browser's audio only exists once the first sound has been made. */
  function start(): void {
    if (player || !Howler.ctx) return;
    player = new MusicPlayer(Howler.ctx, mood);
    player.tune(world.state.life.radio.station);
    level = -1;
  }

  function setVolume(): void {
    const { life: { radio }, muted, phase, menu } = world.state;
    const next = muted || phase === 'alarm' ? 0 : radio.volume * (phase === 'sleeping' ? 0.15 : menu ? 0.7 : 1);
    if (next === level) return;
    level = next;
    player?.setVolume(next);
  }

  function tune(station: StationId | null): void {
    world.apply(state => patchLife(state, 'radio', { station }));
    start();
    player?.tune(station);
    if (!station) return world.toast('Radio off', { text: 'You can hear the pressure cooker again.', icon: 'radio' });
    const { name, frequency } = STATIONS[station];
    world.toast(`${name} · ${frequency}`, { text: hostLine(world.state, station, Math.random()), icon: 'radio' });
  }

  function nextStation(): void {
    const at = ORDER.indexOf(world.state.life.radio.station as StationId);
    tune(ORDER[at + 1] ?? (at < 0 ? ORDER[0] : null));
  }

  function onKey(event: KeyboardEvent): void {
    if (!event.repeat && !event.metaKey && !event.ctrlKey && world.free) nextStation();
  }

  return {
    create: () => {
      start();
      world.scene.input.keyboard!.on('keydown-R', onKey);
    },
    update: () => {
      start();
      setVolume();
    },
    command: (action, arg) => {
      if (action === 'radio:tune') tune(arg ? arg as StationId : null);
      else if (action === 'radio:volume') {
        world.apply(state => patchLife(state, 'radio', { volume: Number(arg) }));
        setVolume();
      } else if (action === 'radio:skip') player?.skip();
      else return false;
      return true;
    },
    destroy: () => {
      world.scene.input.keyboard?.off('keydown-R', onKey);
      player?.destroy();
      player = null;
    },
  };
}
