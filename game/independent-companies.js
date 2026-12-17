/**
 * Grey Pennon is an existing independent free company in canon, led by Berric Kest.
 * This state layer records its contracts and verified musters without inventing a
 * permanent strength or adding personnel to any polity army or the Black Banner.
 */
export const GREY_PENNON_COMPANY = Object.freeze({
  id: 'grey_pennon_company',
  name: 'Grey Pennon Company',
  commanderId: 'berric_kest',
  contractMusterOfficerId: 'deren_kaust',
  organizationalType: 'independent_free_company',
  homeLocationId: 'thornwall_keep',
  statusAtCampaignStart: 'uncontracted',
  hasFixedStandingStrength: false,
  countsTowardPolityStandingArmy: false,
  countsTowardMarcherStandingArmy: false,
  countsTowardBlackBanner: false,
  authorityBoundary: 'Berric Kest commands Grey Pennon and retains final contract and deployment authority. Deren Kaust verifies musters and terms, and may command a detachment only when Berric delegates it. The company has no authority over Thornwall Keep, Marcher League forces, imperial armies or the Black Banner.'
});

export function createInitialIndependentCompanyState() {
  return {
    [GREY_PENNON_COMPANY.id]: {
      ...GREY_PENNON_COMPANY,
      status: 'uncontracted',
      locationId: GREY_PENNON_COMPANY.homeLocationId,
      personnel: {
        enrolled: null,
        deployableFighters: null,
        supportPersonnel: null,
        lastVerifiedMusterId: null,
        lastVerifiedMusterDay: null
      },
      finances: {
        openingBalanceSM: null,
        availableBalanceSM: null,
        outstandingWagesSM: null,
        lastAuditedDay: null
      },
      activeContracts: [],
      pendingOffers: [],
      completedContracts: [],
      lastMuster: {
        day: 1,
        status: 'not_verified',
        note: 'Grey Pennon has no fixed standing strength. No opening personnel total or active contract is assumed; each deployment requires a dated, verified muster.'
      }
    }
  };
}
