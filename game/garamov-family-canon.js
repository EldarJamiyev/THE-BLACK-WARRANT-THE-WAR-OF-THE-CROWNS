/**
 * House Garamov dynastic family members who are present at Blackthorne Keep
 * but are not part of the fixed Officers, Counsel & Wardens institutional cast.
 */
export const GARAMOV_FAMILY_CHARACTERS = [
  {
    id: 'darian_garamov',
    art: 'assets/art/characters/Darian Garamov — The Acknowledged Son of House Garamov.jpg',
    name: 'Darian Garamov',
    title: 'The Acknowledged Son of House Garamov',
    gender: 'male',
    age: 13,
    ageAtCampaignStart: 13,
    minorLocked: true,
    polityId: 'garamov_domain',
    locationId: 'blackthorne_keep',
    role: 'dynastic_family_youth',
    occupation: 'Acknowledged natural son; supervised student of House and Academy disciplines',
    personality: { honour: 92, ambition: 48, cynicism: 12, paranoia: 8, mercy: 82, greed: 0, compactLoyalty: 100, pragmatism: 78 },
    publicStance: 'Eldar Garamov’s openly acknowledged natural son by Lady Eveline Rosenthal. Studies at Blackthorne Keep and the Blackthorne Academy under adult supervision. He has no House office, command, field deployment or Black Banner membership.',
    hiddenThought: 'I want Father to trust my judgement, not merely praise my blood. The people in this House matter more than proving myself in front of them.',
    officeBoundaries: 'Darian has no command or independent access to protected sources. His study of crimes, spycraft, coded networks and counter-surveillance is theoretical and defensive. He is not a rogue, criminal, spy, assassin or operative; lessons create no military headcount.',
    initialRelation: { trust: 100, standing: 100, deterrence: 12, respect: 100, loyalty: 100, affection: 100, fear: 0, resentment: 0 }
  }
];
