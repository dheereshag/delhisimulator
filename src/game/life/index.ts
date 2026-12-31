import * as z from 'zod';
import { abroadSchema, initialAbroad } from './abroad/state.ts';
import { bodySchema, initialBody } from './body.ts';
import { catsSchema, initialCats } from './cats/state.ts';
import { citySchema, initialCity } from './city.ts';
import { comfortSchema, initialComfort } from './comfort.ts';
import { farmSchema, initialFarm } from './farm.ts';
import { datingSchema, initialDating } from './dating/state.ts';
import { enclaveSchema, initialEnclave } from './enclave/slice.ts';
import { festivalsSchema, initialFestivals } from './festivals.ts';
import { flatSchema, initialFlat } from './flat.ts';
import { flightsSchema, initialFlights } from './flights/state.ts';
import { flowersSchema, initialFlowers } from './flowers/state.ts';
import { galiSchema, initialGali } from './gali.ts';
import { garageSchema, initialGarage } from './garage.ts';
import { gigSchema, initialGig } from './gig.ts';
import { gymSchema, initialGym } from './gym.ts';
import { initialJourney, journeySchema } from './journey.ts';
import { initialLoans, loansSchema } from './loans.ts';
import { mended } from './mend.ts';
import { initialRespect, respectSchema } from './missions/districts.ts';
import { initialPressure, pressureSchema } from './missions/slips.ts';
import { initialMissions, missionsSchema } from './missions/state.ts';
import { initialNeeds, needsSchema } from './needs.ts';
import { initialOffice, officeSchema } from './office/state.ts';
import { initialOutings, outingsSchema } from './outings.ts';
import { initialPapers, papersSchema } from './papers/state.ts';
import { initialProperty, propertySchema } from './property/slice.ts';
import { initialQuests, questsSchema } from './quests.ts';
import { initialRadio, radioSchema } from './radio.ts';
import { initialRate, rateSchema } from './rate/state.ts';
import { initialRecords, recordsSchema } from './records.ts';
import { initialSkills, skillsSchema } from './skills.ts';
import { initialSocial, socialSchema } from './social.ts';
import { initialStall, stallSchema } from './stall.ts';
import { initialStats, statsSchema } from './stats.ts';
import { initialStunts, stuntsSchema } from './stunts.ts';
import { initialTerrace, terraceSchema } from './terrace.ts';
import { initialTreats, treatsSchema } from './treats.ts';

/** Everything beyond work, rent and the scooter. One damaged value resets alone instead of losing the whole save. */
export const lifeSchema = z.object({
  stats: statsSchema.catch(initialStats),
  skills: mended(skillsSchema, initialSkills),
  needs: mended(needsSchema, initialNeeds),
  social: mended(socialSchema, initialSocial),
  gig: mended(gigSchema, initialGig),
  flat: mended(flatSchema, initialFlat),
  stall: mended(stallSchema, initialStall),
  quests: mended(questsSchema, initialQuests),
  outings: mended(outingsSchema, initialOutings),
  records: mended(recordsSchema, initialRecords),
  // Added after the first saves of this version, so it has to be able to be missing.
  radio: mended(radioSchema, initialRadio).default(initialRadio),
  comfort: mended(comfortSchema, initialComfort).default(initialComfort),
  loans: mended(loansSchema, initialLoans).default(initialLoans),
  terrace: mended(terraceSchema, initialTerrace).default(initialTerrace),
  body: mended(bodySchema, initialBody).default(initialBody),
  gali: mended(galiSchema, initialGali).default(initialGali),
  city: mended(citySchema, initialCity).default(initialCity),
  garage: mended(garageSchema, initialGarage).default(initialGarage),
  stunts: mended(stuntsSchema, initialStunts).default(initialStunts),
  gym: mended(gymSchema, initialGym).default(initialGym),
  office: mended(officeSchema, initialOffice).default(initialOffice),
  rate: mended(rateSchema, initialRate).default(initialRate),
  enclave: mended(enclaveSchema, initialEnclave).default(initialEnclave),
  papers: mended(papersSchema, initialPapers).default(initialPapers),
  farm: mended(farmSchema, initialFarm).default(initialFarm),
  festivals: mended(festivalsSchema, initialFestivals).default(initialFestivals),
  treats: mended(treatsSchema, initialTreats).default(initialTreats),
  dating: mended(datingSchema, initialDating).default(initialDating),
  property: mended(propertySchema, initialProperty).default(initialProperty),
  journey: mended(journeySchema, initialJourney).default(initialJourney),
  abroad: mended(abroadSchema, initialAbroad).default(initialAbroad),
  flights: mended(flightsSchema, initialFlights).default(initialFlights),
  missions: mended(missionsSchema, initialMissions).default(initialMissions),
  pressure: mended(pressureSchema, initialPressure).default(initialPressure),
  respect: mended(respectSchema, initialRespect).default(initialRespect),
  flowers: mended(flowersSchema, initialFlowers).default(initialFlowers),
  cats: mended(catsSchema, initialCats).default(initialCats),
});

export type Life = z.infer<typeof lifeSchema>;

export function initialLife(): Life {
  return {
    stats: initialStats(), skills: initialSkills(), needs: initialNeeds(), social: initialSocial(), gig: initialGig(),
    flat: initialFlat(), stall: initialStall(), quests: initialQuests(), outings: initialOutings(), records: initialRecords(),
    radio: initialRadio(), comfort: initialComfort(), loans: initialLoans(), terrace: initialTerrace(), body: initialBody(), gali: initialGali(),
    city: initialCity(), garage: initialGarage(), stunts: initialStunts(), gym: initialGym(), office: initialOffice(), rate: initialRate(), enclave: initialEnclave(), papers: initialPapers(),
    farm: initialFarm(), festivals: initialFestivals(), treats: initialTreats(), dating: initialDating(), property: initialProperty(), journey: initialJourney(), abroad: initialAbroad(), flights: initialFlights(),
    missions: initialMissions(), pressure: initialPressure(), respect: initialRespect(), flowers: initialFlowers(), cats: initialCats(),
  };
}

/** Replaces part of one slice. */
export function patchLife<S extends { life: Life }, K extends keyof Life>(state: S, slice: K, change: Partial<Life[K]>): S {
  return { ...state, life: { ...state.life, [slice]: { ...state.life[slice], ...change } } };
}
