/**
 * Independent-company baseline kept separate from every polity army and the Black Banner.
 * The opening roster is a company muster, not a new garrison or standing-army increment.
 */
export const GREY_PENNON_COMPANY = Object.freeze({
  id: 'grey_pennon_company',
  name: 'Grey Pennon Company',
  commanderId: 'deren_kaust',
  organizationalType: 'independent_free_company',
  homeLocationId: 'thornwall_keep',
  enrolledPersonnel: 120,
  deployableFighters: 96,
  supportPersonnel: 24,
  statusAtCampaignStart: 'uncontracted',
  countsTowardPolityStandingArmy: false,
  countsTowardMarcherStandingArmy: false,
  countsTowardBlackBanner: false,
  authorityBoundary: 'Deren Kaust commands only Grey Pennon personnel. The company has no authority over Thornwall Keep, Marcher League forces, imperial armies or the Black Banner.'
});

export function createInitialIndependentCompanyState() {
  return {
    [GREY_PENNON_COMPANY.id]: {
      ...GREY_PENNON_COMPANY,
      status: 'uncontracted',
      locationId: GREY_PENNON_COMPANY.homeLocationId,
      personnel: {
        enrolled: GREY_PENNON_COMPANY.enrolledPersonnel,
        deployableFighters: GREY_PENNON_COMPANY.deployableFighters,
        supportPersonnel: GREY_PENNON_COMPANY.supportPersonnel
      },
      finances: {
        openingBalanceSM: null,
        availableBalanceSM: null,
        outstandingWagesSM: null,
        lastAuditedDay: null
      },
      activeContracts: [],
      pendingContracts: [],
      completedContracts: [],
      lastMuster: {
        day: 1,
        status: 'recorded_baseline',
        note: 'Opening roster is a declared company muster; no active contract or verified opening cash balance is assumed.'
      }
    }
  };
}
