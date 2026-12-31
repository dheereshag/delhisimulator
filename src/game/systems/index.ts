import { createAirport } from './airport.ts';
import { createAbroad } from './abroad.ts';
import { createAmbience } from './ambience.ts';
import { createBank } from './bank.ts';
import { createBody } from './body.ts';
import { createDating } from './dating.ts';
import { createEnclave } from './enclave.ts';
import { createEncounters } from './encounters.ts';
import { createFestivals } from './festivals.ts';
import { createFlowers } from './flowers.ts';
import { createGali } from './gali.ts';
import { createGarage } from './garage.ts';
import { createGig } from './gig.ts';
import { createGym } from './gym.ts';
import { createRadio } from './radio.ts';
import { createWashroom } from './washroom.ts';
import { createWeather } from './weather.ts';
import { createLeisure } from './leisure.ts';
import { createLandmarks } from './landmarks.ts';
import { createMissions } from './missions.ts';
import { createOffice } from './office.ts';
import { createCats } from './cats.ts';
import { createCrowd } from './crowd.ts';
import { createCricket } from './cricket.ts';
import { createKnockables } from './knockables.ts';
import { createRoads } from './roads.ts';
import { createPassport } from './passport.ts';
import { createPet } from './pet.ts';
import { createPressure } from './pressure.ts';
import { createProperty } from './property.ts';
import { createGuide } from './guide.ts';
import { createQuests } from './quests.ts';
import { createScooter } from './scooter.ts';
import { createSocial } from './social.ts';
import { createStall } from './stall.ts';
import { createSurround } from './surround.ts';
import { createHome } from './home.ts';
import { createTerrace } from './terrace.ts';
import { createCountry } from './country.ts';
import { createTreats } from './treats.ts';
import { createTrips } from './trips.ts';
import { createTyreMarks } from './tyreMarks.ts';
import type { System, World } from './world.ts';

/** In the order they are created and updated. */
export function createSystems(world: World): System[] {
  return [
    createWeather(world),
    createAmbience(world),
    createRadio(world),
    createBank(world),
    createBody(world),
    createWashroom(world),
    createLandmarks(world),
    createGali(world),
    createTerrace(world),
    createHome(world),
    createCrowd(world),
    createCricket(world),
    createGig(world),
    createGym(world),
    createRoads(world),
    createKnockables(world),
    createTyreMarks(world),
    createScooter(world),
    createOffice(world),
    createGarage(world),
    createEnclave(world),
    createProperty(world),
    createSocial(world),
    createDating(world),
    createPet(world),
    createFlowers(world),
    createCats(world),
    createStall(world),
    createFestivals(world),
    createPassport(world),
    createCountry(world),
    createEncounters(world),
    createTreats(world),
    createLeisure(world),
    createAbroad(world),
    createTrips(world),
    createAirport(world),
    createMissions(world),
    createPressure(world),
    createQuests(world),
    createGuide(world),
    createSurround(world),
  ];
}
