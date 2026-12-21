/**
 * Wider-universe campaign crossroads that connect existing sovereigns,
 * claimants, custodians and Garamov officers through conditional decisions.
 *
 * These are authored campaign dilemmas, not fixed historical events. They add
 * no person, office, settlement, route, force, resource, treaty or campaign
 * outcome. Each chain uses the existing three-stage authored-event system.
 */
export const GARAMOV_THRESHOLD_DIPLOMATIC_SEEDS = [
  [
    "The Invitation That Does Not Cross the Seal",
    "A formal request asks House Garamov to receive an external delegation at Frostgate Outer Hall, the supervised diplomatic hall outside the surveyed Domain boundary. Serella Garamov checks the packet's custody and classifies it as diplomatic correspondence only: it is not a succession instrument, a Compact amendment, a travel permit or authority to pass the Gateworks. The invitation's existence does not mean an audience has been accepted.",
    "serella_garamov",
    "Great Survey Archive, Blackthorne Keep",
    2,
    [
      "Register the original as diplomatic correspondence and issue only an authenticated receipt.",
      "Request a corrected copy and named custody witness before fixing any audience.",
      "Return the wording for revision because it implies an entry right that no invitation can grant."
    ],
    "garamov_seven_at_the_threshold",
    "The Seven at the Threshold",
    1,
    180
  ],
  [
    "Hospitality Without a Civil Exception",
    "Aliya Jamiyeva reviews the practical consequences of a possible meeting at Frostgate Outer Hall: staff availability, civilian traffic, market disruption, public notice, household privacy and the separation of ordinary provisioning from ceremonial expense. Her civil authority can arrange lawful hospitality and protect Ward residents from an unfunded burden; it cannot waive frontier inspection, activate the Standing Regency Writ or promise an external party entry into the Domain.",
    "aliya_jamiyeva",
    "Blackthorne Ward",
    2,
    [
      "Prepare a published civil reception plan with separately authorised costs and no change to entry law.",
      "Offer a limited written exchange first and leave any in-person date open.",
      "Postpone reception until staffing, route condition and the sender's corrected terms are independently confirmed."
    ],
    "garamov_seven_at_the_threshold",
    "The Seven at the Threshold",
    2,
    182
  ],
  [
    "Seven Voices, One Sovereign Answer",
    "At the Black Banner Bastion, Eldar Garamov hears the matter without confusing the responsibilities of those around him. Aliya addresses civilian reception and public cost; Serella distinguishes the invitation from a dynastic instrument; Cedric protects the chain of command; Aldwin checks readiness without inflating the muster; Kael assesses the approach and the limits of an escort; Toğrul remains Eldar's personal household champion. The sovereign's answer may define a meeting at the Outer Hall, but it does not open Frostgate, create a new route or transfer command.",
    "cedric_ravenshield",
    "Black Banner Bastion, Blackthorne Keep",
    2,
    [
      "Authorise a scheduled audience at the supervised Outer Hall, without passage beyond the existing inspection chain.",
      "Require a written exchange first and leave any audience date uncommitted until the sender answers.",
      "Decline the proposed audience while preserving ordinary lawful courier correspondence."
    ],
    "garamov_seven_at_the_threshold",
    "The Seven at the Threshold",
    3,
    184
  ]
];

export const NORTHERN_COMPACT_COURTESY_SEEDS = [
  [
    "The Third Copy at Rimegard",
    "At Rimegard, King Rovan III's officers place the third authenticated copy of the Great Garamov Survey beside the Crown's current correspondence concerning the northern frontier. The copy confirms the established surveyed record; it does not create an additional passage, a new toll, an imperial command right or a fresh obligation of military assistance. Rovan's respect for the Compact is expressed through careful wording rather than an automatic promise of troops.",
    "rovan_iii",
    "Rimegard",
    2,
    [
      "Acknowledge the authenticated copy and confine the reply to obligations already written in the Compact.",
      "Request a separate technical comparison of the copy's custody marks before using it in new correspondence.",
      "Decline to treat the copy as authority for any additional demand on the Domain."
    ],
    "northern_compact_courtesy",
    "The Crown Beyond the Gate",
    1,
    190
  ],
  [
    "The Road Cannot Sign a Promise",
    "Torvan Keld reviews the northern wording against the practical distinction between a recognised right and a passable road. Weather, snow loading, repair, inspection, local permission and the capacity to move stores remain facts that must be checked when the movement is proposed. A courteous royal letter cannot certify a bridge, open a seasonal approach, supply a convoy or turn an unverified route into an authorised crossing.",
    "torvan_keld",
    "Rimegard",
    2,
    [
      "Attach a dated condition report and make every movement subject to a fresh inspection.",
      "Keep the diplomatic exchange open but withhold any route assurance until the responsible offices report.",
      "Reject the implied schedule and ask that the request name the exact lawful crossing it concerns."
    ],
    "northern_compact_courtesy",
    "The Crown Beyond the Gate",
    2,
    192
  ],
  [
    "A Reply Without a New Alliance",
    "Lucien Veyne examines the proposed answer at Blackthorne Keep. A sound diplomatic reply can preserve Rovan's equal standing, affirm the existing Compact and keep a technical channel open without pretending that the parties have signed a new alliance. Lucien's counsel is not a treaty, and a favourable tone cannot authorise troops, a garrison, an unregistered route or a change to the Domain's constitutional status.",
    "lucien_veyne",
    "Blackthorne Keep",
    2,
    [
      "Send a narrow acknowledgement reaffirming only the existing Compact and authorised passage.",
      "Invite a separate technical exchange on survey custody and road condition, with no military pledge.",
      "Return the draft for correction because it implies an obligation not contained in the Compact."
    ],
    "northern_compact_courtesy",
    "The Crown Beyond the Gate",
    3,
    194
  ]
];

export const CENTRAL_ORDER_WITHOUT_ANNEXATION_SEEDS = [
  [
    "The Duke's Single Map",
    "Duke Roderic Vael presents a coherent argument for central coordination: fragmented reports can delay response, rival authorities can issue incompatible instructions, and a realm under threat needs a common picture. His case is not dismissed as cruelty or vanity. Its weakness is narrower and more serious: a single map does not itself create lawful jurisdiction, local knowledge, safe roads, stores, consent or the means to carry an order out.",
    "roderic_vael",
    "Valedorn",
    2,
    [
      "Receive the memorandum as a serious strategic argument without accepting it as a legal instrument.",
      "Request the strongest local-capacity objection and a revised proposal with bounded powers.",
      "Decline the proposed central authority while preserving a channel for specific, lawful coordination."
    ],
    "central_order_without_annexation",
    "The Map That Cannot Govern by Itself",
    1,
    200
  ],
  [
    "Fourteen Sheets Against One Table",
    "Harlan Wycliffe compares the memorandum's broad map with the Domain's authenticated survey custody: fourteen district sheets, G-01 through G-14, and 121 principal-pillar records. The survey supports measured geography, named boundary sectors and existing roads; it does not prove that every route is open today or that a central office may command local institutions. Harlan reports physical and documentary limits. He does not adjudicate the Compact or decide the sovereign's policy.",
    "harlan_wycliffe",
    "Great Survey Archive, Blackthorne Keep",
    2,
    [
      "Return a measured comparison separating surveyed geography, present condition and legal authority.",
      "Publish only the confirmed sheet references and mark every unsurveyed or current-condition question open.",
      "Withhold endorsement until the proposal identifies who verifies each route, store and local permission."
    ],
    "central_order_without_annexation",
    "The Map That Cannot Govern by Itself",
    2,
    202
  ],
  [
    "The Counsel That Will Not Pretend",
    "Lucien Veyne tests the Duke's argument against the verified survey and the First Garamov Compact. He can explain the strategic appeal of coordination and the cost of fragmentation, but he cannot turn a compelling argument into an amendment, compel the Seven Hearths or speak in Eldar's name. His counsel must leave the political disagreement visible and identify which questions require a lawful proposal rather than a rhetorical victory.",
    "lucien_veyne",
    "Blackthorne Keep",
    2,
    [
      "Answer with the Compact's text and verified local capacity, inviting a narrow technical question.",
      "Separate the political premise from operational facts and require each claim to be examined on its own evidence.",
      "Require any constitutional proposal to use the Compact's existing amendment process before further negotiation."
    ],
    "central_order_without_annexation",
    "The Map That Cannot Govern by Itself",
    3,
    204
  ]
];

export const VALEDORN_CUSTODY_BEFORE_RECOGNITION_SEEDS = [
  [
    "The Seal at the Registrar's Table",
    "Kerran Vale, the Iron Writ and Chief Registrar and Custody Examiner, receives a claimant-associated supporting copy for custody examination. He records the seal impression, the condition of the packet, the person who delivered it and the limits of what the copy can prove. A complete custody entry does not authenticate the underlying claim, establish the missing original, identify an author or resolve the High Throne's recognition question.",
    "kerran_vale",
    "Valedorn",
    2,
    [
      "Preserve the original packet and record every handover before any comparison is attempted.",
      "Make a controlled copy for comparison while retaining the original's separate custody record.",
      "Return the packet for a witnessed handover because the delivery record is incomplete."
    ],
    "valedorn_custody_before_recognition",
    "The Seal Before Recognition",
    1,
    210
  ],
  [
    "The Witness Who Keeps Her Own Copy",
    "Lady Maerwynn Solmere considers whether to provide a further copy of material already within her own documentary possession. She can state what she holds and what she is willing to submit; she cannot make another person's testimony true, supply a missing genealogy by implication or force Kerran Vale to certify a result he has not examined. Her caution is not proof of innocence or guilt. It is a claimant's right to know what is being copied, retained and attributed to her.",
    "maerwynn_solmere",
    "Valedorn",
    2,
    [
      "Submit the copy with a written provenance statement and retain the claimant's own receipt.",
      "Permit comparison only in the registrar's controlled room, with no public claim of authentication.",
      "Decline the additional submission until the custody terms and permitted use are stated."
    ],
    "valedorn_custody_before_recognition",
    "The Seal Before Recognition",
    2,
    212
  ],
  [
    "The Queen's Unfinished Decision",
    "Queen Isolde Valemont receives the registrar's narrow status report. It distinguishes a received packet, a custody-complete copy, an authenticated original, a legal finding and political recognition. Isolde must govern while the succession question remains unresolved; she need not pretend that delay is harmless, but she cannot manufacture certainty to make the court appear settled. The four-of-seven recognition requirement remains unchanged, and no claimant outcome is decided by this report.",
    "isolde_valemont",
    "Valedorn",
    2,
    [
      "Acknowledge custody only and request comparison against the relevant original without calling the claim verified.",
      "Publish a narrow procedural notice and keep each claimant's submission separately attributed.",
      "Withhold public judgement until every relied-upon source has an identified custody path."
    ],
    "valedorn_custody_before_recognition",
    "The Seal Before Recognition",
    3,
    214
  ]
];

export const ASH_VOICE_PUBLIC_RECORD_SEEDS = [
  [
    "The Ledger That Does Not Name a Villain",
    "At Blackfen, Veyra Sorn reviews a public account of hardship and relief claims assembled from attributed statements and available receiving records. The account may establish that households reported a burden; it does not by itself establish the burden's cause, the identity of a responsible office or the existence of a conspiracy. Veyra's political voice is strongest when she gives ordinary people room to disagree rather than claiming that every household shares one conclusion.",
    "veyra_sorn",
    "Blackfen",
    2,
    [
      "Publish the confirmed shortfall and label its cause unresolved, preserving each witness's consent.",
      "Seek a second public record and independent receipt comparison before making a causal claim.",
      "Withhold the allegation while leaving a protected route for households to submit evidence."
    ],
    "ash_voice_public_record",
    "The Voice and the Provenance of a Claim",
    1,
    220
  ],
  [
    "The Counsel Between a Claim and a Cause",
    "Lucien Veyne reviews the public account after its lawful receipt at Blackthorne Keep. He separates what the statements directly report, what the store records confirm, what the route register can establish and what remains inference. He may criticise the policy that left a gap, but he cannot identify an unnamed actor by deduction or turn a political interpretation into a judicial finding. The distinction protects the credibility of both the critic and the people whose experience is being described.",
    "lucien_veyne",
    "Blackthorne Keep",
    2,
    [
      "Prepare a source-indexed brief that separates direct testimony, receipts and inference.",
      "Request corroboration from the responsible public offices before advising on the cause.",
      "Advise that the claim remain public but explicitly unverified until evidence supports more."
    ],
    "ash_voice_public_record",
    "The Voice and the Provenance of a Claim",
    2,
    222
  ],
  [
    "The Counter-Watch Keeps the Source Safe",
    "Odran Voss checks the courier's seal, handover entry and declared destination without demanding that an unconsenting witness be named in a public copy. He can verify the custody path that the record actually supports; he cannot certify the truth of every statement in the packet, expose a protected source or infer Cassian Garamov's separate secret from an ordinary dispatch. The review remains a limited intelligence-handling action, not a police finding or a new investigation into the Veiled Court.",
    "odran_voss",
    "Blackthorne Keep, Counter-Watch Room",
    2,
    [
      "Verify the courier chain and preserve the witness's identity under the existing protection rules.",
      "Return the packet for one missing receipt while keeping the sealed contents unopened.",
      "Close the custody review as inconclusive without converting uncertainty into an accusation."
    ],
    "ash_voice_public_record",
    "The Voice and the Provenance of a Claim",
    3,
    224
  ]
];
