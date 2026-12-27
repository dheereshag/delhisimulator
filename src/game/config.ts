export const TILE_SIZE = 16;
export const VIEW_WIDTH = 320;
export const VIEW_HEIGHT = 240;
export const MAP_COLS = 32;
export const MAP_ROWS = 23;
export const WORLD_WIDTH = MAP_COLS * TILE_SIZE;
export const WORLD_HEIGHT = MAP_ROWS * TILE_SIZE;

export const INITIAL_CONFIG = {
  characterName: 'Aman',
  areaLabel: 'Uttam Nagar, West Delhi',
  roomLabel: 'Room 101',
  rentNote: 'Rent ₹4,500 · 5 din baki',
  day: 1,
  minuteOfDay: 7 * 60, // 7:00 AM
  balanceInr: 340,
  health: 82,
  energy: 54,
  hunger: 68,
  mood: 48,
  aqiBase: 380,
  temperatureC: 36,
} as const;

export const SIM_RATES = {
  msPerGameMinute: 1000,
  hungerDrainPerMin: 0.14,
  energyDrainRoomPerMin: 0.08,
  energyDrainCorridorPerMin: 0.1,
  energyDrainGullyPerMin: 0.14,
  moodDrainRoomNoFanPerMin: 0.06,
  moodDrainRoomFanPerMin: 0.015,
  moodDrainCorridorPerMin: 0.04,
  moodDrainGullyPerMin: 0.09,
  healthDrainGullyPerMin: 0.04,
  snoozeMinutes: 10,
  snoozeEnergyGain: 4,
  snoozeMoodDelta: -3,
  napMinutes: 25,
  napEnergyGain: 18,
  napHungerDelta: -4,
  napMoodGain: 4,
  gullyAqiBonus: 34,
  gullyTempBonus: 2,
  corridorAqiBonus: 12,
  corridorTempBonus: 1,
  fanTempRelief: 2,
} as const;

export const ZONE_LABELS = {
  room: 'Kamra 101',
  corridor: 'PG Corridor',
  gully: 'Delhi Gully',
} as const;

export const SCRIPT = {
  alarmStart: 'Uth jaa bhai... 7 baj gaye. Alarm baja jaa raha hai.',
  snoozeLines: [
    'Bas 10 minute aur... pakka uth jaunga.',
    'Thoda aur so leta hoon... Delhi subah waise bhi dheere jaagti hai.',
    'Arre yaar, kitni neend aa rahi hai... ek last snooze.',
  ],
  alarmWake: 'Theek hai, uth gaya. Chai ka jugaad dekhna padega.',
  napStart: 'Thodi der let jaata hoon... aankhein jal rahi hain.',
  napEnd: 'Halka sa nap ho gaya. Ab thoda behtar lag raha hai.',
  phoneInspect: 'Battery 14% bachi hai. Mummy ke 2 missed calls aur bank ka SMS.',
  lightOn: 'Tubelight ON — thoda flicker kar rahi hai, kaam chal jayega.',
  lightOff: 'Tubelight OFF — kamre mein bas khidki ki dhundhli roshni hai.',
  fanOn: 'Pankha ON — ghargharahat ke saath thodi hawa mili.',
  fanOff: 'Pankha OFF — garmi wapas chipakne lagi.',
  roomDoorOpen: 'Darwaza khol diya. Halka sa charr-charr awaaz aayi.',
  roomDoorClose: 'Darwaza band karke kundi laga di.',
  mainGateOpen: 'Main gate khula — bahar Delhi ki dhoop aur dhuaan dono ready hain.',
  mainGateClose: 'Main gate band kar diya.',
  stove: 'Gas cylinder aadha khaali lag raha hai... kal subah dekhenge.',
  tiffin: 'Steel tiffin mein raat ki thandi roti bachi hai. Naashte ka bharosa nahi.',
  bucket: 'Paani bhar ke rakha hai. Subah motor sirf 40 minute chalti hai.',
  window: 'Bahar poora dhuaan hai... AQI 380 ke paar lag raha hai.',
  almirah: 'Purani steel almirah. Do shirt, ek jeans aur rent ki parchi.',
  calendar: 'December aa gaya... rent dene mein sirf 5 din baki hain.',
  neighborDoor: 'Room 102 — Sharma ji abhi so rahe hain, shayad night shift thi.',
  shoeRack: 'Chappalon ka dher. Meri ek chappal abhi bhi tooti hui hai.',
  waterDrum: 'Building ka shared drum. Upar se thodi kaai dikh rahi hai.',
  meterBox: 'Bijli meter ki taarein jungli bel ki tarah uljhi hain. Reading dekh ke dar lagta hai.',
  stairs: 'Chhat aur neeche jaane ka raasta abhi lock lag raha hai. Main gate se niklo.',
  chaiTapri: 'Chai Tapri (₹10) abhi band hai... Chacha 8 baje shutter kholenge.',
  strayDog: 'Bholu araam se soya hua hai. Isko rent ki tension nahi hai.',
  scooter: 'Padosi ka purana scooter. Kick maarte-maarte subah nikal jaati hai.',
  gullyWestEnd: 'Aage main road ka traffic hai. Abhi yahin gully mein rehna better hai.',
  gullyEastEnd: 'Mod ke aage naali aur tempo stand hai. Abhi udhar kaam nahi.',
} as const;
