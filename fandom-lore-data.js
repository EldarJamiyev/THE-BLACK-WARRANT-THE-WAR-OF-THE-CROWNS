/**
 * Reader-facing supplemental lore for the Fandom-style archive.
 *
 * These entries are carefully bounded editorial dossiers. The repository's
 * canon documents, runtime registries and authored manuscripts remain
 * authoritative; this file never changes game state or declares a proposed
 * campaign outcome to be history.
 */
import { MAELOR_GARAMOV_ARCHIVE_DOSSIER } from './game/maelor-garamov-legacy.js';

export const FANDOM_LORE_DOSSIERS = Object.freeze([
  {
    id: "garamov-second-founding",
    category: "History & Dynasties",
    title: "The Second Founding of the Garamov Domain",
    subtitle: "From the War of the Broken Passes to the restored Compact",
    status: "Binding canon · Campaign Day 1 endpoint",
    summary: "The Domain has two founding moments: Maelor's First Garamov Compact and Eldar's restoration through the Second Compact. The intervening Crown occupation broke the first settlement in practice but did not lawfully repeal it.",
    chronology: "Maelor's era is undated; Eldar's age anchors run from fifteen to thirty-two. No absolute calendar years or birthdays are supplied.",
    sections: [
      {
        heading: "I. A jurisdiction made by agreement",
        paragraphs: [
          "Maelor Garamov began as a bonded mountain labourer assigned to dangerous quarry, road and pass works. During the War of the Broken Passes he organized labourers, miners, road crews and valley households into a defensive rising. Its object was not a claim to the Garam throne. It was an end to forced labour, arbitrary seizure and the treatment of mountain settlements as expendable military stores.",
          "The First Garamov Compact was a reciprocal settlement among House Garamov, the Seven Hearths and the Crown of Garam. Maelor negotiated for House Garamov; First Speaker Ysara Venn carried the community assembly's assent; Lord Chancellor Odran Vaust authenticated the Crown's undertaking. The Compact protected bounded self-government, customary rights, lawful passage, courts, common defence and limits on requisition.",
          "The Compact was not a personal favour from a king. Its legal force came from the agreement of its parties. Maelor is remembered as the Chain-Breaker and, in constitutional records, as the Measure-Keeper."
        ]
      },
      {
        heading: "II. Occupation, not lawful extinction",
        paragraphs: [
          "In later generations, the Crown imposed military occupation and dissolved the Domain's self-government in practice. That was a breach of the First Compact, not a lawful repeal. The mountain country endured: settlements, mines, roads, passes and watersheds continued under changing officials.",
          "The precise date, monarch, campaign and administrative sequence of the occupation remain unresolved. The First Compact Scroll survived as a contested legal relic, but its complete custody chain through the occupation is not established. The family genealogy from Maelor to Vane Garamov is also unproven. The Garamov name survived as a family name and memory of the Compact, not as evidence of uninterrupted sovereign inheritance."
        ]
      },
      {
        heading: "III. The age-fifteen rupture",
        paragraphs: [
          "By Eldar's generation, the Garamov family was common-born in social standing. Roderan Garamov had earned his rank through imperial military service and become Lord Marshal of the Frost-Vanguard. He was not Grand Duke, Warden-Lord or sovereign of the Domain. Elira Garamov worked in field medical support, supply accounting and casualty records; she was not a Duchess.",
          "When Eldar was fifteen, King Arveth II ordered Roderan tried and publicly executed after he refused punitive orders against mountain households and defended unpaid veterans. Eldar witnessed the execution. Arveth's custody command, directed by Lord Marshal Bastian Harrow, seized Elira as a hostage. Serella, Eldar and eleven-year-old Toğrul escaped through the mountain communities.",
          "During captivity, Elira secretly preserved names, last verified locations, custody transfers, missing soldiers, confiscated holdings and the orders attached to them. The custody apparatus was known in surviving resistance records as Bitterglass. Bitterglass is a network, not a mapped settlement. The Field Names Ledger survives only in fragments; every surviving item needs provenance review."
        ]
      },
      {
        heading: "IV. Resistance, public mandate and restoration",
        paragraphs: [
          "Eldar entered resistance service as a common-born young man, not as an heir waiting for a title. At eighteen he independently led Frostgate Relief: thirty mounted escorts and pack-mules accompanied his column to a storm-damaged gorge on the Rimegate Road. All forty-two trapped Ironvein miners and winter travellers were brought out alive after a fourteen-hour return. Two escorts died and seven were wounded. Roderan did not commission this operation.",
          "At twenty, after five years of resistance, Eldar and allied mountain communities retook Blackthorne Keep, then a Crown-held garrison. The recovery depended on local organizers, route control, stores, authenticated reports and the Seven Hearths. Eldar accepted a public mandate as Provisional Warden and military protector. This was restored community government, not inheritance from Roderan or a blood claim from Maelor.",
          "At twenty-one, Eldar and the founding circle established the Black Banner as a separate, voluntary, oath-bound brotherhood. At twenty-five, the Red Thaw ended Arveth II's attempt to return by force. Eldar, King Rovan III and the Seven Hearths then sealed the Second Garamov Compact, formally recognizing the restored Domain and Eldar's Grand Dukedom."
        ]
      },
      {
        heading: "V. The Day-1 measure",
        paragraphs: [
          "At Campaign Day 1 Eldar is thirty-two. He has administered the restored territory de facto for twelve years and held formal recognition for seven. The campaign opens at Blackthorne Keep in Late Autumn at 06:00, before Eldar receives physical confirmation of King Aldric III's death.",
          "The Domain remains 18,240 km², with a 31,600 census estimate, a 565 km surveyed frontier, 121 principal pillars, 387 subsidiary cairns and 31 watch stations. The Second Founding changes the historical and constitutional account; it does not silently change the established geographical, treasury, grain, settlement, map or force baselines."
        ]
      }
    ],
    related: ["Roderan Garamov", "Elira Garamov", "Maelor Garamov", "Eldar Garamov", "The Seven Hearths", "Blackthorne Keep", "Frostgate", "The Black Banner"],
    sources: [
      { title: "Garamov Second Founding — binding chronology", path: "docs/GARAMOV_SECOND_FOUNDING_CANON.md" },
      { title: "Eldar Garamov — binding global canon", path: "ELDAR_GARAMOV_CANON.md" },
      { title: "The Valedorn Chronicle · Book I", path: "game/chronicle-book.js" },
      { title: "Second Founding historical manuscript", path: "manuscript/eldar-garamov/red-thaw-of-frostgate.md" }
    ]
  },

  {
    id: "eldar-garamov-restorer",
    category: "Characters & Family",
    title: "Eldar Garamov — The Restorer of the Compact",
    subtitle: "The Warrant · Sovereign of the Garamov Domain · A human at the limit of human potential",
    status: "Binding character canon · age-anchored biography",
    summary: "Eldar is the common-born son of Roderan and Elira, the restorer of the Garamov Domain and a principal party to the Second Compact. His sovereignty rests on public mandate, restored institutions and formal recognition—not an invented unbroken hereditary title from Maelor.",
    chronology: "Age-anchored history from the family rupture at fifteen to Campaign Day 1 at thirty-two. No exact birthday or artificial calendar year is supplied.",
    sections: [
      {
        heading: "Identity, family and the boundary of his authority",
        paragraphs: [
          "Eldar Garamov is the eldest son of Roderan and Elira Garamov; Serella is four years older than Eldar, and Toğrul is four years younger. The siblings escaped together after Roderan's execution and Elira's seizure. Their family was common-born in social standing. Roderan held an earned military rank, not a ducal office; Elira was a field medical and supply-records worker, not a Duchess.",
          "Eldar did not inherit sovereignty from Roderan and is not the founder of the Domain. Maelor Garamov established its first self-governing settlement through the First Compact. Eldar restored the jurisdiction after occupation, accepted a public mandate as Provisional Warden at twenty, and sealed the Second Compact at twenty-five with the Seven Hearths and King Rovan III. At Campaign Day 1 Eldar is the recognized Grand Duke and sovereign of the Garamov Domain and its supreme commander.",
          "His authority is distinct from the independent and delegated offices around him: Aliya's Standing Regency Writ is civil; Serella's Register is dynastic; Halric Sorne's High Court is judicial; Odran Voss's remit is intelligence; Cedric Ravenshield holds military command-continuity responsibility. Eldar's supremacy does not erase the lawful limits and professional duties of those offices."
        ]
      },
      {
        heading: "The human standard",
        paragraphs: [
          "Eldar is the setting's singular peak-human standard. The relevant positive capabilities are fixed at 100/100 on normalized character scales: honour, intelligence and strategic intelligence, courage, strength, speed, endurance, combat mastery, tactical judgement, memory, composure, willpower, discipline, leadership, charisma, authority and resolve. Honour, mercy, loyalty and discipline are maximal; greed, cowardice, needless cruelty, paranoia and cynicism are zero.",
          "The word godlike is metaphorical: Eldar is not divine, magical, supernatural, immortal, omniscient or exempt from ordinary causality. He remains human, finite in information and time, and subject to injury, terrain, fatigue, weather, logistics, law, uncertainty and consequence. Exceptional skill does not make every plan correct, every report true or every outcome guaranteed. Grief and injury do not silently lower his canonical attributes."
        ]
      },
      {
        heading: "Fifteen to twenty-one — the rupture and restoration",
        paragraphs: [
          "At fifteen Eldar witnessed King Arveth II order Roderan's trial and public execution. Arveth's custody command seized Elira as a hostage; Eldar, Serella and eleven-year-old Toğrul escaped into the mountain communities. Eldar entered resistance service as a common-born young man, not as an heir awaiting a crown.",
          "At eighteen he led Frostgate Relief as an independent resistance commander. Thirty mounted escorts and pack-mules accompanied him to the storm-damaged Rimegate gorge. All forty-two trapped Ironvein miners and winter travellers were brought out alive after a fourteen-hour return; two escorts died and seven were wounded. Roderan did not commission the operation.",
          "At nineteen Eldar's consensual adult relationship with Lady Eveline Rosenthal, then eighteen, resulted in the birth of their acknowledged son Darian. Eveline remains an independent co-parent; Darian's acknowledgement does not create an automatic succession claim.",
          "At twenty Eldar and allied mountain communities recovered Blackthorne Keep from its Crown-held garrison. The recovery relied on local organizers, route control, stores, authenticated reports and the Seven Hearths. Eldar accepted the public mandate of Provisional Warden and military protector, and established a provisional administration. At twenty-one he and the founding circle established the separate oath-bound Black Banner with about six hundred experienced volunteers."
        ]
      },
      {
        heading: "Twenty-four to twenty-eight — office, error and cost",
        paragraphs: [
          "At twenty-four Eldar relieved Widow's Notch Sealfort. The operation and its exact wound, losses and chronology remain governed by the character canon and the historical register; its aliases and unresolved associations must not be reassigned to a faction or invented political sponsor.",
          "At twenty-five Eldar defeated the Red Thaw invasion led by deposed King Arveth II and sealed the Second Garamov Compact with King Rovan III and the Seven Hearths. Arveth died armed and actively resisting after refusing surrender; Eldar killed him in single combat. The provisional theatre returns and existing force establishments remain unchanged.",
          "At twenty-six Eldar misjudged a thaw-weakened lower crossing using the best survey available. A household party suffered serious exposure and loss. Eldar halted movement, led recovery, published the review, paid restitution and accepted responsibility. One affected person refused reconciliation; the refusal remains meaningful and is not overwritten by an apology.",
          "At twenty-seven Elira was killed by loyalists during a Bitterglass transfer ordered by Bastian Harrow. Eldar's attempt to reach her failed. During the final search he also made a private call to someone he trusted and received no answer. The recipient, timing and reason remain unresolved; silence alone does not establish betrayal or motive.",
          "At twenty-eight the Greybridge operation lasted four days. Its register records four dead, nine wounded and Eldar's three cracked ribs. The event must not be merged with the separately recorded Ice-Break of Greybridge unless a source establishes their relationship."
        ]
      },
      {
        heading: "Thirty-one to Campaign Day 1",
        paragraphs: [
          "At thirty-one Eldar married Aliya Jamiyeva. Their relationship and shared government are built on mutual judgment, consent and distinct responsibilities; marriage does not dissolve Aliya's independent civil authority or the Standing Regency Writ.",
          "At thirty-two the campaign opens on Late Autumn, Day 1, at 06:00 (Dawn Watch), with Eldar at Blackthorne Keep before Valedorn's courier arrives with physical confirmation of King Aldric III's death. Eldar has administered the restored territory de facto for twelve years and held formal recognition for seven. The opening does not predetermine the High Throne succession, resolve the Seven Seals or settle any player-dependent campaign outcome."
        ]
      }
    ],
    related: ["Roderan Garamov", "Elira Garamov", "Serella Garamov", "Toğrul Garamov", "Aliya Jamiyeva", "Darian Garamov", "Maelor Garamov", "The Seven Hearths", "Blackthorne Keep", "The Black Banner"],
    sources: [
      { title: "Eldar Garamov — binding global canon", path: "ELDAR_GARAMOV_CANON.md" },
      { title: "Garamov Second Founding canon", path: "docs/GARAMOV_SECOND_FOUNDING_CANON.md" },
      { title: "Biographical epic and continuity register", path: "docs/ELDAR_GARAMOV_BIOGRAPHICAL_EPIC_REGISTER.md" },
      { title: "Eldar Garamov — lifetime manuscript index", path: "manuscript/eldar-garamov/README.md" },
      { title: "The Making of the Unconquered", path: "manuscript/eldar-garamov/the-making-of-the-unconquered.md" },
      { title: "The Red Thaw of Frostgate", path: "manuscript/eldar-garamov/red-thaw-of-frostgate.md" },
      { title: "The Valedorn Chronicle · Book I", path: "game/chronicle-book.js" }
    ]
  },
  {
    id: "maelor-first-compact",
    category: "History & Dynasties",
    title: "Maelor Garamov and the First Compact",
    subtitle: "The Chain-Breaker · The Measure-Keeper",
    status: "Binding historical foundation · incomplete genealogy",
    summary: "The Domain's first foundation was a negotiated constitutional settlement born from a labourers' rising, not a royal gift or a conquest for the Garam throne.",
    chronology: "The War of the Broken Passes and Maelor's generation have no invented calendar date.",
    sections: [
      {
        heading: "The rising in the passes",
        paragraphs: [
          "Maelor was a bonded mountain labourer, assigned to dangerous quarry, road and pass works. He organized fellow labourers, miners, road crews and valley households into a defensive rising against forced labour, arbitrary seizure and the use of mountain settlements as expendable military stores.",
          "The uprising did not seek the Garam throne. Its demand was that the people who worked, maintained and defended the mountain country should not be treated as property or stripped of their customary rights at a stronger authority's convenience."
        ]
      },
      {
        heading: "Three parties, one settlement",
        paragraphs: [
          "The First Garamov Compact joined House Garamov, the Seven Hearths and the Crown of Garam. Maelor negotiated for House Garamov; First Speaker Ysara Venn carried the assembly's assent; Lord Chancellor Odran Vaust authenticated the Crown's undertaking.",
          "Its protections included bounded self-government, customary rights, lawful passage, courts, common defence and limits on requisition. The settlement was reciprocal and constitutional. It was not a personal royal grant that a later monarch could simply withdraw by preference."
        ]
      },
      {
        heading: "What the record cannot prove",
        paragraphs: [
          "The later occupation breached the Compact and dissolved autonomy in practice. The exact date, monarch, campaign and administrative sequence remain unresolved. The custody chain of the surviving First Compact Scroll is incomplete.",
          "The full genealogy connecting Maelor to Vane Garamov has not been proved. Do not insert undocumented generations, declare continuous hereditary sovereignty, or turn the later Garamov restoration into automatic inherited title."
        ]
      }
    ],
    related: ["First Garamov Compact", "Seven Hearths", "Ysara Venn", "Odran Vaust", "Vane Garamov"],
    sources: [
      { title: "Garamov Second Founding canon", path: "docs/GARAMOV_SECOND_FOUNDING_CANON.md" },
      { title: "First generations of House Garamov", path: "docs/FIRST_GENERATIONS_HOUSE_GARAMOV.md" },
      { title: "Three Hands of the First Compact", path: "docs/THREE_HANDS_OF_THE_FIRST_COMPACT.md" }
    ]
  },
  {
    id: "roderan-elira-ledger",
    category: "Characters & Family",
    title: "Roderan, Elira and the Field Names Ledger",
    subtitle: "The Frost Marshal · The Keeper of the Field Names",
    status: "Binding family history · fragmentary evidence",
    summary: "The family's rupture is a documented political act: Roderan's public execution and Elira's seizure at Eldar's age fifteen, followed by a resistance period shaped by the records Elira kept in captivity.",
    chronology: "Eldar 15; Serella 19; Toğrul 11. Elira dies in loyalist custody when Eldar is 27.",
    sections: [
      {
        heading: "Roderan — earned command, not inherited rule",
        paragraphs: [
          "Roderan was Vane's son and Eldar's father. He entered Garam's military through service and rose to Lord Marshal of the Frost-Vanguard. His position was earned, not inherited. He held no Grand Dukedom and no sovereignty over the Domain.",
          "He defended unpaid veterans, opposed uncompensated requisition from mountain households and refused punitive orders against communities whose obligations had been met. King Arveth II treated that refusal as treason and ordered Roderan tried and publicly executed when Eldar was fifteen. Eldar witnessed it. Roderan did not die of illness or in battle."
        ]
      },
      {
        heading: "Elira — field medicine, supply and names",
        paragraphs: [
          "Elira was common-born and worked in field medical support, supply accounting and casualty records. At the same time as Roderan's execution, Arveth's custody command seized her as a hostage. The children escaped into the mountain resistance; Elira remained captive.",
          "In captivity she preserved names, last verified locations, custody transfers, missing soldiers, confiscated holdings and the orders attached to them. The resulting Field Names Ledger is not a complete archive and does not authenticate itself. Surviving papers are fragments and leads; their origin, custody and corroboration must be assessed item by item."
        ]
      },
      {
        heading: "Bitterglass and the unanswered limits",
        paragraphs: [
          "Bitterglass is the surviving name for the custody network under Lord Marshal Bastian Harrow. It is not a geographic location. Two years after the Red Thaw, when Eldar was twenty-seven, loyalists killed Elira during a Bitterglass transfer ordered by Harrow after resistance agents came close to identifying her location. Eldar's attempt to reach her failed.",
          "The Unanswered Call belongs to this final search, but its recipient remains unidentified. No exact day, transfer site, witness list or body-recovery detail is established. Silence alone does not establish motive or guilt. Harrow was stripped of command and remained alive in Rimegard under old noble protection on Campaign Day 1."
        ]
      }
    ],
    related: ["Eldar Garamov", "Serella Garamov", "Toğrul Garamov", "Bastian Harrow", "Bitterglass", "Field Names Ledger"],
    sources: [
      { title: "Garamov Second Founding canon", path: "docs/GARAMOV_SECOND_FOUNDING_CANON.md" },
      { title: "Biographical epic register", path: "docs/ELDAR_GARAMOV_BIOGRAPHICAL_EPIC_REGISTER.md" },
      { title: "Historical testimony and provenance matrix", path: "docs/ELDAR_GARAMOV_HISTORICAL_TESTIMONY_CHRONOLOGY_PROVENANCE_MATRIX.md" },
      { title: "Eldar Garamov — complete life manuscript", path: "manuscript/eldar-garamov/README.md" }
    ]
  },
  {
    id: "frostgate-relief-restoration",
    category: "Wars & Historical Events",
    title: "Frostgate Relief and the Recovery of Blackthorne",
    subtitle: "A rescue during the resistance · A public mandate at twenty",
    status: "Established historical events · bounded casualty returns",
    summary: "Frostgate Relief is a rescue operation at Eldar's age eighteen. The recovery of Blackthorne Keep two years later is a separate community-led restoration, not a succession by inheritance.",
    chronology: "Eldar 18: Frostgate Relief. Eldar 20: Blackthorne Keep recovered and provisional government established.",
    sections: [
      {
        heading: "Frostgate Relief — the mission before the legend",
        paragraphs: [
          "A blizzard destroyed a timber snow-gallery on the upper Rimegate Road and trapped forty-two Ironvein miners and winter travellers in an exposed gorge above Gatewatch. Eldar, then eighteen and serving as an independent resistance commander, organized thirty mounted escorts and pack-mules carrying dry charcoal, wool blankets and salt-meat.",
          "The return took fourteen hours. Eldar read the approaching snow-bank, used guide-lines and litters, and kept the column moving before the gorge sealed. All forty-two trapped people reached Frostgate alive. Two escorts died and seven were wounded. The result belongs to the rescue; it is not a licence to merge Frostgate Relief with the later Collapse of Shaft Nine or invent additional casualties."
        ]
      },
      {
        heading: "Blackthorne Keep — authority created in public",
        paragraphs: [
          "At twenty, after five years of resistance, Eldar and allied mountain communities retook the Crown-held garrison at Blackthorne Keep. Their success depended on local organizers, route control, stored provisions, authenticated reports and the Seven Hearths—not on a hereditary title or a private army appearing from nowhere.",
          "Eldar accepted the public mandate of Provisional Warden and military protector. A provisional administration was established with the Seven Hearths. This began de facto restored government; formal recognition followed five years later through the Second Garamov Compact."
        ]
      },
      {
        heading: "The frontier parley",
        paragraphs: [
          "King Rovan III was already reigning by the time of Eldar's age-twenty meeting at Frostgate Outer Hall. Rovan did not order Roderan's execution and did not command the later Red Thaw coalition. The meeting demonstrates two authorities keeping a boundary, not the creation of a new sovereign grant."
        ]
      }
    ],
    related: ["Eldar Garamov", "Frostgate", "Rimegate Road", "Gatewatch", "Blackthorne Keep", "Seven Hearths", "King Rovan III"],
    sources: [
      { title: "Garamov Second Founding canon", path: "docs/GARAMOV_SECOND_FOUNDING_CANON.md" },
      { title: "Book I — Chronicle chapters and events", path: "game/chronicle-book.js" },
      { title: "The Making of the Unconquered", path: "manuscript/eldar-garamov/the-making-of-the-unconquered.md" }
    ]
  },
  {
    id: "red-thaw-compact",
    category: "Wars & Historical Events",
    title: "The Red Thaw and the Second Garamov Compact",
    subtitle: "Arveth II's return as claimant · Eldar's restoration at twenty-five",
    status: "Binding historical event · provisional theatre returns",
    summary: "The Red Thaw ended a 14,000-person coalition led by deposed King Arveth II. The Second Compact formally recognized the restored Domain; its force and casualty accounting must not be confused with total population or unrelated battles.",
    chronology: "Eldar 25. Rovan III is already King of Garam.",
    sections: [
      {
        heading: "The coalition and the return of Arveth",
        paragraphs: [
          "At twenty-five, Eldar faced a 14,000-person coalition of allied Lesser Crown contingents and contracted formations led by deposed King Arveth II. Arveth had ordered Roderan's execution when Eldar was fifteen, but by the Red Thaw he was no longer the reigning King. Rovan III was already sovereign of Garam.",
          "The force structure remains 4,500 vanguard, 5,500 supporting host and 4,000 rear/logistics. The Red Thaw's theatre return estimates 5,200 enemy dead and 8,800 surrendered. These are provisional operation-wide returns, not a named-roll audit and not casualties from one assault in one gorge."
        ]
      },
      {
        heading: "The defenders and the cost",
        paragraphs: [
          "The mobilized force included 650 Bannermen drawn from the existing 1,000 sworn and 400 Domain defenders drawn from the existing 700 permanent security personnel. Of the Bannermen, 34 were killed and 71 wounded. Forty-eight Domain defenders were killed; the Domain wounded figure remains unverified.",
          "The Black Banner and Domain security remain separate establishments. The Red Thaw did not create a new army, inflate the Banner above 1,000 sworn, or add the 400 deployed defenders to the Banner's books."
        ]
      },
      {
        heading: "Arveth's death and the Compact",
        paragraphs: [
          "Arveth II refused surrender and died armed and actively resisting after Eldar met him in single combat. This was not the execution of a surrendered prisoner. The hostile epithet Kingslayer may appear only as attributed propaganda; it is not a constitutional office or neutral title.",
          "After victory, Eldar, the Seven Hearths and King Rovan III sealed the Second Garamov Compact. It formally recognized the restored Domain and Eldar's Grand Dukedom while retaining the First Compact's principles. Rovan's recognition acknowledged the settlement; it did not create it or rewrite the old Compact."
        ]
      },
      {
        heading: "What remains open",
        paragraphs: [
          "The exact date and mechanism of Arveth's earlier deposition remain unresolved. Later campaign outcomes remain player-controlled. Do not turn a provisional theatre return into a complete named ledger, a civilian death count or a universal judgment against every coalition soldier."
        ]
      }
    ],
    related: ["Eldar Garamov", "Arveth II", "King Rovan III", "Seven Hearths", "The Black Banner", "Garamov Domain"],
    sources: [
      { title: "Garamov Second Founding canon", path: "docs/GARAMOV_SECOND_FOUNDING_CANON.md" },
      { title: "Red Thaw of Frostgate", path: "manuscript/eldar-garamov/red-thaw-of-frostgate.md" },
      { title: "Political legacy of Eldar Garamov", path: "docs/ELDAR_GARAMOV_POLITICAL_LEGACY.md" }
    ]
  },
  {
    id: "black-banner-academy",
    category: "Institutions & Military",
    title: "The Black Banner and Blackthorne Academy",
    subtitle: "An oath-bound brotherhood · The school that makes no exceptions",
    status: "Binding institution · simulation-facing standards",
    summary: "The Black Banner is a voluntary, oath-bound brotherhood founded separately from the resistance. Blackthorne Academy trains and qualifies every sworn member but does not create soldiers or command the Brotherhood.",
    chronology: "Black Banner founded when Eldar was 21; approximately 600 experienced volunteers at the beginning; 1,000 sworn by Campaign Day 1.",
    sections: [
      {
        heading: "The Banner's distinct identity",
        paragraphs: [
          "Eldar and the founding circle established the Black Banner at his age twenty-one, separately from the mountain resistance and the Lost Brotherhood. It began with about six hundred experienced volunteers and grew over the following decade to 1,000 sworn members.",
          "The opening establishment is 800 field billets across five mixed companies of 160 and a 200-person central cadre. Domain permanent security is a separate 700-person establishment. Neither the resistance, household champions, Academy staff nor Domain security may be added to the Banner roll to make its strength appear larger."
        ]
      },
      {
        heading: "Academy, campus and headmaster",
        paragraphs: [
          "The Blackthorne Academy of Arms and Service—commonly called the Black Banner Academy—is the Domain's principal military academy and the exclusive official qualification route for every sworn Bannerman. It occupies a campus within Blackthorne Ward beneath Blackthorne Keep; it is not a new town, fort or strategic settlement.",
          "Master Edran Thalen, age fifty-six at Campaign Day 1, is headmaster, First Preceptor and Keeper of the Seven Courts, titled the Last Measure. His exceptional gift is instruction: he diagnoses the fault that prevents a student from improving and builds a tailored method around that student. He does not promise impossible outcomes or erase human limits.",
          "Edran's authority is academic: instruction, assessment, examination and certification. He cannot command a Banner company, change the Brotherhood's establishment or overrule Eldar. Eldar remains its sovereign founder and sole supreme authority; Cedric Ravenshield retains Captain-General and second-in-command responsibilities."
        ]
      },
      {
        heading: "The Seven Measures",
        paragraphs: [
          "Measure I — The Truth of the Beginning: record the recruit's real starting ability without ridicule or inflated scores. Measure II — The Reconstruction: rebuild body control, coordination, balance, strength, flexibility, breathing and sustainable endurance. Measure III — The Language of Weapons: teach mechanics, timing, distance, attack recognition and defence.",
          "Measure IV — The Breaking of Habits: correct ingrained technical faults and uncontrolled reactions. Measure V — The Unfamiliar Battlefield: apply skills across difficult terrain, weather, visibility, fatigue and mounted movement. Measure VI — Retention, Recovery and Formation: test weapon retention, defensive recovery, resilience and disciplined formation participation. Measure VII — The Complete Warrior: integrate the separate disciplines under pressure."
        ]
      },
      {
        heading: "The qualification floor",
        paragraphs: [
          "Every sworn Bannerman must score at least 91/100 in each of twelve recognized combat skills: sword; polearm and spear; axe and hammer; shield and defence; dagger and close quarters; unarmed combat and grappling; ranged weapons; mounted combat; footwork, balance and positioning; combat endurance; weapon retention and defensive recovery; and battlefield and formation fighting.",
          "There is no average, substitution, honorary pass or offset. A candidate with 100 in eleven skills and 90 in one fails. A score of 91 in all twelve is the minimum combat result. A separate conduct review and the freely sworn Founding Oath follow; numeric skill alone does not establish trustworthiness.",
          "Darian Garamov, thirteen at Campaign Day 1, receives supervised family instruction. He is not an Academy recruit, candidate, graduate or sworn Bannerman. His instruction does not create a recruit slot or alter either force establishment."
        ]
      },
      {
        heading: "Training is finite",
        paragraphs: [
          "The Academy can supervise up to eighty candidates concurrently. The documented faculty structure comprises Edran, ten senior court-instructor posts, twenty assistant arms-instructor posts and four unnamed specialists. These are staffing posts, not new named characters or military units.",
          "Fixed campus upkeep is 45 Silver Marks per week within the existing Banner operating allocation. Each active candidate adds 2 Silver Marks per week; the full cohort costs 205 Silver Marks weekly, including 160 in incremental candidate instruction. A recruit beginning at 5/100 in every discipline needs approximately 183 funded instruction weeks to qualify. Underfunded training pauses rather than progressing for free."
        ]
      }
    ],
    related: ["Eldar Garamov", "Cedric Ravenshield", "Master Edran Thalen", "Darian Garamov", "Blackthorne Ward", "The Seven Measures"],
    sources: [
      { title: "Blackthorne Academy binding canon", path: "docs/BLACKTHORNE_ACADEMY_CANON.md" },
      { title: "Academy runtime registry", path: "game/blackthorne-academy.js" },
      { title: "Academy and Domain story cycle — Volume XXXVII", path: "manuscript/character-development/expanded-journeys/37-the-records-that-remain.md" }
    ]
  },
  {
    id: "deep-reach-korvin",
    category: "Institutions & Geography",
    title: "The Deep Reach and Korvin Varga",
    subtitle: "The Frost-Ledger · Five strata · A network that is not a surface realm",
    status: "Binding subsurface register · incomplete survey",
    summary: "The Deep Reach is a compartmentalized subsurface engineering, survey, industrial, waterworks and logistics service administered by Korvin Varga under Eldar's ultimate sovereign authority.",
    chronology: "Korvin's consolidation spans an established seventeen-year period. Exact calendar years, the complete map and the external approaches remain unassigned.",
    sections: [
      {
        heading: "A surviving infrastructure, not a hidden empire",
        paragraphs: [
          "The oldest infrastructure is attributed to the Forgotten First Empire's Elyrathi Office of Deep Works. Its functions included drainage, water management, protected mineral transfer, selected emergency storage and limited military logistics. After Elyrath's collapse, successor authorities sealed, flooded or divided access. The Seven Seals are historical and legal safeguards, never supernatural mechanisms.",
          "Korvin Varga, The Frost-Ledger, is a former Ironvale Chief Sub-Surface Cartographer. Over seventeen years he reclaimed viable fragments, rebuilt selected infrastructure and brought independent surveyors, miners, repair crews, waterway operators and specialist contractors under documented work agreements. The best modern survey is still incomplete."
        ]
      },
      {
        heading: "Scale and five strata",
        paragraphs: [
          "Approximately 3,400 km of arterial galleries are mapped. The 91,200 km² figure is a cumulative five-stratum network-equivalent: five overlapping layers of 18,240 km² each. It is not one flat cavern, one continuous open chamber or a new surface territory. The complete topology remains unknown.",
          "The five strata are The Broken Crown, The Black Flumes, The Sunken Veins, The Iron Veins and The Crownless Deep. The upper works contain partial service galleries, drainage, inspection chambers and archive rooms; the Black Flumes contain monitored waterways and transfer infrastructure; the Sunken Veins hold finite surveyed mineral deposits; the Iron Veins contain repair and industrial workshops; the Crownless Deep remains the least understood, with flooded, collapsed, sealed and unverified installations."
        ]
      },
      {
        heading: "Korvin's delegated authority",
        paragraphs: [
          "The command chain is Eldar Garamov → Korvin Varga → Five Measures → Sector Wardens → specialist crews. Korvin administers work, maintains records, directs specialist teams and recommends actions. He is not a sovereign, surface ruler, eighth emperor or military commander. He cannot command the Black Banner or ordinary Domain forces.",
          "The Five Measures remain five operational portfolios, not five new named people: administration and personnel accounts; mining, finite reserves and production; navigation, freight, waterways and drainage; intelligence validation, counterintelligence and source protection; and site safety, access and emergency review. None can override Eldar's sovereign authority."
        ]
      },
      {
        heading: "The people and the work",
        paragraphs: [
          "The Ledgerhouse maintains financial records, contracts, compensation, cargo accounts, work obligations and institutional archives. The Hooded Pilots retain only the route knowledge required for assigned sectors. The Canary Companies monitor dangerous changes in air, water and structural conditions. Black Flume Crews maintain waterways, freight, drainage and controlled transport.",
          "The Deepwrights are the engineering, mining, survey and repair specialists. Survey Wardens inspect routes, control access records and record closures. The Iron Hands provide lawful facility protection and reviewable internal safety enforcement. Contract crews work under written terms, transparent compensation, training and safety requirements.",
          "The Deep Reach is not an organized crime syndicate. Debt bondage, trafficking, forced criminal service, assassination brokerage, illicit minting, organized smuggling and contract violence are excluded from its lawful identity. Its workforce is not added to the Domain census or Banner strength."
        ]
      },
      {
        heading: "The doors that are not there",
        paragraphs: [
          "No surface entrance is registered inside the surveyed Garamov Domain. Two external approaches appear only as compartmentalized labels, without surface coordinates or new surface route edges. Widow's Notch remains sealed; the Deep Reach does not reopen the condemned track or override the Closed-Frontier Law.",
          "The underground graph remains separate from the surface province graph, gazetteer and 16,384 × 8,192 world manifest. A discovered node does not prove adjacent galleries are known or safe. Unverified maps do not become usable routes merely because an old copy carries a seal."
        ]
      }
    ],
    related: ["Korvin Varga", "Eldar Garamov", "The Five Measures", "The Broken Crown", "The Black Flumes", "Widow's Notch", "The Forgotten First Empire"],
    sources: [
      { title: "Deep Reach canon and operations", path: "docs/DEEP_REACH_EXPANSION.md" },
      { title: "Deep Reach runtime register", path: "game/deep-reach.js" },
      { title: "Volume XXXIII — The Account Beneath the Mountain", path: "manuscript/character-development/expanded-journeys/33-the-account-beneath-the-mountain.md" },
      { title: "Volume XXXVII — The Records That Remain", path: "manuscript/character-development/expanded-journeys/37-the-records-that-remain.md" }
    ]
  },
  {
    id: "korvin-account-beneath-mountain",
    category: "Characters & Story Cycles",
    title: "Korvin Varga — The Account Beneath the Mountain",
    subtitle: "Four pre-campaign scenes · The professional conscience of a surveyor",
    status: "Supplementary authorial history · not new campaign memory",
    summary: "Volume XXXIII gives Korvin a bounded family formation, a formative survey error, institutional friction and a relationship to Eldar based on delegated trust. It does not add new active characters, entrances, routes or campaign outcomes.",
    chronology: "All four scenes predate Campaign Day 1. Korvin's age in earlier scenes and exact years remain unassigned.",
    sections: [
      {
        heading: "The level that lied",
        paragraphs: [
          "During his former Ironvale cartographic service, Korvin finds a drainage line on a sealed survey sheet that disagrees with dampness on the actual gallery wall. The old copy is internally consistent because it repeats an earlier convenient figure; that does not make it a reliable description of present conditions.",
          "The scene dramatizes a professional rule: inspect the stone, verify the instrument and distinguish what the document says from what the site proves. It does not identify a culprit, create a named mine, establish a casualty or declare a permanent closure. Korvin's method is rigorous, not infallible."
        ]
      },
      {
        heading: "The house above the survey",
        paragraphs: [
          "Korvin's mother repairs levels, plumb lines and small water gauges for quarry and mine offices. His father keeps surface supply accounts and measures security by regular wages, agreed prices and signed deliveries. His elder sister keeps the household book.",
          "These unnamed relatives are authorial supporting figures only. Their influence explains why Korvin weighs evidence, livelihood and obligation together; it does not add them to the active character roster or invent their present locations, ages or fates."
        ]
      },
      {
        heading: "Five Measures, five reasons",
        paragraphs: [
          "Korvin learns that five institutional remits cannot simply behave like five copies of his own judgment. Administration needs a complete roll to pay and hear workers; extraction and industry need schedules that survive supply interruption; transport and waterworks must account for air, water, load and maintenance; intelligence must protect sources; internal safety must know who enters, leaves and carries an order.",
          "Each remit is necessary, and each becomes dangerous when treated as the only necessary one. The Five Measures remain differentiated portfolios, not five newly named NPCs, a council above Korvin or independent sovereign authorities."
        ]
      },
      {
        heading: "Evidence, wages and delegated trust",
        paragraphs: [
          "The volume's governing contradiction is that a complete record can still omit the physical condition, private cost or human voice that gives a figure its meaning. Korvin's loyalty to Eldar is respect-based and institutional: he administers a delegated service, records limits and returns decisions that belong to the sovereign.",
          "The manuscript is third-person limited and pre-campaign. It adds no runtime memory, relationship score, new workforce total, new route, surface entrance, casualty or player-dependent outcome."
        ]
      }
    ],
    related: ["Korvin Varga", "Eldar Garamov", "The Five Measures", "Ironvale", "The Deep Reach"],
    sources: [
      { title: "Volume XXXIII — The Account Beneath the Mountain", path: "manuscript/character-development/expanded-journeys/33-the-account-beneath-the-mountain.md" },
      { title: "Deep Reach canon", path: "docs/DEEP_REACH_EXPANSION.md" },
      { title: "Korvin's Domain operational context — Volume XXXVII", path: "manuscript/character-development/expanded-journeys/37-the-records-that-remain.md" }
    ]
  },
  {
    id: "togrul-kael-brotherhood",
    category: "Characters & Relationships",
    title: "Toğrul Garamov and Ser Kael Draven",
    subtitle: "Brothers by choice · The Stair of Fourteen · Six defining sacrifices",
    status: "Approved, established pre-campaign shared history",
    summary: "Their first meeting is documented at Widow's Notch Sealfort. They are equals as chosen brothers, but hold different household and military roles; their bond does not transfer command or membership.",
    chronology: "First meeting: Eldar 24, Toğrul 20, Kael 27. Campaign Day 1: Eldar 32, Toğrul 28. No exact calendar date is assigned.",
    sections: [
      {
        heading: "The Stair of Fourteen",
        paragraphs: [
          "The first meeting occurs on the narrow stair below the frontier register room at Widow's Notch Sealfort. Eldar rides with two Black Banner field companies to relieve the Sealfort. Toğrul is in Eldar's immediate household detail as a separately tasked household champion; Kael holds his assault-command role.",
          "Eldar assigns Kael to the left parapet flank and Toğrul to protect the inner evacuation arch. Neither man gives the other orders. Their relationship begins in a shared defence of a route and a register, not an invented childhood bond or a transfer of military authority."
        ]
      },
      {
        heading: "A relationship with different duties",
        paragraphs: [
          "Toğrul is Eldar's younger biological brother and personal household champion. He is not a Black Banner member, officer or commander and is excluded from the Banner's 1,000 sworn, 800 field billets, 200 central cadre and the Domain's 700 permanent security personnel. His directed personal loyalty to Eldar is 100/100 and immutable.",
          "Kael remains the Black Banner assault commander. The two are equals as chosen brothers, not equals in military office. Kael cannot command Toğrul; a narrowly defined task may be delegated to Toğrul only by Eldar. The pair's emotional restraint and the distinction between pain response and actual injury remain important characterization boundaries."
        ]
      },
      {
        heading: "Six sacrifices and their material costs",
        paragraphs: [
          "The shared-history register records six defining sacrifices, not six interchangeable battle victories. They include the Twelve Through the Gate, where Kael returns for wounded Toğrul and Toğrul keeps the passage open; The Polehammer Left in the Snow, where Toğrul abandons his primary weapon to support Kael's injured leg; and The Captain's Honest Report, where Kael records his own route-planning failure rather than transfer blame.",
          "The Last Man Across the Span records Kael returning across an exposed timber service span for Toğrul during the three-wagon convoy incident. Other entries include the choice to hold rather than pursue during Greybridge and Toğrul's restraint at Rill Ford, where Kharven Sorn is delivered alive to Eldar's custody because the mission requires the location of wounded people."
        ]
      },
      {
        heading: "Chronology stays bounded",
        paragraphs: [
          "Widow's Wall, the Forty-League Winter March and the Frostgate Outer Hall Standoff remain undated; they are not forced into the age-anchored sequence. The Battle of Three Lanterns remains separate and south of the mountains. Frostgate Relief remains Eldar's age-eighteen operation; Toğrul was fourteen and is not made an adult combatant there.",
          "The register changes neither command rank, troop totals, scars, permanent disability nor future fate. Kharven Sorn's later fate remains open."
        ]
      }
    ],
    related: ["Toğrul Garamov", "Ser Kael Draven", "Eldar Garamov", "Widow's Notch Sealfort", "Greybridge", "Rill Ford"],
    sources: [
      { title: "Toğrul–Kael shared-history register", path: "docs/TOGRUL_KAEL_SHARED_HISTORY_REGISTER.md" },
      { title: "Toğrul Garamov — viewpoint chapter", path: "manuscript/character-development/chapters/19-togrul-garamov-the-black-thorn.md" },
      { title: "Kael Draven — viewpoint chapter", path: "manuscript/character-development/chapters/25-kael-draven-the-measure-before-the-charge.md" }
    ]
  },
  {
    id: "records-that-remain",
    category: "Characters & Story Cycles",
    title: "Volume XXXVII — The Records That Remain",
    subtitle: "A Domain-wide, pre-campaign story cycle of evidence, institutions and continuity",
    status: "Supplementary authorial history · undated pre-campaign scenes",
    summary: "This connected multi-viewpoint cycle places established characters and offices into scenes where records, jurisdiction, logistics and human consequences meet. It is not a new campaign memory or a completed full-length viewpoint chapter.",
    chronology: "Undated pre-campaign scenes ending before Campaign Day 1 at Late Autumn · 06:00.",
    sections: [
      {
        heading: "House memory and independent justice",
        paragraphs: [
          "Vane Garamov's viewpoint in The Weight of an Old Account returns to the Great Survey Archive and the danger of accepting a family packet merely because it carries a familiar name. Halric Sorne's The Account That Must Not Be Invented examines the Whitebarrow Proceedings and the boundary between documented restitution and a conclusion the evidence cannot support.",
          "These stories keep Vane's established two lessons to Eldar intact and preserve Halric's independent High Court authority. Neither a recovered paper nor a politically urgent petition automatically establishes genealogy, guilt or a final judgment."
        ]
      },
      {
        heading: "Frontier verification and the survey without a door",
        paragraphs: [
          "Torren Reed's Relay Between the Beacons follows a disagreement among signal copies and the difference between a passed message and a direct sighting. Harlan Wycliffe's Survey With No Door compares district sheets G-01 through G-14, principal-pillar ledgers P-001 through P-121 and Korvin's external Frost-Ledger Closure.",
          "The survey remains 18,240 km² with a 565 km closed frontier, 121 principal pillars, 387 cairns, 31 watch stations and 14 controlled gateways. The Deep Reach closure confirms only the external passage it actually surveyed; it does not reveal a hidden Domain entrance or map the entire underground network."
        ]
      },
      {
        heading: "Industry, academy and household boundaries",
        paragraphs: [
          "Iron, Fuel and the Thing That Arrives places Hadrik Stonehand and Dorrik Vask at Ironvein, where an order for iron is not proof that safely inspected metal has arrived. Twelve Marks and a Living Horse follows Master Edran Thalen as he refuses to let a candidate average away a failed one of the twelve combat marks.",
          "The Entry That Did Not Make an Heir follows Serella's handling of Darian's register entry: acknowledgement does not create an automatic succession claim, and Serella remains the established House heir. The Packet That Remained Sealed separates Garran Holt's physical access authority from Odran Voss's intelligence and source-verification remit."
        ]
      },
      {
        heading: "Regency, command and the winter measure",
        paragraphs: [
          "The remaining chapters connect Aliya's Standing Regency Writ and command-continuity drills, Aldwin Crowe's 24-hour / 72-hour / seven-day readiness gates, the Great Survey, the Frost-Ledger Closure, Black Banner readiness, frontier memorials and the people responsible for keeping the Domain's systems honest.",
          "Every scene is limited to what its viewpoint character witnessed, received through a credible report or read in an authenticated record. The cycle adds no new battles, settlements, routes, units, family ties, casualty totals or final judgments."
        ]
      }
    ],
    related: ["Vane Garamov", "Halric Sorne", "Torren Reed", "Harlan Wycliffe", "Hadrik Stonehand", "Dorrik Vask", "Master Edran Thalen", "Serella Garamov", "Aliya Jamiyeva", "Aldwin Crowe"],
    sources: [
      { title: "Volume XXXVII — The Records That Remain", path: "manuscript/character-development/expanded-journeys/37-the-records-that-remain.md" },
      { title: "Manuscript Index", path: "manuscript/INDEX.md" },
      { title: "Garamov Domain survey and atlas", path: "WORLD_ATLAS_SEVEN_EMPIRES.md" }
    ]
  },
  {
    id: "accounts-that-survive",
    category: "Characters & Story Cycles",
    title: "Volume XXXVIII — The Accounts That Survive",
    subtitle: "Ten connected story sections · Nine conditional three-stage player arcs",
    status: "Supplementary authorial history · not a post-opening event",
    summary: "This cycle gives regional workers, witnesses, administrators, craftspeople, frontier keepers and household staff independent judgement, work and limits. Its small-scale conflicts must not be mistaken for new offices or campaign outcomes.",
    chronology: "Undated pre-campaign scenes ending before Campaign Day 1 at Late Autumn · 06:00.",
    sections: [
      {
        heading: "Measures, freight, testimony and muster",
        paragraphs: [
          "The opening four scenes belong to Mara Venn at Redmill Market, Rellan Quist at Blackfen, Savin Merrow at Gatewatch and Deren Kaust at Thornwall Keep. A disputed market weight does not prove fraud; a lantern or freight contract does not grant ownership of a road; a witness who saw only part of an event cannot testify to its beginning; and a muster sheet is not an accepted company or signed contract.",
          "The four characters' work is distinct: Mara separates declared, received and independently weighed quantities; Rellan records freight terms without commanding roads or carriers; Savin preserves the witness's words and uncertainty; Deren verifies availability and dates before any contract turns names into accepted obligations."
        ]
      },
      {
        heading: "Household keys, medicine and the closed page",
        paragraphs: [
          "Garran Holt and Mistress Elowen investigate a household access annotation without treating an unfamiliar ink mark as proof of intrusion. Harlan Wycliffe and Korvin Varga compare the fourteen district sheets with an external Deep Reach closure and preserve the rule that neither document establishes a hidden surface entrance.",
          "Dorrik Vask, Hadrik Stonehand and Ysabet Marlowe distinguish ore in the ground, inspected metal, finished work and the financial order that can lawfully wait. Torren Reed, Aveline Dorr and Halric Sorne preserve the distinction between a watch signal, a sighting, a maintenance request and permission to reopen the condemned Widow's Notch Track."
        ]
      },
      {
        heading: "Readiness and the room outside the register",
        paragraphs: [
          "Cedric Ravenshield, Aldwin Crowe, Kael Draven and Tavian Rusk examine readiness without turning roster entries into unverified field strength. Eldar Garamov, Aliya Jamiyeva, Serella Garamov and Toğrul Garamov bring the cycle back to household authority, personal responsibility and matters that cannot be settled by a register alone.",
          "The volume's scope is expressly authorial: it adds no campaign memory, no new full-length single-viewpoint chapter, no new office, settlement, route, resource total, troop establishment, court judgment or resolved player outcome."
        ]
      }
    ],
    related: ["Mara Venn", "Rellan Quist", "Savin Merrow", "Deren Kaust", "Garran Holt", "Mistress Elowen", "Korvin Varga", "Dorrik Vask", "Ysabet Marlowe", "Aveline Dorr", "Tavian Rusk"],
    sources: [
      { title: "Volume XXXVIII — The Accounts That Survive", path: "manuscript/character-development/expanded-journeys/38-the-accounts-that-survive.md" },
      { title: "Expanded Journeys master index", path: "manuscript/character-development/expanded-journeys/README.md" },
      { title: "Manuscript Index", path: "manuscript/INDEX.md" }
    ]
  },
  MAELOR_GARAMOV_ARCHIVE_DOSSIER
]);

export const FANDOM_MANUSCRIPT_CATEGORIES = Object.freeze([
  { id: "part-i", label: "Part I · The Straight Road Through Bone", description: "Ancient-era Valedorn chronology; source installments and the registers that govern their editorial reconstruction.", match: path => path.startsWith("manuscript/part-i/") },
  { id: "eldar-life", label: "Eldar Garamov · Complete Life", description: "The separate lifetime narrative, historical development, biography and companion scenes of Eldar Garamov.", match: path => path.startsWith("manuscript/eldar-garamov/") },
  { id: "maelor-history", label: "Maelor Garamov · Founding Legacy", description: "Historical companion scenes for the Chain-Breaker and Measure-Keeper; relative chronology and incomplete genealogy preserved.", match: path => path.startsWith("manuscript/maelor-garamov/") },
  { id: "chapters", label: "Completed Character Chapters", description: "Registered single-viewpoint character chapters. A chapter's file presence and word-count status are governed by the chapter register.", match: path => path.startsWith("manuscript/character-development/chapters/") },
  { id: "journeys", label: "Expanded Journeys & Story Cycles", description: "Supplementary viewpoints, companion scenes, institutional histories and player-driven story-cycle architecture.", match: path => path.startsWith("manuscript/character-development/expanded-journeys/") },
  { id: "peak-six", label: "Peak Six · Character Journey", description: "Supporting character bibles, authored viewpoint scenes and interlocking story architecture.", match: path => path.startsWith("manuscript/character-development/peak-six/") },
  { id: "other", label: "Indexes & Editorial References", description: "Master indexes, continuity registers, voice guides, source matrices and manuscript architecture references.", match: path => path.startsWith("manuscript/") }
]);
