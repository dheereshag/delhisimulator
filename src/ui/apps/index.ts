import { abroadApp } from './abroad.ts';
import { bankApp } from './bank.ts';
import { calendarApp } from './calendar.ts';
import { callsApp } from './calls.ts';
import { contactsApp } from './contacts.ts';
import { furnitureApp } from './dukaan.ts';
import { flyApp } from './fly.ts';
import { farmApp } from './farm.ts';
import { galleryApp } from './gallery.ts';
import { garageApp } from './garage.ts';
import { gigApp } from './gig.ts';
import { goalsApp } from './goals.ts';
import { gymApp } from './gym.ts';
import { healthApp } from './health.ts';
import { homesApp } from './homes.ts';
import { papersApp } from './papers.ts';
import { radioApp } from './radio.ts';
import { skillsApp } from './skills.ts';
import { stallApp } from './stall.ts';
import { twoCupsApp } from './twoCups.ts';
import { weatherApp } from './weather.ts';
import { workApp } from './work.ts';
import type { PhoneApp } from './app.ts';

/** Home screen order. */
export const phoneApps: PhoneApp[] = [
  goalsApp,
  workApp,
  gigApp,
  stallApp,
  contactsApp,
  callsApp,
  twoCupsApp,
  calendarApp,
  weatherApp,
  galleryApp,
  bankApp,
  garageApp,
  furnitureApp,
  skillsApp,
  healthApp,
  gymApp,
  homesApp,
  papersApp,
  flyApp,
  abroadApp,
  farmApp,
  radioApp,
];
