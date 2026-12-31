import { SPOTS } from '../../art/country/plan.ts';
import { FARM_ASSET } from '../../life/farm.ts';
import { BANK, redeemBy, seizedLoan } from '../../life/loans.ts';
import { spot, type Land, type Part } from './land.ts';
import { Dealer } from './plot/dealer.ts';
import { Purchase } from './plot/purchase.ts';
import { Register } from './plot/register.ts';
import { Stone } from './plot/stone.ts';

/** Plot 214/2: three papers, two brothers, one coat on one chair, and a stone that went for a walk. */
export function plotCase(land: Land): Part {
  const { world } = land;
  new Purchase(land);
  new Register(land);
  new Dealer(land);
  spot(land, 'lock', SPOTS.gate, 26, () => seizedLoan(world.state, FARM_ASSET) ? 'Read the notice on the gate' : null, () => {
    const loan = seizedLoan(world.state, FARM_ASSET);
    if (loan) world.speak(`${BANK}, a lock and a stamp. I have until ${redeemBy(loan)} to pay what is overdue, in the Bank app. After that they sell it, and me with it, nearly.`, 5200);
  });
  return new Stone(land);
}
