import type { MissionId } from '../../life/missions.ts';
import type { Script } from './run.ts';
import { buffalo } from './scenes/buffalo.ts';
import { bus } from './scenes/bus.ts';
import { buyer } from './scenes/buyer.ts';
import { chairs } from './scenes/chairs.ts';
import { election } from './scenes/election.ts';
import { form } from './scenes/form.ts';
import { friday } from './scenes/friday.ts';
import { fridge } from './scenes/fridge.ts';
import { fuse } from './scenes/fuse.ts';
import { guddi } from './scenes/guddi.ts';
import { kilos } from './scenes/kilos.ts';
import { list } from './scenes/list.ts';
import { logout } from './scenes/logout.ts';
import { metres } from './scenes/metres.ts';
import { registry } from './scenes/registry.ts';
import { reverse } from './scenes/reverse.ts';
import { shirt } from './scenes/shirt.ts';
import { tickets } from './scenes/tickets.ts';
import { umbrella } from './scenes/umbrella.ts';
import { weddings } from './scenes/weddings.ts';

/** What each of the twenty is made of. */
export const SCRIPTS: Record<MissionId, Script> = {
  buffalo, bus, buyer, chairs, election, form, friday, fridge, fuse, guddi,
  kilos, list, logout, metres, registry, reverse, shirt, tickets, umbrella, weddings,
};
