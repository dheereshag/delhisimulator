import type { IconId } from '../../art/icons.ts';
import type { Buy } from '../../life/farm/gear.ts';

/** What the cart from Sweetwell brings, for the menu at the pump and for the phone. */
export const GOODS: Record<Buy, { icon: IconId; name: string; about: string }> = {
  diesel: { icon: 'farm-diesel', name: 'Diesel pump', about: 'any hour, ₹24 for 100 l' },
  electric: { icon: 'farm-electric', name: 'Tube well, motor', about: 'half price, at night' },
  sprinkler: { icon: 'farm-sprinkler', name: 'Sprinklers', about: 'a fifth less water' },
  drip: { icon: 'farm-drip', name: 'Drip lines', about: 'two fifths less water' },
  timer: { icon: 'farm-timer', name: 'A box with a dial', about: 'waters by itself' },
  stabiliser: { icon: 'farm-stabiliser', name: 'Voltage stabiliser', about: 'no more burnt motors' },
};
