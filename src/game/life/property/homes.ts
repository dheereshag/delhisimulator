/** Everywhere he can live, from the bottom of the ladder to the top. The farmhouse is built in the country and listed here. */
export const HOME_IDS = ['room', 'kitchenette', 'flat', 'floor', 'farmhouse', 'villa'] as const;
export type HomeId = (typeof HOME_IDS)[number];

/** Homes that an agent has the keys to. */
export const MARKET = ['kitchenette', 'flat', 'floor', 'villa'] as const;
export type MarketId = (typeof MARKET)[number];

export interface HomeKind {
  name: string;
  /** The building. Which door in it is his depends on the one that he took. */
  address: string;
  /** In his words, on the ladder. */
  about: string;
  rooms: string;
  /** Rupees for 30 days, or 0 when nobody lets one. */
  rent: number;
  /** What it costs to buy, or 0 when nobody sells it. */
  price: number;
  /** What an owner pays every 30 days for the lift, the guard and the water. */
  upkeep: number;
  /** Fun on every morning he wakes up here, on top of whatever he has bought. */
  cosy: number;
  /** Share of better sleep. */
  sleep: number;
  /** Degrees that the building keeps out. */
  cool: number;
  /** Friends that fit in at once. */
  guests: number;
  /** People who can live here without counting whose turn it is. */
  beds: number;
  /** A room that he can let while he lives here. */
  spare: boolean;
}

export const HOMES: Record<HomeId, HomeKind> = {
  room: {
    name: 'Room 11', address: 'Room 11, Lane No. 9', about: 'Four walls, one window, a landlady.', rooms: 'One room, washroom outside',
    rent: 4500, price: 0, upkeep: 0, cosy: 0, sleep: 0, cool: 0, guests: 3, beds: 1, spare: false,
  },
  kitchenette: {
    name: 'One room and a kitchen', address: 'Blue Gate House', about: 'The kitchen has a wall. The onions stay on their own side.', rooms: 'One room, a kitchen, a bathroom',
    rent: 8000, price: 120_000, upkeep: 900, cosy: 1, sleep: 0.05, cool: 1, guests: 4, beds: 1, spare: false,
  },
  flat: {
    name: 'Two-bedroom flat', address: 'Yamuna Apartments', about: 'A lift, a guard, a balcony and a committee.', rooms: 'Living room, two bedrooms, kitchen, balcony',
    rent: 14_000, price: 300_000, upkeep: 2400, cosy: 3, sleep: 0.1, cool: 1, guests: 7, beds: 2, spare: true,
  },
  floor: {
    name: 'A whole floor', address: 'Gulmohar House', about: 'One whole floor, and the roof that comes with it.', rooms: 'Big living room, two bedrooms, kitchen, own roof',
    rent: 25_000, price: 600_000, upkeep: 4000, cosy: 4, sleep: 0.12, cool: 2, guests: 12, beds: 3, spare: true,
  },
  farmhouse: {
    name: 'The farmhouse', address: 'The farmhouse', about: 'You build this one yourself, an hour from here, brick by brick.', rooms: 'One room, a veranda, a lot of sky',
    rent: 0, price: 0, upkeep: 0, cosy: 0, sleep: 0, cool: 0, guests: 12, beds: 2, spare: false,
  },
  villa: {
    name: 'A house in Orchid Enclave', address: 'Orchid Enclave', about: 'Marble. An echo with its own echo. Somebody else’s idea of enough.', rooms: 'A hall, a library wall, two bedrooms, a garden',
    rent: 0, price: 1_500_000, upkeep: 12_000, cosy: 6, sleep: 0.15, cool: 3, guests: 16, beds: 4, spare: true,
  },
};

export const isHome = (id: string | null | undefined): id is HomeId => HOME_IDS.includes(id as HomeId);
export const isForSale = (id: string | null | undefined): id is MarketId => MARKET.includes(id as MarketId);

/** The bank knows each home by this name. A home that was lost and bought again is a new one to them. */
export const deedOf = (id: MarketId, since: number): string => `home:${id}:${since}`;
