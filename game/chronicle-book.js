/**
 * Canonical Book I Repository (game/chronicle-book.js)
 * THE VALEDORN CHRONICLE · BOOK I: THE BLACK WARRANT — THE WAR OF THE CROWNS
 * Complete Pre-Game Historical Epic Novel, Appendices I & II, Historical Milestones & Landmarks.
 * Strictly zero external dependencies — pure ES6 module for browser & Node.
 */

export const CHRONICLE_BOOK_META = Object.freeze({
  seriesTitle: 'THE VALEDORN CHRONICLE · BOOK I',
  title: 'THE BLACK WARRANT: THE WAR OF THE CROWNS',
  subtitle: 'Blackthorne Keep beneath Night’s Crown — Recovered Seat of the Garamov Domain',
  classification: 'A Complete Pre-Game Historical Epic Novel',
  arcSpan: 'From the Fall of Elyrath and the Seven Seals to Dawn Watch on the Morning of King Aldric III’s Death',
  motto: 'Honour without vanity. Strength without arrogance. Loyalty without blindness. Victory without forgetting its cost.',
  closingAnchor: 'Campaign Day 1 · Late Autumn · 06:00 (Dawn Watch)',
  editionNote: 'This historical epic novel is grounded strictly in the canonical Story Cards, World Atlas, Great Garamov Survey, and character dossiers of The Black Warrant: The War of the Crowns. In fidelity to the chronicle’s chronological canon, no artificial calendar year is invented; historical epochs and Eldar Garamov’s recorded ages anchor the sequence of events. The narrative closes at the exact instant of King Aldric III’s death on Late Autumn Dawn Watch (Campaign Day 1 · 06:00), while Eldar Garamov remains at Blackthorne Keep before Valedorn’s courier arrives—preserving the open-ended succession, unresolved mysteries of the Seven Seals, and complete player agency at the beginning of the campaign.'
});

export const CHRONICLE_BOOK_PARTS = Object.freeze([
  {
    id: 'part_1',
    numeral: 'PART I',
    title: 'ANCIENT HISTORY',
    subtitle: 'The Ash of Elyrath and the Seven Seals',
    epigraph: '“Do not ask whether the First Empire built straight roads. Ask whose bones were paved beneath the flagstones to keep them level.” — Marginal note in a Lumenhold chronicle, unsigned'
  },
  {
    id: 'part_2',
    numeral: 'PART II',
    title: 'AGE OF KINGDOMS',
    subtitle: 'The Seven Crowns and the Weight of Borders',
    epigraph: '“Every empire boasts of its finest weapon. A wise envoy looks instead at what starves it in February.” — From the private notebooks of Marshal Severan Korr'
  },
  {
    id: 'part_3',
    numeral: 'PART III',
    title: 'THE RISE OF THE CROWNS',
    subtitle: 'The Iron Education of Blackthorne',
    epigraph: '“Do not look at a man’s height or the weight of his sword until you have seen how he buries his own dead.” — Ser Aldwin Crowe, Field Marshal of the Black Banner'
  },
  {
    id: 'part_4',
    numeral: 'PART IV',
    title: 'THE ROAD TO WAR',
    subtitle: 'Fever, Flood, and the Rose of Blackthorne',
    epigraph: '“He chose the bridge over the glory. Watch him carefully—men like that do not lose wars by vanity.” — Margin note in Marshal Severan Korr’s northern assessment'
  },
  {
    id: 'part_5',
    numeral: 'PART V',
    title: 'THE FINAL REIGN',
    subtitle: 'The Lion in Autumn',
    epigraph: '“A king who lives long enough to see his own succession argued in his own hallways dies twice—once in ink, and once in flesh.” — High Justiciar Edwyn Marr'
  },
  {
    id: 'part_6',
    numeral: 'PART VI',
    title: 'THE BEGINNING',
    subtitle: 'Dawn Watch',
    epigraph: '“Every war begins in a quiet room, hours before the first horn sounds.”'
  }
]);

export const CHRONICLE_BOOK_CHAPTERS = Object.freeze([
  {
    id: 'ch_01',
    number: 1,
    numeral: 'CHAPTER I',
    partId: 'part_1',
    title: 'The Straight Road Through Bone',
    epigraph: 'What iron unifies without consent, iron must guard forever.',
    entities: ['Vhalzareth', 'Elyrath', 'Severed Legions', 'Hollow Crown Citadel', 'Orren of the Low Fords', 'Aurevannis', 'Lumenhold', 'Valedorn', 'House Garamov', 'Night’s Crown', 'Church of the First Light'],
    locations: ['Elyrath', 'Hollow Crown Citadel', 'Aurevannis', 'Lumenhold', 'Valedorn', 'Night’s Crown'],
    storyCards: [1, 8, 9, 10],
    paragraphs: [
      'What iron unifies without consent, iron must guard forever.',
      'Long before the crowned golden Lion was hammered onto the crimson banners of Valedorn, and generations before the stonecutters of House Garamov chiselled the first boundary numbers into the frost-black granite beneath Night’s Crown, there was a road that did not bend.',
      'Shepherds who drove lean flocks across the northern scree ages later could still trace its sunken kerb-stones wherever the autumn melt stripped the peat away. Ordinary roads obeyed the earth. They curved around stubborn ridges, skirted marsh-ground, and bowed toward the nearest ford or market town. The road of the Forgotten First Empire obeyed nothing except a surveyor’s brass sightline. Where a limestone ridge stood in its path, gang-labour cut straight through the throat of the hill. Where a timber village clung to a river-bend, the village was measured, assessed, and either absorbed into an imperial depot or burned down to flat ash so the baggage carts might roll four abreast without slowing.',
      'In the vaulted scriptoria of Aurevannis—built centuries later by men who shared the word Ashen only by historical accident, never by blood or oath—careful jurists still argued over what that vanished dominion had truly been. One school pointed to surviving stone culverts, uniform bronze weights dredged from dry riverbeds, and fragments of census tablets that proved local border wars had ceased for three generations beneath its rule. Another school, loudest in the cathedral archives of Lumenhold, laid beside those clean bronze weights the blackened muster rolls of razed cities and the chains recovered from collapsed grain-vaults. Both shelves of parchment spoke the truth. The First Empire had ended chaos the way winter ends a harvest: by freezing everything beneath one unyielding sky.',
      'Its capital had been Elyrath, a terraced citadel-city set in the shattered basin beyond the modern caravan routes, and the name scraped half-clean from half its surviving lintels was Vhalzareth.',
      'No living chronicle agreed whether Vhalzareth had been the First Empire’s sole architect, the last ruthless commander of a rotting bureaucracy, or a warlord who seized an already-finished engine of conquest and stripped away its last restraints. Even his enemies wrote of him with a cold, reluctant precision. He did not ride out in gilded plumed helmets like the princelings of later courts. Surviving dispatches from the final coalition described blackened, unadorned plate, an austere command table stocked with road-surveys rather than wine-flagons, and an army—the Severed Legions—that marched in dead silence through sleet and night-fog, never stopping to loot a town when cutting a supply bridge two leagues further on would starve an entire province instead.',
      '“He thinks in granaries and axles,” a rebel river-captain named Orren of the Low Fords had written in charcoal on a scrap of calfskin during the seventh year of the coalition war. “Do not meet his spears on the flat stones he paved for them. Burn his ferries. Choke his cisterns. Break the wheels behind his vanguard, and watch how quickly an empire learns the weight of its own iron.”',
      'It took eleven winters of bitter attrition for seven disparate peoples to learn that lesson together.',
      'They were not noble allies drawn by high philosophy. They were survivors pushed to the last ledge. Highland clan-chiefs from the sheer passes that would one day anchor the Avarran High Empire dropped boulders down narrow defiles to bury Vhalzareth’s siege-trains. Flat-bottomed skiff-captains from the broad floodplains sank timber barges across the river channels until the Host’s winter grain rotted in wet hulls. Forest fighters smeared mud over their mail and dug ditch-traps beneath oak roots where heavy formations could not wheel. Clerics of the young Church of the First Light smuggled ciphered troop-tallies inside hollow wax candles from town to town. Most fatally of all, disillusioned officers from inside Vhalzareth’s own garrisons—men sick of executing village elders for half a sack of missing barley—slipped brass keys and buried road-charts across midnight pickets to the rebels waiting in the birch-woods.',
      'By the autumn that Elyrath finally broke, the coalition had lost half its original captains and three-quarters of its horses. Rain fell for nineteen days without stopping, turning the grand terraced avenues of the First Capital into grey sluices choked with mud, broken shield-rims, and soaked banners bearing the Hollow Crown.',
      'The final assault on the inner citadel lasted from dusk until the bells of the outer watchtowers fell silent one by one. There were no songs made of it that anyone who had fought there cared to hear. Men slipped on wet marble stairs, hacked at shadows in torchlit vaults, and dragged wounded comrades out of burning record-rooms while roof-beams cracked overhead like winter ice. When the soot finally thinned over Elyrath’s fractured colonnades at dawn, the inner command chamber stood empty. The war-chests were open. Half the western road-ledgers were gone. And three days later, a mud-splattered scout rode down from the northern crags with a shivering horse and news that drained the colour from every commander’s face.',
      '“They did not break into the hills to die,” the scout rasped, coughing rain-water from his lungs as he knelt beside the charcoal brazier. “Two columns—maybe more—pulled back in order through a paved gorge none of our maps show. They carried grain-sacks, oil-casks, and iron chests on pack-mules. And their rear-guard left no stragglers behind.”',
      'Far beyond the charted passes, where the northern scree rose like broken teeth beneath a pewter sky, a remote fortress built into the black rock closed its iron gates behind the retreating remnants of the Host. Men would later call it Vhalzareth’s Keep—the Hollow Crown Citadel. The coalition armies, bleeding, starving, and already eyeing one another’s baggage wagons with sharp suspicion, had neither the grain nor the unity to march another hundred leagues into stone snowfields to dig him out.',
      'So they turned back to the smoking shell of Elyrath—and discovered that winning a war was far simpler than deciding who could be trusted with its wreckage.'
    ]
  },
  {
    id: 'ch_02',
    number: 2,
    numeral: 'CHAPTER II',
    partId: 'part_1',
    title: 'Seven Shards in Tallow Light',
    epigraph: 'A secret held by one king becomes a weapon; a secret divided among seven rivals becomes a lock.',
    entities: ['Seven Seals', 'Elyrath', 'Vhalzareth', 'Hollow Crown Citadel', 'First Light'],
    locations: ['Elyrath', 'Hollow Crown Citadel'],
    storyCards: [9, 10],
    paragraphs: [
      'A secret held by one king becomes a weapon; a secret divided among seven rivals becomes a lock.',
      'Three nights after Elyrath fell, the wind still carried the sour stench of wet charred cedar through the half-collapsed vaulted hall where the coalition’s surviving leaders met. Rain dripped steadily from a crack in the stone dome into a copper basin set beside the hearth. Seven figures sat around an unplaned oak plank laid across salt-barrels—no velvet canopy, no heralds, only tired men and women whose boots were still caked with the mud of the siege.',
      'Between them rested four iron-bound chests hauled out of Elyrath’s lower scriptorium before the fire took the eastern wing. Inside lay rolled vellum charts of hidden mountain bypasses, salt-cisterns dug beneath barren ridges, census tallies, cipher-keys, fortress plans, and the names of provincial magistrates who had quietly fed the Severed Legions while swearing loyalty to the rebellion.',
      'The forest chieftain—a broad-shouldered man whose oak-dyed cloak still bore dry crusts of mud and blood—slammed his scarred knuckles onto the plank. “Throw the lot into the furnace,” he growled. “Burn the road-charts, smash the iron seals, pull down every watchtower from here to the northern scree. If our grandsons never know how Vhalzareth moved forty thousand men in winter without starving, no grandson of ours will ever be tempted to try it.”',
      'Across from him sat a lean, grey-templed magistrate from the river leagues, his fingers stained blue-black from decades of toll-ink. He did not raise his voice. He simply slid one soot-smudged map across the boards until it rested beneath the dripping tallow lantern.',
      '“Look closely, chieftain,” the magistrate said. “This is not a poem. This is a subterranean water-gallery running twelve miles beneath the dry ridge east of the river-bend, and beside it is a ledger of sealed grain-vaults positioned along three passes your scouts swore were impassable in snow. Burn this map tonight, and you do not destroy the roads. You only guarantee that whoever still holds the Hollow Crown Citadel knows them—while our children walk blind.”',
      '“He speaks sense,” said a highland knight in dented steel, her left arm bound in dirty linen against her ribs. “Yet the forest lord is not wrong either. Look around this table. Two months ago my cousins were fighting your river-barges over bridge tolls, and the prelate’s clerics were condemning our pass-oaths from the pulpit. Put all four chests in one vault beneath one king, and within twenty years that king will call himself the Second Emperor and explain to us why our local laws are an inconvenience.”',
      'Silence fell over the damp hall, broken only by the steady plink of rain into the copper basin.',
      'At the far end of the plank sat an old prelate of the First Light, his ash-grey robe singed along the hem. Beside him sat a northern mountain warden whose iron breastplate bore no gilding at all—only the scratched outline of a raven hammered cold into dark metal—a lean steppe rider smelling of wet leather and woodsmoke, and a salt-bearded sea-captain from the western rocks.',
      '“Then no single crown shall hold the whole,” the prelate said softly. “Neither the whole record, nor the whole key, nor the whole road.”',
      'He reached into the nearest chest and lifted out a bundle of copper-sealed charters, dividing them cleanly into uneven stacks. “We choke the hidden passes with masonry and post sworn wardens who answer to different realms. We split the archives so that one custody holds the route-marks, another holds the cistern ledgers, a third holds the treaty rolls of the defectors who opened Elyrath’s gates. Every custodian keeps one shard—enough to warn his neighbours if the ancient machinery stirs, never enough to wake it for himself.”',
      'The sea-captain gave a short, humourless bark of laughter. “And what happens when our great-grandsons grow lazy, alter the parchment to hide which grandfather took Vhalzareth’s silver, and forget why the stone gates were locked in the first place?”',
      '“Then they will pay for their vanity with their own blood,” the northern warden answered flatly, his pale eyes catching the tallow flame. “Law does not make men wise, captain. It only leaves a trail for the next honest man to follow when the roof starts leaking.”',
      'Before sunrise, they hammered seven iron stamps into melted pitch and bound themselves to a covenant that none of them dared write down in full on any single sheet. Some of those restraints were physical—fortified choke-points, sealed galleries, watched frontier notches. Some were legal compacts forbidding rival realms from opening certain dead tracks or consolidating custody of the captured rosters. Others were divided records locked behind separate vaults whose halves made little sense until laid side by side.',
      'Within three generations, tavern singers and fireside grandmothers had braided those cold, pragmatic safeguards into a single eerie fable: the Seven Seals of Vhalzareth. They sang of enchanted locks and cursed vaults, because curses were easier to remember than supply depots and far more flattering to noble houses whose ancestors had quietly scraped their own embarrassing names out of the coalition ledgers.',
      'There had never been sorcery in that wet vaulted room. Only wax, granite, divided ink, and seven exhausted victors who feared one another almost as much as they feared the empty chair of Elyrath.'
    ]
  },
  {
    id: 'ch_03',
    number: 3,
    numeral: 'CHAPTER III',
    partId: 'part_1',
    title: 'The Lion and the Mountain Lock',
    epigraph: 'Seven empires learned the shape of their own strength only when they struck the walls of their neighbours.',
    entities: ['Continental Compact', 'Law of the Seven Electors', 'Garamov Compact', 'Great Garamov Survey', 'Garam Empire', 'Ashen Empire', 'Eastern Steppe Empire', 'Avarran High Empire', 'Ordel River Empire', 'Skeld Maritime Empire', 'Thornwald Empire', 'Valedorn', 'Veyrmark', 'Lumenhold', 'House Garamov'],
    locations: ['Rimegard', 'Aurevannis', 'Ordu-Tengir', 'Falcrest', 'Tiravel', 'Kraken’s Reach', 'Thornhall', 'Valedorn', 'Silvercross', 'Lumenhold', 'Blackthorne Keep', 'Blackthorne Ward', 'Frostgate Outer Hall', 'Frostgate Exchange Yard', 'Night’s Crown'],
    storyCards: [1, 3, 4, 5, 7, 8],
    paragraphs: [
      'Seven empires learned the shape of their own strength only when they struck the walls of their neighbours.',
      'Empires are rarely born from grand speeches; they are carved by winter, water, rock, and hunger.',
      'Out of the fractured centuries that followed Elyrath’s burning, seven great realms hardened into the shapes the earth allowed them. In the bitter north, where frost came early and a single spoiled granary could empty a valley by spring, the iron-willed houses of the snow-plains consolidated around Rimegard beneath the midnight-blue and ice-white Direwolf of the Garam Empire. Their kings forged an austere creed: honour was not a plume on a helmet, but an honest count in the Winter Ledger and a storehouse opened before the snow closed the pass.',
      'Far to the south, where warm plains met old quarry-roads, jurists, architects, and ambitious commanders built the modern Ashen Empire around Aurevannis. They raised the Phoenix and Quill in parchment ivory, charcoal, and burnt copper—a banner declaring renewal through written law, medicine, mathematics, engineering, and organised conquest. They were a living, modern civilisation with no lineage to Vhalzareth’s Severed Legions, yet whenever their surveyors laid a paved supply road toward a neighbour’s border, frightened borderlords whispered the old word Ashen as though the two were one.',
      'East across grasslands wide enough to swallow a marching column without leaving a track, nomadic clans confederated under the Sun and Spear of the Eastern Steppe Empire. Their Great Khans ruled from the saddle, holding seasonal assemblies at the Sun-Dial Citadel of Ordu-Tengir where wells, horse-exchanges, and negotiated pasture rights bound proud tribes together—so long as the grass stayed green and the Khan kept his word.',
      'Along sheer granite spires and cloud-wrapped switchbacks rose the Avarran High Empire of Falcrest, where sky-blue Falcon banners snapped beside stone beacon-towers and hereditary pass-lords guarded narrow approaches under iron feudal oaths. Along the rich floodplains flourished the Ordel River Empire of Tiravel, whose silver Trout governed embankments, grain barges, watermills, and disputed toll-bridges under the Ordel River Compact. Along the black storm-beaten coasts, shipwrights and former reavers forged the Skeld Maritime Empire at Kraken’s Reach, binding rocky harbours and longship lanes with the contested Articles of the Sea. And beneath ancient oaks, charcoal valleys, and rain-drenched tracks stood the Thornwald Empire of Thornhall, where the silver Stag presided over heavy armoured infantry, sacred Guest-Right, and blood feuds remembered across six generations.',
      'For ages they bled one another along passes, bridges, and shoals—and slowly learned a bitter truth of continental parity. Garam’s winter froze southern horses; Avarra’s narrow cliffs ground down vast hosts; Skeld’s warships could not march inland; the Steppe’s unmatched riders broke against stone citadels and starved without pasture; Ordel’s wealth collapsed the hour a flood took a bridge; Thornwald’s wet woods drowned neat formations in mud; and Ashen’s sprawling bureaucracy grew blind the moment its supply depots burned.',
      'No single empire could swallow all six of its rivals. Yet left without an arbiter, every border toll threatened to spiral into a continental famine.',
      'It was exhaustion, tempered by cold calculation, that brought envoys of the seven crowns and the surrounding principalities to a strategic hill-city at the crossroads of the realm: Valedorn.',
      'There, beneath a newly struck standard—a Crowned Golden Lion on crimson, chosen explicitly to represent the continental Crown as an institution rather than any dynasty’s private property—the rulers sealed the Continental Compact of Crowns and the First Coronation Charter of Valedorn.',
      'The architecture of the Compact was deliberately balanced on a knife’s edge. One supreme seat, the High Throne of All Crowns, would stand in Valedorn. Its lawful occupant—styled Emperor or Empress of All Crowns—held supreme continental authority to arbitrate disputes between realms, safeguard trade corridors, and summon common defence against existential danger. Yet Valedorn itself remained a kingdom with its own direct Crownlands—never an eighth empire—and all seven constituent empires, alongside smaller sovereign polities like Veyrmark at Silvercross and the theocratic state of Lumenhold, kept their own crowns, armies, courts, treasuries, and internal laws.',
      'To ensure no High Sovereign could ever resurrect the tyranny of Elyrath, the Charter bound recognition to the Law of the Seven Electors. Neither bloodline, nor occupation of Valedorn’s palace, nor the size of a claimant’s army could lawfully confer the supreme crown without the formal vote of at least four of seven chartered seats: the Church of the First Light, the Lord Paramount of the Western Houses, the Marquess of the Northern Marches, the Countess of Goldmere, the Grand Duke of Veyrmark, the Lord of Ironvale, and the elected Voice of Valedorn’s principal chartered cities.',
      'And far to the north, inside the formal outer borders of Garam, an older, sharper compact stood untouched beside the Continental Charter.',
      'High in the Blackfrost Mountains, ringed by glaciers, black ravines, and the 5,460-metre spire of Night’s Crown, House Garamov had held the bitterest mountain approaches since before Rimegard’s grand timber sledge-ramps were first timbered. When the ancient Garamov Compact was authenticated, it did not carve out an eighth empire—House Garamov never claimed to rule all Garam or command its regular armies. Instead, it recognized the Garamov Domain as a self-governing sovereign jurisdiction inside Garam’s formal borders: eighteen thousand two hundred and forty square kilometres of peaks, sheltered valleys, mines, mills, and guarded passes, enclosed by a five-hundred-and-sixty-five-kilometre perimeter measured to the tenth of a kilometre across seven clockwise sectors.',
      'Three authenticated copies of the Great Garamov Survey were sealed in iron cases—one locked in the Great Survey Archive at Blackthorne Keep, one in the civil Domain Legal Archive in Blackthorne Ward below, and the third deposited in the Royal Archives at Rimegard so no Garam king could ever pretend he did not know where his writ stopped. One hundred and twenty-one principal survey pillars—from P-001 on the North Ice Spur of Crown of Night all the way around Graveglass Wall, Frostwall, Frostgate Watershed, Blackfang Ridge, Wolf’s Teeth, and Widow’s Wall to P-121—plus three hundred and eighty-seven keyed subsidiary cairns marked the legal line.',
      'Its central clause was carved plain enough for a shivering sentry to recite in a snowstorm: No outsider—neither tax-gatherer, nor royal magistrate, nor courier, nor soldier, nor the King of Garam himself—may lawfully cross the Garamov frontier without the Grand Duke’s express permission. Envoys would be received outside the line at Frostgate Outer Hall; merchants would weigh and transfer cargo at the external Frostgate Exchange Yard.',
      '“You ask a King of Garam to halt at a boundary stone inside his own north?” an indignant Rimegard chancellor had demanded when the seals were pressed into hot wax.',
      '“I ask a King of Garam to keep his word,” the ancestor of House Garamov had replied calmly, laying his hand on the sealed survey sheet. “So long as that stone stands respected, your northern flank has a lock that no bribe and no southern army can force. Break the lock, and you will learn what it costs to hold five hundred and sixty-five kilometres of winter stone against men who know every gorge by touch.”',
      'The chancellor had fallen silent. The wax hardened. And for generations, the Lion sat in Valedorn, the seven crowns watched one another across their passes and rivers, and the northern lock held fast.'
    ]
  },
  {
    id: 'ch_04',
    number: 4,
    numeral: 'CHAPTER IV',
    partId: 'part_2',
    title: 'Silence on the Fogged Road',
    epigraph: 'When an outpost dies without a coin stolen, do not blame bandits.',
    entities: ['Severed Legions', 'First Confirmed Incursion', 'Pale Marshal', 'King Aldric III', 'Hollow Crown', 'Widow’s Notch Track', 'House Garamov', 'Vhalzareth’s Keep'],
    locations: ['Northern Marches', 'Valedorn', 'Ironvale', 'Vhalzareth’s Keep', 'Widow’s Notch Track'],
    storyCards: [9, 10],
    paragraphs: [
      'When an outpost dies without a coin stolen, do not blame bandits.',
      'In an earlier generation, before Eldar Garamov drew his first breath in the black-stone rooms of Blackthorne Keep, fog rolled down the forgotten high roads north of the marches and brought back a ghost everyone had agreed was dead.',
      'The first warning did not come by war-horn or burning city. It came as an arithmetic error on a watch-captain’s slate. A relay station perched on a wind-stripped saddle above the Northern Marches missed its seventh-day dispatch. Three days later, a relief squad of six light horsemen rode up through wet sleet expecting a lame pony, a drunken clerk, or a snowed-in chimney.',
      'Instead, they found the stone barracks sweeping clean in the freezing draft. The iron strongbox holding three months’ garrison silver still sat locked beneath the watch-sergeant’s bunk. The dried mutton hung untouched from the rafters. Only three things were wrong: the beacon-timber stacked on the roof had been methodically soaked with thawed snow-water so no spark could take; the stable was empty down to the last bridle-strap; and all twelve men of the watch lay arranged side by side along the inner lee of the wall, slain by swift, disciplined steel without a single wild hack to their mail.',
      'Within a moon, four more isolated posts vanished along dead mule-tracks that no modern road-book still listed.',
      'A salt-carter who survived an ambush near a sunken culvert staggered into a border inn shivering so violently he bit his own tongue. He swore he had watched forty armoured infantry file past his overturned wagon in absolute silence—no war-cries, no clattering loot-bags, only blackened plate worn thin at the elbows, dark standards showing either no emblem at all or a fractured Hollow Crown barely visible through the mist. Ahead of them rode a tall figure in weathered pale plate behind a featureless visor, pointing once with an iron baton toward the ridge-archive before the column melted back into the fog.',
      'Men began whispering a name that made old clerks check their locks before dusk: the Pale Marshal.',
      'In Valedorn, fear ran far faster than verified scouting reports. Before the month closed, hot-blooded western barons stood shouting in the Hall of the Seven Electors, slamming copies of the northern dispatches onto the marble floor.',
      '“Severed Legions!” bellowed a red-faced lord whose estates traded heavily with Ironvale. “Hear the name yourselves! Disciplined infantry! Blackened armour! Knowledge of old road-charts! Who else on this continent keeps engineering ledgers and dreams of swallowing his neighbours? Aurevannis is testing our northern fence!”',
      'At the centre of the chamber stood a quiet, stoop-shouldered royal archivist who had served Valedorn’s Crown for forty years. He waited until the shouting ran out of breath, then laid two ink-stained route maps side by side upon the clerk’s lectern.',
      '“My lords,” the archivist said dryly, “look at the roads before you start a war with fifty thousand southern soldiers. The Ashen Empire’s nearest supply depot lies three hundred leagues south of where those patrols died. Their Emperor’s engineers are presently quarrelling with their own governors over bridge taxes and grain-wagons. These attacks struck along buried masonry culverts that match pre-Compact survey fragments from Elyrath. Confuse the Severed Legions with the modern Ashen Empire, and you will bleed the south white while whatever sits behind Vhalzareth’s Keep watches us do its work for it.”',
      'The Severed Legions’ First Confirmed Incursion never grew into an open continental siege. After probing frontier response times, stripping two small regional archives of pre-Compact route rolls, and erasing three signal posts, the silent columns withdrew as cleanly as they had appeared. No prisoner was taken alive; no reliable tally of their strength was ever established. Across seven capitals, rulers quietly let the rumour settle back into banditry, mercenary raids, or convenient accusations against rival neighbours—because admitting that Vhalzareth’s ancient machinery still possessed discipline, provisions, and hidden roads meant admitting that the peace of the Continental Compact was thinner than winter ice.',
      'Only a handful of men refused to look away. High in the Blackfrost Mountains, the surveyors of House Garamov walked their entire five-hundred-and-sixty-five-kilometre perimeter again, verifying every principal pillar and tightening the seal on the condemned Widow’s Notch Track. And in Valedorn’s Royal Archives, a grave young crown prince who would soon wear the Lion Crown as King Aldric III locked himself in the lower vault for an entire winter, reading every surviving fragment of the Seven Seals and the First Incursion until tallow smoke stained his sleeves grey.'
    ]
  },
  {
    id: 'ch_05',
    number: 5,
    numeral: 'CHAPTER V',
    partId: 'part_2',
    title: 'Winter Ledgers and Copper Roads',
    epigraph: 'In Garam, honour is measured in bushels before the snow. In Aurevannis, peace is measured in miles of paved stone.',
    entities: ['King Rovan III', 'Grand Constable Hadran Keld', 'Princess Amara Garam', 'Storehouse Oath', 'Grave-Watch', 'Emperor Darius Varkhan', 'Prince Nadir Varkhan', 'Marshal Severan Korr', 'Empress Seraphine Varkhan', 'Empress Dowager Vaelora'],
    locations: ['Rimegard', 'Grand Timber Sledge-Ramp', 'The Monolith', 'Aurevannis', 'Ironvale'],
    storyCards: [3, 8],
    paragraphs: [
      'In Garam, honour is measured in bushels before the snow. In Aurevannis, peace is measured in miles of paved stone.',
      'By the middle years of King Aldric III’s reign, the continent breathed in a taut, watchful equilibrium. Seven living empires sat beneath the High Throne of Valedorn—each proud of its own craft, each restrained by geography, weather, and the cold arithmetic of supply.',
      'In Rimegard, winter announced itself not by the calendar but by the groan of timber cables along the Grand Timber Sledge-Ramp. Iron-shod sledges slid slowly down the steep granite face laden with quarried blocks and ore, their descending weight counterbalancing upward drags of salt-barrels, rye-sacks, and axle-grease hauled toward the high storehouses.',
      'King Rovan III stood at the upper landing without a brazier, his midnight-blue cloak dusted white with wind-driven rime. He was a man carved out of stubborn duty, stoic and fiercely principled, with little patience for southern court theatre. Beside him stood his Grand Constable, Hadran Keld—broad-shouldered, weather-seamed, a veteran commander of Garam’s conventional Imperial Army who inspected boot-stitching and horse-hooves with the same merciless eye he turned on noble vanity.',
      '“Thirty thousand standing spears on the rolls, Your Majesty,” Hadran said, tapping his leather-bound inspection book with a bare red knuckle. “Call the levies over eight weeks in a true war and we can put fifty-five thousand under the Direwolf. And if you march more than twenty-five thousand down one northern road in snow, half of them will eat their saddle-leather before they sight a southern wall.”',
      'Rovan did not bristle. He had appointed Hadran Keld precisely because Hadran refused to sweeten a bad tally. “And the Monolith?”',
      '“The Grave-Watch holds the rampart sections and earthworks,” Hadran answered. “Rockfall took forty yards of outer coping west of the second fort. The northern clans have been probing weak foundations with captured miners again. They are starving, Sire—and starving men dig faster than paid masons.”',
      'Behind them, stepping carefully around a coil of frozen hemp rope, came Princess Amara Garam. She wore plain wool lined with sheepskin rather than court embroidery, and her mittens were smudged with flour-dust from the lower granaries. Without asking permission of the nervous district steward trailing two paces behind her, she opened her slate and held it up to her father.',
      '“The Winter Ledger for the third eastern valley lists nine hundred quarters of dry barley,” Amara said cleanly. “I rode out Tuesday with four escorts and opened the rear bin myself. Three hundred quarters are black with damp from a rotted roof-slate the steward forgot to report last autumn.”',
      'The steward went pale as birch-bark. Rovan’s steel-grey gaze shifted to him, cold as a frozen lake. “The Storehouse Oath does not hang a man for a bad roof, steward,” the King said quietly. “It hangs him for lying on paper until children starve in February. Grand Constable, relieve him before dusk and send slate-crews down the lower track.”',
      'When the trembling official was led away, Rovan looked back at his daughter. “Some lords in council whisper you are too soft because you spend silver on roofs and sledges instead of new lances, Amara.”',
      '“Let them whisper,” Amara answered, her eyes steady as her father’s. “Dead men do not hold a shieldwall, Father. And neither do hungry ones.”',
      'Three hundred leagues to the south, where winter rain washed broad paved avenues of ivory stone and burnt-copper lanterns glowed beside public hospitals and vaulted libraries, another ruler studied a very different ledger.',
      'In the imperial palace of Aurevannis, Emperor Darius Varkhan stood over a vast inlaid stone map of the modern Ashen Empire. In his late forties, with close-trimmed black hair, cold dark eyes, and a thin pale scar down one cheek, Darius wore charcoal court robes trimmed in restrained copper—never the golden Lion of Valedorn, never the gilded excess of lesser kings. In his youth he had watched feuding provincial lords burn irrigation sluices and starve three market towns over a marriage slight. From that smoke he had distilled a chilling conviction that governed every road he paved and every legion he marched: disorder was the true cruelty, and only strong central authority could end it.',
      '“Three hundred and forty miles of southern supply road surfaced since spring,” Darius noted evenly, running a finger from Aurevannis toward the frontier depots. “Forty-six thousand professional soldiers on active pay, siege engineers fully crewed, and the new medical academy graduating forty surgeons before winter.”',
      'Across the map table stood his son, Prince Nadir Varkhan, a slim young man with ink-stained cuffs and the quiet, relentless precision of a mathematician. Beside him stood Marshal Severan Korr, early fifties, grey-stubbled, austere as a whetstone.',
      '“And the garrison cost of the last two annexed valleys now consumes sixty-two percent of their tax yield, Father,” Nadir said, laying a neat column of figures beside the Emperor’s hand. “We are strong enough to govern what we hold until the walls turn to dust. Push another legion across the next frontier while Valedorn’s King lies ailing, and we do not purchase peace—we purchase five hundred miles of resentful roads that bleed silver every moon.”',
      'Darius met his son’s eyes without raising his voice. “A province left outside lawful order does not remain quiet, Nadir. It becomes the next staging ground for someone else’s war. You count silver accurately. Do not forget to count what chaos costs when it crosses our own border.”',
      '“The Prince is not wrong about the roads, Your Majesty,” Marshal Severan Korr interjected calmly, his tone devoid of court flattery. “I can sustain thirty-five thousand men in one major theatre while our depots hold and Ironvale’s sluices keep forging wheel-tires. Stretch me across two frontiers at once, or let a corrupt governor falsify a grain-manifest behind my back, and no brilliance in Aurevannis will keep my baggage mules on their feet.”',
      'From the arched gallery overlooking the map-room, two women watched the exchange in quiet silence. Empress Seraphine Varkhan—late thirties, poised, effortlessly reading the shifting alliances behind every council appointment—leaned lightly against the marble balustrade. Beside her sat Empress Dowager Vaelora, silver-streaked hair coiled beneath a dark circlet, her sharp grey eyes remembering an older court before Darius had ironed every noble faction flat.',
      '“Darius still thinks a clean ledger makes a conquered man grateful,” Vaelora murmured softly.',
      '“He thinks a hospital and a stone bridge will outlast resentment,” Seraphine replied, her gaze resting thoughtfully on Marshal Korr’s austere back. “And perhaps they would—if Valedorn’s old Lion did not look ready to die before the ink dries.”'
    ]
  },
  {
    id: 'ch_06',
    number: 6,
    numeral: 'CHAPTER VI',
    partId: 'part_2',
    title: 'Sky, Cliff, Current, Sea, and Oak',
    epigraph: 'A treaty written in a capital only holds as far as a horse can drink, a barge can float, or a host can keep his oath.',
    entities: ['Great Khan Arslan Temur', 'Saran Temur', 'Tumar Bek', 'Empress Yseld Avarenne', 'Renna Vale', 'Retreat at Grey Pass', 'Empress Talia Ordel', 'River Marshal Jorin Vass', 'Mina Pell', 'Sea-Empress Ysra Hald', 'Eira Hald', 'Empress Maelin Thornhart', 'Prince Orren Thornhart', 'Surgeon Sela Fen'],
    locations: ['Ordu-Tengir', 'Sun-Dial Citadel', 'Falcrest', 'Great Scaffold Citadel', 'Grey Pass', 'Tiravel', 'Broken Arch', 'Crown Sluice-Gates', 'Kraken’s Reach', 'Iron Boom', 'Thornhall', 'Charcoal Trenches'],
    storyCards: [8],
    paragraphs: [
      'A treaty written in a capital only holds as far as a horse can drink, a barge can float, or a host can keep his oath.',
      'Beyond Rimegard’s frost and Aurevannis’s stone roads, the five remaining empires of the Continental Compact wrestled with their own sharp contradictions—each one a balance of formidable strength and unforgiving vulnerability.',
      'Out on the golden grasslands of the Eastern Steppe, the long shadow of the gnomon tower at the Sun-Dial Citadel of Ordu-Tengir stretched across dusty assembly rugs as autumn cooled the wells. Great Khan Arslan Temur sat cross-legged in dark leather and sun-gold brocade, his sharp gaze moving calmly across twenty clan chiefs whose horsehair standards snapped outside the circular stone precinct. At his left sat his daughter, Saran Temur, who carried every seasonal water-source, remount string, and blood-debt of the confederation in her head without ever glancing at a scribe’s roll.',
      '“You sign grazing compacts with river magistrates while our southern wells run shallow,” snapped Tumar Bek, leaning forward on scarred knuckles. He was no traitor and no brigand—merely a fierce, accountable clan lord whose herds had been squeezed twice by settled surveyors. “Settled kings draw ink lines on dry paper and call it peace. When the drought comes next summer, will your Valedorn parchment water my colts, Arslan?”',
      '“Neither will riding ten thousand exhausted horses against stone walls until half our herds drop dead of bad water, Tumar,” Arslan replied, neither shouting nor backing down. “Freedom is not riding blind into starvation. Saran’s trade compact guarantees winter salt and grain for three western clans without costing one rider’s life—and if a river magistrate cheats us by a single measure, my spear rides beside yours before the moon turns.”',
      'Tumar glared for three long breaths, then spat cleanly into the dust pit and nodded once. “Keep the well-rights written in plain tongue, Saran. Not court riddles.”',
      'High above the western clouds, where sheer cliffs dropped three thousand feet into swirling mist, Empress Yseld Avarenne stood upon the upper stone terrace of the Great Scaffold Citadel of Falcrest. Timber galleries anchored into living granite groaned softly as treadwheel hoists raised sacks of winter oats from the switchback road below. Beside the Empress stood Renna Vale, her dark cloak dusted with quarry-chalk, holding rolled drainage drawings that half the hereditary pass-lords wanted burned.',
      '“Your retaining wall on the third eastern bend gave way in the spring thaw, Engineer Vale,” said a grey-bearded pass-lord sharply, his falcon cloak pinned with old iron. “Six workmen injured, two supply carts lost down the ravine. And now you ask Her Majesty to punch tunnels through the very cliffs that have kept Avarra unconquered for four hundred years!”',
      '“I accepted fault for the mortar mix in open court and rebuilt the drain myself, my lord,” Renna answered without flinching. “And if a blizzard seals your hereditary pass for nine weeks, those cliffs will starve your own garrison just as thoroughly as an enemy army.”',
      'Yseld Avarenne gazed silently down into the grey gorge. She carried the memory of the Retreat at Grey Pass like an iron shard beneath her ribs—the afternoon she had ordered her main field force back before encirclement, saving thousands of Avarran lives while leaving a rear-guard garrison cut off in the snow to die. The official scrolls called it necessary strategy; the widows of Grey Pass still turned their faces away when her horse passed through the lower town. Yseld never asked their forgiveness.',
      '“We will widen the eastern drainage and cut the supply gallery,” the Empress said at last, her voice quiet and final. “And we will reinforce every gatehouse above it. Watchfulness is not refusing to build, my lords. Watchfulness is refusing to be trapped by our own pride.”',
      'Far below the mountains, where the broad waters of the Ordel River carried grain-barges past stone mills toward Tiravel and the fortified span of the Broken Arch, Empress Talia Ordel watched the timber gears of the Crown Sluice-Gates groan upward. Beside her stood River Marshal Jorin Vass—a meticulous soldier who had once saved an army by retreating before encirclement, leaving an outer market town exposed to capture, and who still refused to soften the report when grieving families confronted him—and Mina Pell, heiress of a wealthy transport dynasty whose barges had grown rich during wartime shortages.',
      '“If you abolish the private bridge-guild toll at the third lock, Your Majesty,” Mina warned candidly, resting ink-smudged fingers on her shipping ledger, “two guilds will withhold repair crews before autumn rains hit the embankments. Yet if you leave the monopoly standing, flood-damaged villages upriver will pay triple for winter flour.”',
      '“Then we tie the bridge charter directly to audited embankment repair,” Talia said briskly, studying the wet water-gauge cut into the stone pier. “A guild that lets a dyke fail forfeits its toll the next morning. A ruler who cannot move grain cleanly across her own water does not rule an empire—she merely collects rent on a flood.”',
      'West across the salt-spray of the Grey Sea, the heavy iron links of the Iron Boom creaked between the flanking watchtowers of the Sea-Wall of Kraken’s Reach. Sea-Empress Ysra Hald—who had climbed from wet deck-planks to the Kraken’s Crown—walked the breakwater beside her sharp-eyed navigator-heir, Eira Hald. Behind them, three older reaver captains muttered darkly over Ysra’s decree hanging any captain caught slaughtering a vessel that had clearly lowered its sail in surrender.',
      '“They think my Articles of the Sea make Skeld soft,” Ysra remarked over the boom of surf against dressed stone. “They forget that when every southern harbour closes its chains against you, even the fiercest longship rots for want of tar, grain, and canvas.”',
      '“And still, when my survey-ships anchor off a coastal town with twenty armed oarsmen on deck, the harbour-master sees a Kraken longship before he reads my trade charter,” Eira answered honestly, tucking a salt-stiff tide chart inside her coat. “Charts open doors, Sea-Empress. Only keeping our word keeps them from slamming shut behind us.”',
      'And beneath the rain-soaked oaks of Thornhall, where the prepared ditches and timber obstacles of the Charcoal Trenches guarded the muddy forest approaches of Thornwald, Empress Maelin Thornhart sat beneath silver stag-antlers listening to two proud forest houses demand blood-vengeance over a murdered boundary-reeve. Years earlier, a campaign shattered by storms and flooded woodland tracks had cured Maelin of romanticizing funerals. Beside her hearth stood her son, Prince Orren Thornhart—clad in dented heavy plate, publicly famed for holding the front rank without blinking, yet privately filling a worn leather notebook with quiet funeral songs for the dead of both sides—and a sharp-tongued field surgeon named Sela Fen, who treated wounded men regardless of their crest and scolded lords who expected noble scratches to be stitched ahead of a bleeding commoner’s belly.',
      '“Guest-Right holds until sunrise under my roof,” Maelin told the snarling house-lords, her hand flat on the oak table. “Break it here, and every allied banner in Thornwald will ride against your halls before the rain clears. Save your iron. When the old Lion in Valedorn finally closes his eyes, you will have more real enemies than your blood-feuds can feed.”'
    ]
  },
  {
    id: 'ch_07',
    number: 7,
    numeral: 'CHAPTER VII',
    partId: 'part_2',
    title: 'Seven Scars Beneath Seven Banners',
    epigraph: 'Every empire named a champion. None of the seven ever called the day that made them famous a triumph.',
    entities: ['Torvan Keld', 'Winter of Empty Hearths', 'Mahir Qadren', 'Khasar Tegin', 'Ashkar', 'Dame Caelia Varden', 'Dain Orrow', 'Haakon Greywake', 'Garran Veld', 'Eldar Garamov', 'Seven Challengers'],
    locations: ['Garam', 'Aurevannis', 'Eastern Steppe', 'Avarra', 'Ordel', 'Skeld', 'Thornwald'],
    storyCards: [1, 8],
    paragraphs: [
      'Every empire named a champion. None of the seven ever called the day that made them famous a triumph.',
      'Songs travel faster than supply wagons, and in the taverns of Valedorn, young squires liked to argue over wine which of the seven great empires had forged the finest warrior of the age—the seven figures chroniclers would eventually style the Seven Challengers of the Black Warrant. What the songs seldom included were the wet mud, the frozen toes, and the names of the dead that each of those seven carried quietly into middle youth.',
      'In Garam, soldiers spoke with hushed pride of Torvan Keld—thirty-five, common-born, broad-backed as a draft ox, wearing repaired black iron over thick sheepskin and a wool cloak patched neatly by his sister’s hand. He carried a heavy two-handed war-axe with nothing gilded on the haft. During the Winter of Empty Hearths, a provincial lord had ordered a snowbound outlying village written off before the pass locked. Torvan had defied the abandonment order, driving a small mule-train and escort straight into a blinding northern blizzard with the last flour and lamp-oil. Most of the villagers lived to see spring; scarcely a single soldier of Torvan’s escort came back whole. When tavern singers toasted him as the Wolf at the Gate, Torvan set his tin cup down gently and walked out into the cold, reciting the names of three boys who had frozen beside the second cairn.',
      'In Aurevannis, officers respected Mahir Qadren—thirty-one, tall, spare, precise in every footstep, his charcoal plate trimmed in quiet bronze and his campaign satchel stuffed with copied fortification sketches, water-surveys, and enemy drill notes alongside his curved blade. Men called him the Sword That Reads after a brutal siege in which Mahir recognized an abandoned brick drainage culvert on a century-old municipal blueprint. He led two hundred trapped townsfolk through waist-deep black water to safety, then turned back through the freezing tunnel to stand beside the doomed wall-defenders rather than abandon them. Several of his closest friends died covering the breach; Mahir never boasted that scholarship guaranteed survival.',
      'On the Eastern Steppe, riders pointed toward Khasar Tegin—twenty-nine, lean as whipcord in red-and-gold lamellar, riding his conditioned bay stallion Ashkar with recurved bow and long cavalry spear. After a savage skirmish in a contested valley, Khasar had wheeled Ashkar back alone through whistling arrows to recover three wounded riders of a rival clan who had ridden in under declared safe conduct. When his own kinsmen cursed him for risking his neck over rivals, Khasar spat dust from his teeth and answered simply: “An oath does not turn to horse-dung because the man holding it wears the wrong clan-mark.”',
      'Along the sheer ridges of Avarra stood Dame Caelia Varden—thirty, tall and powerfully built in sky-blue and white steel, carrying a longsword and a scarred, dented kite shield she flatly refused to let any armourer replace. That shield had held the narrow scree-pass behind her first stronghold while civilians cleared the lower switchbacks. When an order arrived from above commanding her to leave the wounded and withdraw, Caelia had planted her boots and stayed until the last litter crossed the bridge. Her shield survived; half her original company did not.',
      'Along the broad banks of the Ordel, boatmen tipped their caps to Dain Orrow—thirty-four, broad-wristed, dressed in rain-stained blue-and-red armour with a poleaxe and a battered silver-trout shield, a man who had known currents, tow-ropes, and cargo weights long before he wore steel. When spring snowmelt tore away three river dykes, Dain lashed salvaged timber into improvised ferries and hauled trapped families off both banks—including an entire upstream hamlet whose elders had cheated him on a freight contract the autumn before. When a stunned bailiff asked why he had wrecked his own last two boats for thieves, Dain wrung river-water from his beard and said, “Water does not check a man’s ledger before drowning him.”',
      'On the grey western waves, sailors spoke carefully around Haakon Greywake—thirty-six, thickly built, salt-scarred from knuckles to collarbone, carrying a notched round shield and broad boarding axe over iron-reinforced mail. Once a feared coastal reaver, Haakon had thrown half a hold of rich cargo overboard in a howling gale to pull drowning sailors from a sinking enemy merchantman. Afterward, he began keeping a stained leather book listing the names of men slain in his earlier raids, sending quiet silver back to widows whenever a port would accept it—haunted by the cold knowledge that silver could never empty the ledger.',
      'And in the rain-darkened woods of Thornwald marched Garran Veld—thirty-three, massively shouldered in practical forest-green plate embossed with silver antlers, wielding a heavy shield and two-handed war-mace. During a disastrous retreat through flooded oak-bottoms, Garran had planted himself across a sunken corduroy road with a handful of volunteers so wounded footmen and fleeing farm-carts could clear the mud. He staggered back three days later bleeding from four deep cuts, alone; every volunteer who had stood beside him lay beneath the wet ferns. Men called him the Thunder Stag. Garran never smiled when he heard it.',
      'Seven formidable champions, each forged by a different geography, a different code, and a different scar. None of them existed merely to decorate another man’s legend; each held a realm’s pride on his shoulders.',
      'Yet across all seven capitals, whenever senior marshals and swordmasters spoke privately after the wine-cups were cleared, another name invariably settled the room into thoughtful quiet—a name from a closed mountain sovereignty inside the northern frost, where a thirty-two-year-old Grand Duke standing seven feet five inches tall commanded an independent brotherhood of one thousand sworn soldiers who answered to no empire on earth.',
      'Eldar Garamov. The Black Warrant.'
    ]
  },
  {
    id: 'ch_08',
    number: 8,
    numeral: 'CHAPTER VIII',
    partId: 'part_3',
    title: 'Ink Never Feels Cold',
    epigraph: 'A sovereign who knows his domain only from ledgers wakes up one morning to find his passes held by strangers.',
    entities: ['Eldar Garamov', 'Roderan Garamov', 'Elira Garamov', 'Serella Garamov', 'Toğrul Garamov', 'Cassian Garamov', 'Mistress Elowen', 'Ser Tristan Valehart', 'Master Hadrik Stonehand', 'Castellan Garran Holt', 'Frostgate Relief', 'King Rovan III'],
    locations: ['Blackthorne Keep', 'Blackthorne Ward', 'Graveglass Quarry', 'Slate Widow', 'Rimegate Road', 'Night’s Crown', 'Frostgate Citadel', 'Black Salt Hollow', 'Thornwell', 'Pinefall', 'Emberfall', 'Grimwater', 'Orestead', 'High Shepherds', 'Ironvein', 'Gatewatch', 'Blackfang Ridge', 'Rimewatch Fort', 'Garamov Family Vault', 'Frostgate Outer Hall', 'Frostgate Exchange Yard'],
    storyCards: [1, 2, 3],
    paragraphs: [
      'A sovereign who knows his domain only from ledgers wakes up one morning to find his passes held by strangers.',
      'Blackthorne Keep did not rise out of the rock to please a painter’s eye. Built of dense dark stone hauled from Graveglass Quarry and roofed in layered sheets from Slate Widow, it sat like a clenched iron fist atop the ridge overlooking Blackthorne Ward and the climbing switchbacks of the Rimegate Road. Above it, on clear winter mornings, the glacial shoulder of Night’s Crown caught the first pale sun at five thousand four hundred and sixty metres, turning the northern sky into cut blue glass.',
      'It was beneath that summit that Eldar Garamov learned the arithmetic of sovereignty long before he could lift a full-sized war-blade.',
      'His father, Roderan Garamov, was common-born and had risen through military service to become Lord Marshal of the Frost-Vanguard. He held no ducal or sovereign office. When Eldar was twelve, Roderan shook him awake two hours before dawn in deep midwinter, handed him double-layered sheepskin gauntlets, and marched him out along the Frostgate Watershed through horizontal sleet until the boy’s pale-blond hair froze into stiff needles beneath his wool hood.',
      '“Walk the timber gateworks,” Roderan ordered as they reached the outer inspection yard of Frostgate Citadel. “Count the salt-barrels from Black Salt Hollow. Ask the watch-sergeant how many boots have split soles, and do not look at his officer while he answers.”',
      '“Why not read the castellan’s quarterly roll back at the Keep?” Eldar asked. His teeth wanted to chatter, yet he locked his jaw tight to keep his voice level.',
      '“Because ink never feels cold,” Roderan answered, his breath pluming white between them. “A duke who governs from warm parchment discovers in mid-January that his pass is guarded by men who cannot pull a bowstring. Sovereignty is not a banner on a wall, Eldar. It is dry rye in the Winter Reserve Granaries, honest scales at the Garamov Mint, and the nerve to tell a king at your frontier pillar that the Compact still reads the same in snow as in summer.”',
      'From his mother, Elira Garamov, Eldar absorbed the quieter, harder half of public duty. Common-born and experienced in field medical support, supply accounting and casualty records, she insisted that every petition and return identify the people hidden behind its figures. At the Crown-held Blackthorne garrison she taught him to hear boundary quarrels from Thornwell, timber-lot petitions from Pinefall, charcoal-quota complaints from Emberfall, and widow-lease appeals from Grimwater.

      '“Remember the distinction between authority and possession,” Elira told Eldar one evening while Mistress Elowen checked dried willow-bark and linen rolls beside them. “The First Compact was made because the mountain people were not anyone’s property. If a court forgets that, it has already begun to resemble the men who seized these valleys.”',

      'At fifteen, Eldar learned that a man could be praised by the Crown in one season and condemned by it in the next. King Arveth II ordered Roderan tried as a traitor after the Lord Marshal refused punitive orders against mountain households and continued to defend unpaid veterans. The sentence was carried out publicly. Eldar was forced to witness his father’s execution. He saw no battlefield death or private assassination; he saw the Crown make an example of a decorated soldier before the people he had served.',

      'The custody command under Lord Marshal Bastian Harrow seized Elira as a hostage. She was not permitted to leave with her children. Serella, Eldar and eleven-year-old Toğrul escaped the purge through the mountain communities. From that day the family name gave them no title, no legal protection and no claim to Blackthorne Keep. It was a name some villagers remembered from the First Compact, and a name the Crown’s officers now watched with suspicion.',

      'Eldar did not forget.Eldar did not forget. He trained in the black-stone yard until his hands split through leather wraps, learning mounted warfare under Ser Tristan Valehart, siege geometry, logistics, and the merciless discipline of timing. He grew with startling speed—tall, broad, astonishingly balanced—until by eighteen Master Hadrik Stonehand had to forge lengthened practice swords simply to suit his reach.',
      'That winter brought Frostgate Relief—his first independent operational command.',
      'An early blizzard sheared a timber snow-gallery off the upper shoulder of the Rimegate Road, trapping forty-two Ironvein miners and winter travellers in an exposed ice-choked gorge above Gatewatch. Roderan had been executed three years earlier; Elira remained in Crown custody. Eldar, then eighteen and serving as an independent resistance commander, organized thirty mounted escorts and pack-mules laden with dry charcoal, wool blankets and salt-meat. No father’s commission conferred authority on him; the people who joined the column did so because they trusted the mission and the man leading it.“Bring back living people, Eldar—not a song.”',
      'Eldar drove the relief column into wind that tore ice across the mules’ eyes. He reached the stranded company near dusk on the second day—men and women huddled beneath overturned ore-sledges, fingers turning wax-white. Immediately he read the western sky: a heavier snow-bank was already rolling off Blackfang Ridge. Within six hours the gorge behind them would seal solid.',
      '“My lord, the mules are blown,” shouted a veteran escort sergeant over the howl of the wind. “If we shelter behind the boulders till daylight—”',
      '“By daylight there is no road back to Frostgate,” Eldar said calmly, already knotting hemp guide-lines around his own waist and distributing charcoal-pots. “Cut sledge-poles into litters for the frostbitten. Tie every fourth walker to a mounted lead. We move now while the wind blows across the cut instead of down it.”',
      'For fourteen relentless hours they dragged forty-two exhausted souls down an invisible track through waist-deep drifts. Above the second narrow bend, loose shale gave way under a wind-gust, sweeping two escorts off the lip to their deaths and breaking the bones of three more; seven escorts in all reached Frostgate’s infirmary battered and bleeding. Yet every single one of the forty-two trapped miners and travellers walked or was carried alive through the inner gate.',
      'When the town bell rang in celebration, Eldar was nowhere near the wine-tables. Castellan Garran Holt found him sitting alone on an overturned salt-keg behind the stables, staring at two muddy leather boots belonging to the escorts who had not returned.',
      '“Forty-two families owe you their winter, young lord,” Holt said quietly.',
      '“Two widows owe me nothing except an honest answer,” Eldar replied, his steel-blue gaze hard as river ice. “Reaching survivors is only half a mission. Next time, I walk the shale ledge myself before a single mule steps onto it.”',
      'Two winters later, when Eldar was twenty, five years of resistance had brought the mountain communities to Blackthorne’s gates. Eldar and the local assemblies retook the Crown-held garrison, protected civilian workers and surrendered conscripts, secured its records and established a provisional administration with the Seven Hearths. Eldar accepted the public mandate of **Provisional Warden and military protector**. He did not inherit a sovereign office from Roderan; his authority began with the restored community government.and the Domain High Court formally confirmed Eldar Garamov as His Sovereign Highness, Grand Duke of House Garamov.',
      'Before the mourning banners were even lowered, King Rovan III rode north from Rimegard with two hundred Direwolf lancers—and halted cleanly outside Frostgate Outer Hall, one pace shy of the surveyed boundary pillar.',
      'Eldar walked out to meet him in dark wool and plain blackened steel, already towering past seven feet, his face austere and unhurried.',
      '“Your father was an impossible man to move an inch, Grand Duke,” Rovan said, his gaze direct and devoid of courtly games. “I rode north myself to honour him—and to learn whether his son intends to keep the same border.”',
      '“The hundred and twenty-one pillars have not shifted, Your Majesty,” Eldar answered evenly. “Our copy of the Great Survey matches the one resting in your Royal Archives at Rimegard to the cairn. Your envoys have my word of safe conduct here at the Outer Hall, your grain merchants have honest weight at the Exchange Yard, and your Imperial Army has my respect—on your side of the stones.”',
      'A brief, austere flicker of respect crossed Rovan’s weathered mouth. “An armed peace between men who keep their word is worth ten parchment friendships, Eldar Garamov. Keep your passes sharp. Down in Valedorn, the Lion grows grey, and the men circling his chair do not remember what winter teaches.”'
    ]
  },
  {
    id: 'ch_09',
    number: 9,
    numeral: 'CHAPTER IX',
    partId: 'part_3',
    title: 'Honour Without Vanity',
    epigraph: 'Any rich lord can buy two thousand mercenaries. Only a code worth dying for can forge a brotherhood.',
    entities: ['Black Banner', 'Toğrul Garamov', 'Founding Oath', 'Master Odran Voss', 'Ser Aldwin Crowe', 'Lord Cedric Ravenshield', 'Ser Kael Draven', 'Dame Seraphine Ashford', 'Lord Lucien Veyne', 'Ser Gareth Blackthorn', 'Lord Garrick Morn', 'Ser Oswin Fletcher', 'Lord Roderic Vale', 'Master Edric Stoneward', 'Captain Torren Reed', 'Harlan Wycliffe', 'Master Benedict Crownhall', 'Master Corvin Steelwright', 'Ser Brynn Calder', 'Mistress Elowen', 'Master Hadrik Stonehand', 'Nightfall', 'Black Warrant Armor', 'Mortuus', 'Vargan'],
    locations: ['Blackthorne Keep'],
    storyCards: [1, 2],
    paragraphs: [
      'Any rich lord can buy two thousand mercenaries. Only a code worth dying for can forge a brotherhood.',
      'Eldar understood King Rovan’s warning down to the marrow.',
      'The Domain’s seven hundred permanent territorial personnel—two hundred seventy Wardens and boundary patrols, two hundred fifty fortress garrison staff across the seven strongholds, a hundred engineers and signalmen, and eighty household guards—could keep passes shut against ordinary raids. In dire need, twelve to eighteen hundred reservists could be called from villages and mines, though pulling them off harvests and ore-faces for longer than a month risked starving the very valleys they defended. None of them were meant to march across a fractured continent.',
      'Nor would Eldar ever bind House Garamov’s survival to another crown’s mercy.',
      'In his early twenties, he began building an independent standing military brotherhood sworn exclusively to him—separate from the House household, separate from Domain Wardens, and wholly outside the chain of command of Garam’s Imperial Army. Toğrul, then in his later teens, remained outside that founding roll. He continued household training and developed into Eldar’s personal front-line champion; he was never one of the volunteers, was not assigned a company and was not placed in command. The distinction mattered to Cedric and to the officers who would later keep the Banner’s strength exact: the younger Garamov might stand beside its soldiers, but he was not one of its sworn thousand.',
      'He did not recruit from tournament lists or silk-clad nobles chasing songs. He sent quiet, exacting inquiries through Master Odran Voss—an unremarkable, silver-haired former merchant factor whose quiet eyes could separate genuine intelligence from tavern rumour—and through Ser Aldwin Crowe, a blunt, six-foot-four veteran knight in his fifties whose refusal to flatter incompetent generals had cost him three southern commissions before Eldar named him Field Marshal specifically for his honesty.',
      'From across borderlands, mountain garrisons, and disillusioned mercenary companies, roughly six hundred hardened volunteers answered the call: scarred soldiers who had grown sick of burning peasants’ barns to settle noble vanity-feuds, master sappers, disciplined archers, weathered horsemasters, and stern field surgeons.',
      'Beside Aldwin Crowe rose the inner leadership that would shape the order’s spine. Lord Cedric Ravenshield—calm, unshakeably sober, immune to petty faction-fighting—became Captain-General and Eldar’s second-in-command. Ser Kael Draven—thirty-five, six feet eight, raven-haired with a broken nose, battered black plate, and a crooked dark grin—brought ferocious shock-assault instincts tempered by sharp battlefield intelligence. Dame Seraphine Ashford—six feet one, athletic, carrying a thin white scar across her chin and an uncompromising moral code—commanded heavy cavalry and routinely checked Kael’s recklessness without raising her voice. Lord Lucien Veyne—lean, silver-blond, immaculate in black-and-silver steel, ice-grey eyes bright with dry sarcasm—mastered counterintelligence, grand strategy, and the diplomatic chessboard, calling Eldar ‘my lord’ in public and speaking with razor candour behind closed doors.',
      'Around them stood officers chosen purely for craft: Ser Gareth Blackthorn as uncompromising Master of Arms; Lord Garrick Morn as impartial Provost Marshal wielding the Black Gavel; Ser Oswin Fletcher over archers; Lord Roderic Vale over cavalry; Master Edric Stoneward over sappers and siegecraft; Captain Torren Reed over scouts; Harlan Wycliffe—ink-stained, sharp-tongued, obsessed with wagon-axles, arrows, and fodder—as Lord Quartermaster; Master Benedict Crownhall guarding wages; Master Corvin Steelwright keeping armour serviceable; Ser Brynn Calder carrying the standard; and Mistress Elowen Thorne running battlefield surgery with fierce precision.',
      'In the forge below the Keep, Master Hadrik Stonehand spent seven months working dark masterwork steel to Eldar’s towering seven-foot-five, two-hundred-and-fifty-pound frame. Out of the quenching troughs emerged the Black Warrant Armor—custom-forged blackened full plate engraved with restrained silver, articulated gauntlets, a crimson-lined black cloak, and the crowned-raven emblem across the breastplate—and beside it, Nightfall: a nearly six-foot two-handed greatsword with silver runes along the dark fuller, a raven-wing crossguard, black leather grip, and crowned-skull pommel, balanced to Eldar’s immense reach and paired with a practical blacksteel arming sword for tight corridors where a greatsword had no room to swing.',
      'On a crisp autumn morning in the stone courtyard of Blackthorne Keep, beneath a black standard snapping sharply in the mountain wind, Eldar stood unhelmed before the founding six hundred, Mortuus snorting softly near the archway and the massive scarred black wolf Vargan watching from the steps.',
      '“Look around you,” Eldar said. He did not shout; his steady voice carried effortlessly across the silent stone. “Not one of you was chosen for your grandfather’s coat of arms. I do not offer you easy gold, and I will never offer you glory bought with cheap graves. Under this banner, civilians and unarmed noncombatants are never targets. Any man who loots a farm or falsifies a store-count answers to Lord Morn’s gavel before sunset.”',
      'His steel-blue gaze swept the front rank—veteran scars, steady hands, watchful eyes. “You will drill until no royal guard, no imperial legion, and no champion circle on this continent matches your discipline, cohesion, or execution. You will tell me plainly when a plan is flawed; and once the order is given, you will carry it through mud, ice, and breach without breaking. In return, no foreign king, elector, or chancellor will ever spend your blood for court theatre—and whenever the Black Warrant is drawn, I ride in the front rank beside you.”',
      'He grounded the tip of Nightfall cleanly against the cobbles. “Swear the Founding Oath only if you intend to live by every word: Honour without vanity. Strength without arrogance. Loyalty without blindness. Victory without forgetting its cost.”',
      'Six hundred steel-gloved fists struck dark breastplates as one thunderclap.',
      'Over the next decade, through eighteen-to-thirty-month training trials where apprentices were never counted on the sworn roll until every standard was met, the Black Banner matured to its fixed canonical establishment of one thousand sworn members: five mixed field companies of one hundred sixty—eight hundred field billets across infantry, cavalry, archers, scouts, engineers, horsemasters, and field signals—sustained by a two-hundred-strong central cadre of surgeons, armourers, quartermasters, intelligence officers, and command staff. Four hundred twenty could ride within twenty-four hours; six hundred fifty within seventy-two; eight hundred within seven days. Even at its apex, Eldar never forgot what mortal numbers meant: a thirty-day supported march depended on water, depots, forage, and honest quartermasters, and every fallen brother left an empty saddle that took years of exacting admission to replace.'
    ]
  },
  {
    id: 'ch_10',
    number: 10,
    numeral: 'CHAPTER X',
    partId: 'part_3',
    title: 'Blood in the Stone Throat',
    epigraph: 'Mastery makes you harder to kill. It does not turn iron into air.',
    entities: ['Eldar Garamov', 'Widow’s Notch Sealfort', 'Pillar P-116', 'Chronicle of Fallen Names', 'Ser Aldwin Crowe', 'Ser Oswin Fletcher', 'Ser Kael Draven', 'Dame Seraphine Ashford', 'Captain Torren Reed', 'Mistress Elowen', 'Ser Brynn Calder', 'Master Odran Voss', 'Mortuus', 'Vargan', 'Nightfall'],
    locations: ['Widow’s Notch Track', 'Widow’s Notch Sealfort', 'Crowglass', 'Widow’s Wall', 'Blackthorne Infirmary'],
    storyCards: [1, 2, 10],
    paragraphs: [
      'Mastery makes you harder to kill. It does not turn iron into air.',
      'The Black Banner’s legend was not born in a parade ground. It was hammered into truth in the choking fog of Widow’s Notch when Eldar was twenty-four.',
      'The condemned nineteen-kilometre Widow’s Notch Track had been legally sealed for generations, guarded at its narrow rock throat by Widow’s Notch Sealfort where Pillar P-116 overlooked the sheer drop of Widow’s Wall. Late in a wet autumn, an urgent horn-sequence stammered down from Widow’s Wall Tower before cutting off mid-note.',
      'Eldar did not wait for a second message. Within the hour, two field companies of the Black Banner were saddled and moving west along the Crowglass approaches—Eldar riding at the head astride Mortuus in dark-steel barding, Vargan loping silently ahead through the wet ferns with Captain Torren Reed’s advance scouts. Toğrul rode separately in Eldar’s immediate household detail as the sovereign’s personal champion. He was twenty, trained for close assault, and remained outside the Banner’s sworn establishment and chain of command.',
      'They reached the upper scree two hours after midnight to find the Sealfort’s outer timber gate splintered inward and an armed force of silent, disciplined fighters pushing up the narrow stone stair toward the frontier register room, where a trapped patrol of fourteen Domain Wardens held the inner archway with broken pikes.',
      'Whoever the attackers were, they were not mountain brigands. They moved by muted horn-clicks rather than shouts. Their plate was dark and stripped of heraldry. They ignored the strongbox in the gatehouse completely, driving straight for the iron-bound survey chests and the upper signal room.',
      '“Dismount!” Eldar ordered cleanly, swinging down from Mortuus as Ser Aldwin Crowe formed the infantry shield-wedge behind him and Ser Oswin Fletcher’s archers seized the high slate ledge to their right. “Kael—left flank along the parapet! Seraphine—clear the rear cistern so they cannot fire the timber roof! Pull those Wardens out alive!” He turned to Toğrul. “The inner arch is your ground. Keep the Wardens moving. Do not pursue beyond the stair.” The instruction was a bounded household assignment, not a transfer of command to Kael or an enrolment in the Banner.',
      'The next nine hours were a grinding hell of wet stone, iron sparks, and freezing mist.',
      'At the stair junction below the register room, six attackers peeled away from the wider assault and tried to cut across the Wardens’ evacuation path. Kael left the parapet long enough to block their upper angle; Toğrul held the lower step with his polehammer. The stair was too narrow for the six to bring their numbers fully to bear. Kael stopped one from circling behind Toğrul, while Toğrul kept the others from reaching the inner arch. Neither chased them when they broke contact. They held until the last of the fourteen Wardens had passed.',
      'In the narrow throat of the stair, numbers meant less than balance and nerve. Eldar stepped directly into the breach before the broken barbican, Nightfall sweeping in tight, brutal arcs that shattered spear-shafts and drove hardened veteran attackers backward step by bloody step. Even fighting uphill in slick mud, his control was terrifying—not wild fury, but lethal economy, turning an enemy’s own momentum into the stone wall beside him before his blade finished the stroke.',
      'Then, as dawn turned the fog the colour of wet ash, a concealed crossbowman wedged behind a collapsed parapet let fly from thirty paces. The heavy steel bodkin punched cleanly through the articulated shoulder-lames on Eldar’s right side, biting deep into muscle and jarring his arm numb.',
      'A lesser man would have dropped his greatsword. Eldar shifted his stance half a pace, snapped the wooden shaft off short with his left gauntlet so it would not foul his elbow, shifted to his blacksteel arming sword in his left hand, and held the stair-lip until the last wounded Warden and the sealed frontier register cleared the rear postern.',
      'When the Banner’s flanking wedge finally closed around the upper yard, a single crisp double-note sounded from the ridge above. Without panic, without leaving a single wounded man behind to be questioned, the dark-armoured intruders broke contact and vanished backward down the fogbound scree of the condemned track.',
      'No banner was recovered. No dead attacker bore a royal stamp or an imperial tattoo. Odran Voss’s field notes indexed two field commanders only by the operational aliases “Veyr” and “Salk”; their legal identities, faction, sponsor and wider affiliation could not be verified. Whether the force had been paid by a hostile southern faction, represented deniable scouts probing the Closed Frontier, or echoed Vhalzareth’s Severed Legions testing old pre-Compact routes remained disputed. The ancient Severed Legions were a possible historical explanation, not an established identification and not the modern Ashen Empire.',
      'The cost, however, was written in undeniable ink: eleven sworn members of the Black Banner dead, twenty-two wounded, and Eldar himself laid flat on a canvas cot in Blackthorne’s infirmary while Mistress Elowen drew splintered iron out of his right shoulder with steady, unforgiving hands.',
      '“Hold still,” Elowen snapped as Eldar’s jaw tightened without a sound. “You are twenty-four, seven feet five, and every swordmaster from Rimegard to Tiravel already speaks your name carefully—and a cheap piece of iron still nearly took your arm off because you stood on a staircase doing the work of three shieldmen. Look at that scar when it heals, Eldar Garamov. Let it remind you that skill does not make a man immortal.”',
      'Eldar looked up at the smoked ceiling beams, sweat cold on his brow, and thought of the eleven names Ser Brynn Calder was carving into the Chronicle of Fallen Names that afternoon.',
      '“I will remember,” he said quietly.','Kael found Toğrul later in the infirmary passage. The younger man stood with his damaged gauntlet resting against the wall, his face unchanged. Kael’s expression remained flat.','“You held the stair.”','“It was my ground,” Toğrul answered.','“I will remember that.”','It was not yet brotherhood. It was the first fact each man kept about the other.'
    ]
  },
  {
    id: 'ch_11',
    number: 11,
    numeral: 'CHAPTER XI',
    partId: 'part_3',
    title: 'White, Red, and the Unbent Lion',
    epigraph: 'An oath that commands a knight to swear white was red is not loyalty—it is a leash.',
    entities: ['Battle of Three Lanterns', 'Ser Garrick Vane', 'The Unbent Lion', 'King Aldric III', 'Duke Roderic Vael', 'Lord Paramount Cedric Ashbourne', 'Princess Isolde Valemont', 'Prince Edric Aldricson', 'Queen Dowager Elenora', 'High Justiciar Edwyn Marr', 'Marcher League', 'Marquess Valric Thornwall', 'Voivode Dragomir Vuković', 'Veiled Court'],
    locations: ['Valedorn', 'Blackfen', 'Three Lanterns'],
    storyCards: [4, 6, 7],
    paragraphs: [
      'An oath that commands a knight to swear white was red is not loyalty—it is a leash.',
      'Far south of the Blackfrost Mountains, while House Garamov was burying its dead from Widow’s Notch, Valedorn fought a far uglier battle—one that fractured trust inside the High Capital long before King Aldric III ever fell ill.',
      'It entered the chronicles as the Battle of Three Lanterns. Eldar Garamov was nowhere near it; Blackthorne’s banners remained three hundred leagues to the north. The fight belonged entirely to Valedorn’s southern border army—a night operation intended to trap a restless coalition of marcher raiders and paid lances choking the approaches below Blackfen.',
      'King Aldric III, already showing the first stiff-jointed fatigue of advancing years, remained in Valedorn while his senior lords took the field—among them Duke Roderic Vael, hardened by decades on contested frontiers, and proud western captains loyal to Lord Paramount Cedric Ashbourne’s network.',
      'The night assault depended upon three hooded brass lanterns hoisted atop separate rain-slicked ridges: amber to hold the sunken ford, white to push the royal centre forward, and red to swing the heavy flanking cavalry across the marsh-ditch.',
      'In the cold drizzle an hour past midnight, disaster struck through fog and hubris. Half the surviving veterans swore afterward that the central command ridge hoisted red twenty minutes before the western flank cleared the sunken road; others whispered darkly that a senior noble ordered the signals altered to save his own household lances from a mud-trap, knowingly leaving two allied companies of border footmen isolated in the dark to absorb the enemy’s counter-charge.',
      'By sunrise, the raiders had slipped clean through the gap, three hundred Valedorn soldiers lay face-down in the flooded wheel-ruts, and a hastily drafted official report reached Valedorn praising senior command for “preserving the main royal host from catastrophic encirclement.”',
      'Two weeks later, inside a vaulted marble inquiry chamber of Valedorn’s High Palace, a royal clerk read that sanitised account aloud before a gallery where Princess Isolde Valemont sat cool and watchful beside her father’s ministers, and young Prince Edric sat tense beside his mother, Queen Dowager Elenora. One by one, surviving captains were called forward to swear an oath attesting that all orders had been lawful and no company had been abandoned.',
      'Seven captains stepped up, looked at the patronage sitting in the gallery, and signed.',
      'The eighth was Ser Garrick Vane—a disciplined, broad-shouldered Valedorn knight whose crimson Lion surcoat still bore dark iron-stains from pulling wounded men out of the ditch.',
      'Garrick looked down at the wet quill offered by the clerk, read the parchment sentence by sentence, and set the quill gently back in its pewter stand.',
      '“I will swear loyalty to the lawful Crown of Valedorn until my heart stops,” Garrick said, his clear voice carrying into every quiet corner of the hall. “I will not swear before God and this court that the centre lantern burned white when three hundred dead men beneath the rain saw it burn red. If the Crown requires lies to protect its generals, then the Crown is already rotting from the inside.”',
      'A cold hush fell over the gallery. Duke Roderic Vael’s jaw clenched hard as granite; Princess Isolde did not blink, filing Garrick’s face carefully away in her memory; High Justiciar Edwyn Marr inclined his grey head a single measured inch.',
      'They stripped Garrick Vane of his border command before sundown, intending to break him. Instead, ordinary soldiers and honest knights across the kingdom gave him a title that outshone half the dukedoms of the realm: the Knight Who Refused to Kneel—the Unbent Lion.',
      'And outside the capital, the rot spread quietly in two directions. Along the neglected northern and river frontiers, hardened border lords—Marquess Valric Thornwall, Voivode Dragomir Vuković, and wary local barons—met behind shuttered windows and signed the Marcher League’s Mutual Defence Compact, swearing that if Valedorn would strip their levies and abandon their men in the mud, they would guard their own passes and crossings on their own terms.',
      'And in the candlelit back parlours of merchant houses and noble townhouses, the compartmentalized web known only in whispers as the Veiled Court began buying disaffected clerks, resentful younger cousins, and forged debt-ledgers—quietly preparing for the day a weakened Lion would finally fall from the High Throne.'
    ]
  },
  {
    id: 'ch_11a',
    number: 11.5,
    numeral: 'INTERLUDE XI-A',
    partId: 'part_3',
    title: 'The Red Thaw of Frostgate',
    epigraph: 'A king may command an army; he cannot command a lawful boundary to forget its measure.',
    entities: ['The Red Thaw of Frostgate', 'The War of the Broken Compact', 'Eldar Garamov', 'King Arveth II, the deposed former King of Garam', 'King Rovan III', 'Cedric Ravenshield', 'Ser Kael Draven', 'Toğrul Garamov', 'Torren Reed', 'Harlan Wycliffe', 'Korvin Varga', 'The Black Warrant', 'The Black Banner', 'The Deep Reach', 'The Whitebarrow Proceedings'],
    locations: ['Frostgate Watershed', 'Frostgate Citadel', 'Whitebarrow', 'Gatewatch', 'Wolf’s Saddle', 'Frostgate Outer Hall', 'Rimegard'],
    storyCards: [1, 2],
    paragraphs: [
      'A year after Widow’s Notch, Eldar Garamov was twenty-five when a former King of Garam attempted to turn a survey dispute into an occupation. The invader was King Arveth II, predecessor of Rovan III, who led a 14,000-person coalition of allied Lesser Crown contingents and contracted formations. He was no longer the reigning sovereign; Rovan III had already ruled since before Eldar’s age-twenty meeting. His personal name and the date or circumstances of the succession remain unspecified. It was not Garam’s Imperial Army, and the campaign did not create another mapped empire.',
      'The first demand reached Frostgate Outer Hall under seal. It sought entry for royal assessors, temporary military protection of disputed mineral approaches, and control of extraction while the claim was reviewed. Eldar refused entry without an express writ and ordered the claim compared against the three authenticated copies of the Great Garamov Survey. Before that examination could settle the matter, the former King’s vanguard crossed the closed frontier.',
      'At Whitebarrow and Gatewatch, the vanguard took stores, burned houses and murdered civilians, including women and children. Whitebarrow’s communal winter granary was deliberately destroyed. No reliable civilian casualty total was produced, and none is invented by the chronicle. Eldar heard the survivors, protected their testimony and preserved the recovered orders and survey papers as separate evidence.',
      'Eldar invoked the Black Warrant as the sovereign execution order against the designated invading force. Its no-quarter maxim applied to armed formations that continued to fight inside the Domain; civilians and unrelated noncombatants were not targets. The coalition would receive a clear opportunity to lay down its weapons. Those who surrendered were disarmed, recorded and placed in custody rather than attacked after surrender.',
      'The foreign host was organized as a 4,500-person vanguard, a 5,500-person supporting host and a 4,000-person rear/logistics formation. The Domain deployed 650 sworn Bannermen within the existing 72-hour readiness ceiling. This was a readiness slice of the established 1,000 sworn, not an enlargement of the Banner. Four hundred Domain defenders comprised 270 Wardens and boundary personnel plus 130 existing fort-garrison personnel.',
      'Eldar retained supreme command. Cedric Ravenshield remained second-in-command and held the principal defensive line. Ser Kael Draven retained his assault-command role and struck the exposed forward command position. Captain Torren Reed supplied verified reports on the vanguard, the separated supporting host, usable routes and the approaching storm. Their work made the army’s actual capacity visible instead of treating every line on an enemy map as a usable road.',
      'Harlan Wycliffe refused an indiscriminate destruction of the Domain’s stores. He distinguished household grain and seed from exposed military caches, moved what could safely be moved and denied only what could not be protected. His accounts separated emergency military spending, civilian provisions, destroyed stores and later restitution. He understood that a victory that consumed the next harvest would leave the Domain defeated by winter.',
      'Korvin Varga’s contribution came from the external Deep Reach network. Its survey was incomplete and it had no registered entrance inside the Domain. Korvin verified which external underworks and transfer passages the foreign supply officers were relying upon, then denied only confirmed routes within the network’s authority. The Frost-Ledger Closure interrupted an assumed supply connection; it did not create an underground army, open a tunnel beneath Frostgate or give Korvin command of Banner soldiers.',
      'During the assault, Toğrul Garamov was twenty-one and served only as Eldar’s personal household champion. He held a stair approach long enough for wounded Bannermen to be carried away, then obeyed Eldar’s order to withdraw. He was not a sworn Bannerman, did not command a company and was excluded from every force and casualty total.',
      'The invading force could not concentrate its numbers in the restricted approaches. A three-day northern storm worsened the separation between its forward and supporting formations. Cedric preserved the defensive line; Kael broke the forward command’s cohesion; Torren’s reports kept the Domain from committing blindly to a false route; Harlan protected the supplies needed to survive; and Korvin’s verified route denial made the invader’s logistics less reliable.',
      'The former King attempted to withdraw with his household knights. Eldar offered him the chance to surrender and answer for Whitebarrow and Gatewatch. The former King refused, remained armed and attacked. Eldar defeated and killed him in single combat. The event was not an execution of a prisoner. The surviving witnesses recorded Eldar’s words: “You burned the Compact at Whitebarrow. Now answer the Warrant.”',
      'The provisional theatre return estimates 5,200 invading-coalition dead and 8,800 surrendered, reconciling to the original 14,000. Of 650 mobilized Bannermen, 34 are provisionally recorded killed and 71 wounded, with 545 not entered as killed or wounded in this estimate. Of 400 Domain defenders, 48 are provisionally recorded killed and 352 are not recorded killed; their wounded total remains unverified. These are campaign-wide operational estimates, not a completed named-roll audit or casualties from one gorge. No exact civilian death count or separate enemy-wounded total is established.',
      'King Rovan III was already King of Garam and did not order the invasion. Garam’s Imperial Army contained the foreign threat on the Garam side of the frontier and protected ordinary imperial territory; no Garam unit entered the Domain without Eldar’s express permission. Rovan condemned the invasion and reaffirmed the existing Garamov Compact. His proclamation did not create or amend it.',
      'Restitution for Whitebarrow and Gatewatch was to be assessed against the surviving administrations of the participating allied Lesser Crown contingents, separately from Domain taxation and mineral revenue; it did not come from Rovan’s Garam treasury. The Whitebarrow Proceedings distinguished the responsibility of the invading command from individual guilt among ordinary soldiers. Whitebarrow was rebuilt in stages; Gatewatch restored its watches; Frostgate’s gateworks were repaired and maintained; and the Chronicle of Fallen Names preserved the dead.',
      'Seven years later, Rovan remained King at Rimegard and the Domain remained a protected sovereign jurisdiction. The armed peace on Campaign Day 1 did not rest on a new royal concession or an invented succession. It rested on the same Compact, the memory of the invasion, and the cost both authorities understood.'
    ]
  },
  {
    id: 'ch_12',
    number: 12,
    numeral: 'CHAPTER XII',
    partId: 'part_4',
    title: 'The Bridge Over the Glory',
    epigraph: 'Winter kills more households with damp grain and broken timber than any enemy sword.',
    entities: ['Elira Garamov', 'Mistress Isolde Fenwick', 'Mistress Elowen', 'Lady Serella Garamov', 'Mistress Ysabet Marlowe', 'Lord Hugh Fenmere', 'Greybridge Supply Operation', 'Master Edric Stoneward', 'Ser Kael Draven', 'Harlan Wycliffe', 'Master Odran Voss', 'Marshal Severan Korr'],
    locations: ['Grimwater Basin', 'Blackthorne Keep', 'Blackthorne Ward', 'Garamov Family Vault', 'Blackthorne Infirmary', 'Black Salt Hollow', 'Whitebarrow', 'Coldmere', 'Greybridge', 'Greybridge Road', 'Ironvein', 'Slateford', 'Aurevannis'],
    storyCards: [1, 2, 5],
    paragraphs: [
      'Winter kills more households with damp grain and broken timber than any enemy sword.',
      'When Eldar Garamov was twenty-seven, the enemy that broke through Blackthorne Keep’s walls carried no steel and sounded no horn.',
      'It arrived as a slow, dry autumn fever that settled deep into Elira Garamov’s chest after she spent three damp days inspecting flood-damaged cellar granaries down in Grimwater Basin. There was no whispered poison, no assassin’s phial slipped past Castellan Garran Holt’s gate-locks—only cold river mist, sixty years of unsparing service, and a lung-sickness that neither Mistress Elowen’s boiled willow-bark nor House physician Mistress Isolde Fenwick’s careful poultices could turn back.',
      'For twelve years Elira remained within the Bitterglass custody network directed by Lord Marshal Bastian Harrow. She did not spend those years waiting passively. Drawing on her field medical and supply-records experience, she kept a concealed Field Names Ledger: names of prisoners and missing soldiers, last verified locations, custody transfers and confiscated holdings. Some entries were direct observations; others were copied from damaged receipts or passed to her by other prisoners. She marked uncertainty where she could. The surviving leaves would later be fragmentary and would require corroboration before a court could rely on them.

After resistance agents came close to establishing her location, Harrow ordered another transfer. Remaining Arveth loyalists killed Elira during that transfer when Eldar was twenty-seven. Eldar’s attempt to reach her failed. A private request for help went unanswered; the recipient remained unidentified, and silence alone did not establish betrayal or motive. The recovered Field Names leaves later reached the restored administration as leads for investigation, not as a complete or self-authenticating archive.

When confirmation of her death reached Blackthorne, Eldar did not make a spectacle of grief before the household. He had the fragmentary Field Names leaves secured under evidence protocol, then asked Serella to preserve each copy and mark every uncertain entry before an inquiry could begin.

Open every bin in the Winter Reserve Granaries,” Eldar told them, his steel-blue eyes red-rimmed yet clear as winter glass. “Audit Blackthorn Infirmary’s herb-chests, check the salt allotments from Black Salt Hollow, and verify every village storehouse from Whitebarrow to Coldmere. From this season forward, no reeve in this Domain will ever conceal a shortfall out of fear of my temper—and no family will die because an account looked neat on parchment.”',
      'Ysabet Marlowe—sharp-minded, mercantile-born, impossible to intimidate—studied his face for a quiet heartbeat and inclined her head. “It will cost four thousand silver marks from the reserve to seal the damp roofs in Grimwater and replace spoiled rye, my lord.”',
      '“Spend five thousand if it takes five,” Eldar said calmly. “Gold in a vault does not heat an infirmary.”',
      'One year later, at twenty-eight, that hard-won discipline was tested in mud and blood at Greybridge.',
      'The western approach across Greybridge Stone Bridge was the Domain’s lifeline for autumn timber, livestock, and vital imported grain—the thirty-five to forty-five percent of the Domain’s annual five-thousand-eight-hundred-to-six-thousand-eight-hundred-tonne staple demand that short mountain summers could never grow alone. In late autumn, paid saboteurs—men Master Odran Voss later traced through three layers of merchant intermediaries to southern commercial speculators hoping to squeeze the north’s winter markets—torched the southern timber bridge-apron at dusk and ambushed a supply convoy retreating down the Greybridge Road.',
      'Eldar rode out immediately with Banner escorts and engineers under Master Edric Stoneward. Toğrul rode in the sovereign’s immediate household detail as Eldar’s personal champion; he was neither a Banner escort nor counted in its establishment. When they reached the mist-hung riverbank, flames still licked across the shattered western trestle while dark shapes faded back into the wooded gorges beyond the crossing.',
      'Ser Kael Draven swung down beside Eldar, his battle-axe already out of its loop, his expression flat beneath the rain. “Give me sixty riders, Eldar! Teren Vask and Miraq Dorr are still ahead of the main body. We can catch them in the timber gorge before moonset and bring them back for judgment!”',
      'Eldar did not look at the treeline. He looked down at the rushing meltwater chewing at the exposed stone piers, then glanced back at Harlan Wycliffe’s grain tally. Near the repair line, five of the existing thirty saboteurs, led by Teren Vask and Miraq Dorr, tried to reach Stoneward’s workers before the shields were in place. Eldar gave Toğrul one narrow instruction: keep the western approach clear and do not pursue beyond the bank. Kael took the opposite side of the approach. The two men used the bridgework and shield cover to drive the five away from the repair crew; when they withdrew into the gorge, neither man followed. Toğrul did not take orders from Kael, and Kael did not treat the household champion as one of his Banner files.',
      '“If we chase thirty paid raiders into wooded gorges tonight, we may kill half of them by midnight,” Eldar said evenly. “And while we hunt shadows in the dark, the meltwater takes the eastern pier—and by mid-December five thousand people in Grimwater and Ironvein go onto half-rations because the autumn wagons missed the pass before snow-lock.”',
      'He turned cleanly to Master Edric Stoneward. “We hold both banks under shield-cover. We rebuild the approaches tonight. No rider leaves this bridge until the grain carts roll.”',
      'For four gruelling days, Black Banner infantry stood locked behind tall iron-rimmed shields absorbing sporadic harassing bow-fire from the far ridges while Stoneward’s engineers, Slateford masons, and local bridge-crews hauled dressed stone and green pine beams into the freezing current. On the third afternoon, a wet timber support slipped off its sling; Eldar lunged forward to haul a pinned sapper clear and took the full blunt hammer of the falling beam across his left side, cracking three ribs with an audible snap. He spat blood into the mud, forced himself upright with a hand braced against the parapet, and refused to yield the bank until the final oak decking-bolt hammered home.',
      'Four escort and repair personnel lay dead beneath oilcloth shrouds when the first loaded grain wagons finally rumbled safely across Greybridge; nine more were carried back to Mistress Elowen’s litters. The raiders vanished empty-handed into the autumn rains. And thirty-one thousand six hundred residents of the Garamov Domain ate full rations through the seven-month winter.',
      'Master Odran Voss’s later audit preserved the three merchant intermediaries and southern commercial speculators as the operation’s immediate clients. A separate escrow counterfoil used the blank-wax protocol found in papers tied to the Veiled Court and Master Severic Nhal. That proved a brokerage link in the payment route; it did not prove Vask or Dorr were initiated members of the Court, Nhal had stood among the thirty saboteurs, or that he personally ordered the torching.','Three weeks later, in Aurevannis, a quiet intelligence summary of the Greybridge Supply Operation reached the desk of Marshal Severan Korr. The austere Ashen commander read the dry dispatch twice, dipped his steel nib into charcoal ink, and wrote a single spare sentence in the margin:',
      'He chose the bridge over the glory. Watch him carefully.',
      'In the following winter, at twenty-nine, seven hired blades working for the Veiled Court under Master Severic Nhal reached the lower Frostgate Citadel High Beacon. Their objective was to disable the warning sequence and compromise the frontier signal record, not occupy the citadel. A damaged counterweight trapped twelve wounded beacon-workers, wardens and couriers behind the lower gate. Eldar gave Toğrul a bounded household assignment: hold the gate clear with Kael until the twelve crossed. Toğrul took a deep, bleeding thigh wound; Kael was cut across the forearm. Kael reached safety first, turned back and helped Toğrul out. The beacon was restored before the next watch and the twelve wounded were treated; no Banner casualty total was added.',
      'At Blackthorne Infirmary, Kael was released from immediate treatment first but waited outside Toğrul’s room. He told Mistress Elowen that the second dressing was wet through and the injured leg was not bearing weight evenly. Toğrul told him to have his own forearm checked again. Neither mistook the absence of pain for the absence of injury.',
      'At Blackfang Ridge, eight route specialists under a sealed field warrant bearing Duke Roderic Vael’s signet ambushed three supply wagons. The warrant identified Ducal House Vael’s command office; this was a contracted action, not a deployment of the full 5,500 veterans. When the lead axle failed, Toğrul kept the horses from bolting while Kael held the narrow timber service span. Toğrul remained behind to free the traces. Kael crossed back from the safe side and covered his withdrawal. Two serviceable wagons and their drivers escaped; the damaged axle and one load required recovery.',
      'At thirty, nine Veiled Court hired blades tried to seize a sealed courier packet on the upper Frostgate switchback. Kael chose the upper turn to protect a medical litter but missed a cutback path; a blade wounded his lower leg. Toğrul abandoned his polehammer in the snow and supported him behind the next stone turn. Kael’s after-action report named his route decision and accepted responsibility rather than allowing Toğrul or the rear party to be blamed. The weapon was recovered by the returning patrol.',
      'At Rill Ford, Kharven Sorn—the already-named commander from the Siege of Frostwall—returned with six armed followers and held a medical attendant and two wounded Domain Wardens. His force remained unaffiliated. Toğrul disarmed Sorn but kept him alive because Sorn alone knew where the attendant had been moved. Kael recovered the two Wardens and the attendant; Sorn was transferred to Eldar’s lawful custody. His later fate remained open.',
      'Three undated pair memories were kept outside the age-anchored sequence. During the Forty-League Winter March, the established 1,200 infantry and baggage trains crossed Crest of Night in seven days of blizzard without frozen casualties; Toğrul travelled with Eldar’s household detail while Kael served his vanguard role. At the Frostgate Outer Hall parley, the 10,000-strong coalition was publicly led by Duke Roderic Vael and its identified organised core was Ducal House Vael’s 5,500 veterans; Kael was one of twelve Banner guards and Toğrul stood separately as household champion. At Widow’s Wall, a five-person Ashen border reconnaissance detachment attributed by recovered cipher to Marshal Severan Korr’s northern command attacked a lower relay; Korr was not present. Kael kept the mechanism working while Toğrul held the stair, and waited for the actual relief watch to complete the handover. Eldar’s forty-eight-hour watch remains his own feat.',
      'At a later supervised training bout at Blackthorne Keep, Kael stopped when Toğrul shifted weight away from the healing thigh. Toğrul said it could carry him; Hadrik Stonehand ended the round and ordered another inspection. Kael had no command authority over Toğrul. Their shared history does not transfer either man’s office.'
    ]
  },
  {
    id: 'ch_13',
    number: 13,
    numeral: 'CHAPTER XIII',
    partId: 'part_4',
    title: 'The Rose Against the Black Stone',
    epigraph: 'Strength that can never set its armour down eventually breaks the hearth it swore to protect.',
    entities: ['Eldar Garamov', 'Grand Duchess Aliya Jamiyeva', 'Lady Serella Garamov', 'Mistress Ysabet Marlowe', 'Lord Alistair Penrose', 'Captain-General Cedric Ravenshield', 'Standing Regency Writ', 'Command Continuity Charter', 'Lord Cassian Garamov', 'Master Severic Nhal', 'Veiled Court', 'Master Odran Voss', 'Lord Lucien Veyne', 'Vargan'],
    locations: ['Blackthorne Keep', 'Aliya’s Rose Garden', 'Graveglass Quarry', 'Frostgate', 'Valedorn', 'Aurevannis'],
    storyCards: [1, 2, 4, 6],
    paragraphs: [
      'Strength that can never set its armour down eventually breaks the hearth it swore to protect.',
      'Three winters after Greybridge, when Eldar was thirty-one, Blackthorne Keep received a presence that neither iron gates nor survey pillars could have anticipated.',
      'Those across the seven empires who knew Eldar Garamov only as the Black Warrant—the towering silhouette in blackened plate whose name made border captains check their pickets twice—had expected a cold dynastic treaty-marriage: some sharp-eyed northern heiress bringing fortresses, lances, and political leverage as her dowry.',
      'Instead, Eldar married Aliya Jamiyeva.',
      'She kept her own name, and she entered the austere dark-stone halls of Blackthorne Keep without pretending to be a soldier and without permitting a single steward or councilman to treat her as an ornament. With long blonde hair, crystal-blue eyes, and a calm, graceful bearing that carried effortless warmth without a trace of weakness, Aliya saw straight through the legend to the mortal man beneath it—a man who carried too much alone, slept too little, and hid every grief behind iron composure.',
      'Within her first spring at the Keep, she claimed a sheltered southern courtyard tucked out of the cutting north wind and coaxed hardy northern roses to take root against the black Graveglass stone. Before autumn, every guard and servant in the castle called it Aliya’s Rose Garden. Yet her hand reached far beyond flowers: she sat regularly with Lady Serella and Mistress Ysabet over infirmary inventories, charitable petitions from the twelve hamlets, and household correspondence, offering honest counsel that neither flattered Eldar nor shrank from disagreeing with him when she thought his pride was clouding his judgment.',
      'Serella, fiercely protective of her younger brother and wary of every outsider who approached House Garamov, observed Aliya closely for two moons—and slowly thawed into genuine warmth, recognizing a woman who loved Eldar without ever trying to own him or blind him.',
      'One late evening in their private chambers, with autumn sleet ticking lightly against the leaded glass and the huge black wolf Vargan curled like a scarred shadow across the hearth-stones, Eldar sat unarmoured in a dark wool tunic reading three separate dispatches from Master Odran Voss’s Valedorn correspondents. Every line told the same grim story: King Aldric III’s lungs were failing, and the great houses were already sharpening their knives beneath velvet cloaks.',
      'Aliya set a warm mug of spiced cider beside his elbow—not breaking his thought, merely waiting with quiet patience until he set the last parchment down and rubbed the bridge of his nose.',
      '“You have turned that same page over three times since the bell,” she observed gently, stepping behind his chair and resting warm hands on his shoulders, her fingers brushing lightly over the old Widow’s Notch scar beneath the wool. “Is it the King’s health—or what the Electors will demand the morning he dies?”',
      '“Both,” Eldar murmured, leaning back a fraction into her touch—an unguarded easing of tension no general on the continent had ever seen. “Aldric kept five rival claims and seven empires balanced on one worn-out rope for thirty years. When his hand drops, Isolde holds the palace, Edric holds the bloodline, Roderic Vael holds veteran spears, Maerwynn Solmere holds ancient charters, and Darius Varkhan holds fifty thousand soldiers waiting for an excuse to call our chaos an invitation.”',
      '“And what does Eldar Garamov hold?” Aliya asked softly, coming around to sit beside him where her crystal-blue eyes could hold his steel-blue gaze squarely.',
      'He looked into the hearth-fire for a long, measured breath. “Five hundred and sixty-five kilometres of winter stone. One thousand sworn brothers who trust me not to sell their lives for another man’s throne. Thirty-one thousand people who need grain before snow seals Frostgate. And a wife who deserves a husband, not a statue in black steel.”',
      'Aliya smiled—tender, quietly amused, yet unyielding. “Then do not try to carry the entire continent in silence until the weight turns you cold even toward the people who love you, Eldar. Let Cedric hold his half of the army. Let Serella guard the registers. Let me carry this household when the road calls you out. You are not weak because you share a burden.”',
      'Eldar lifted her hand and pressed his lips briefly against her knuckles, the stern lines at the corners of his eyes softening into rare, unvarnished devotion. “You are the only soul in Blackthorne who tells me I am stubborn without first asking Lord Lucien to soften the wording.”',
      '“Serella waits until the tea cools,” Aliya answered lightly. “I prefer to say it while it is still warm.”',
      'Not long afterward, Eldar summoned his Chancellor, Lord Alistair Penrose, along with Lady Serella and Captain-General Cedric Ravenshield, and placed his seal upon the Standing Regency Writ. Should Eldar ever be confirmed incapacitated, imprisoned, or away and unreachable for fourteen consecutive days, Aliya would hold lawful civil regency to keep courts, accounts, winter stores, and routine diplomacy functioning—without ever merging civil regency with sovereignty or transferring command of the Black Banner, whose separate temporary defensive custody belonged strictly to Cedric under the Command Continuity Charter. Even in his happiest year, Eldar built laws meant to outlast his own breath.',
      'Yet not every corridor in Blackthorne Keep stayed as clean as its high chambers.',
      'Down in the quiet stone galleries beneath the library, Eldar’s cousin Lord Cassian Garamov stood beside a narrow lancet window folding a thin slip of cream-coloured paper into his sleeve. Over the past two seasons, discreet letters delivered via trusted merchant-factors had arrived from a mild-mannered, endlessly courteous intermediary named Master Severic Nhal—an agent whose true masters inside the Veiled Court remained hidden behind three layers of cut-outs.',
      'Nhal never once whispered the ugly word treason. He spoke with grave, sympathetic concern for House Garamov’s survival. He reminded Cassian how fiercely southern kings resented Eldar’s closed frontier and independent army; he asked gently what would happen to the Garamov bloodline if Eldar’s uncompromising pride dragged Blackthorne into a hopeless war against Aurevannis or Valedorn. All Nhal requested were harmless schedules, household moods, grain-import timings—just enough quiet foresight, he promised, so influential friends in Valedorn could shield House Garamov when the storm broke.',
      'Cassian stood alone in the chill shadow, pressing his thumb against the unmarked wax seal, telling himself for the hundredth time that he was saving his family from his cousin’s stubbornness—and refusing to look at how cleanly the Veiled Court had already slipped a silk noose around his wrist.'
    ]
  },
  {
    id: 'ch_14',
    number: 14,
    numeral: 'CHAPTER XIV',
    partId: 'part_4',
    title: 'Broken Banks and Empty Bins',
    epigraph: 'A starving crowd does not ask which claimant holds the older genealogy. It asks who locked the granary door.',
    entities: ['Great Flood of the River Marches', 'Voivode Dragomir Vuković', 'Winter of Broken Granaries', 'Countess Elsbeth of Goldmere', 'Baroness Mirelle Ashcombe', 'Veyra Sorn', 'People’s Rising', 'Prince Tomas Veyr', 'Magister Lysa Quill', 'Master Odran Voss', 'Lord Lucien Veyne', 'Vhalzareth’s Keep'],
    locations: ['River Marches', 'Valedorn', 'Goldmere', 'Blackfen', 'Moat Ashcombe', 'Ironvale', 'Blackthorne Keep', 'Vhalzareth’s Keep'],
    storyCards: [5, 6, 7, 9],
    paragraphs: [
      'A starving crowd does not ask which claimant holds the older genealogy. It asks who locked the granary door.',
      'In the final seasons before King Aldric III’s last autumn, weather and politics locked arms across the southern and eastern borderlands, stripping every crown of its margin for error.',
      'First came the Great Flood of the River Marches. Three weeks of relentless grey rain drowned the upper watersheds until tributary banks gave way overnight. Swollen brown water tore timber spans off their stone piers, drowned root-cellars, swept merchant barges into flooded orchards, and severed the patrol roads linking frontier garrisons.',
      'In the thick of the wreckage stood Voivode Dragomir Vuković—mid-forties, dark hair streaked with early grey, boots caked to the calf in river-silt. For eighteen straight days he commandeered skiffs, directed emergency embankment gangs, distributed relief grain from his own garrison stores, and cursed neighbouring barons who stood on dry hills arguing over which jurisdiction owed repair silver. No sorcery caused the flood, and no faction escaped its bill; when the waters finally receded, Dragomir’s granaries sat half-empty and his frontier watchposts stood dangerously exposed.',
      'Before the wet timber could even dry, the Winter of Broken Granaries struck.',
      'A blighted harvest across the central valleys collided with wrecked transport bridges, panicked military requisitions from rival lords bracing for succession war, and dark rumours of private grain-hoarding by speculative merchant rings. Bread prices doubled in Valedorn’s lower wards, then tripled. Displaced rural families bundled children onto handcarts and trudged through freezing mud toward walled towns whose gate-captains turned them back for want of rations.',
      'In Goldmere—the rich agricultural belt whose weighhouses and silos fed half the Valedorn Crownlands—Countess Elsbeth stood before her guarded grain-ledgers with tight, sleepless composure. As one of the Seven Electors, she was bombarded daily by competing sealed writs: Queen Isolde’s stewards demanding grain for the capital’s barracks, Duke Roderic Vael’s quartermasters offering hard silver for priority wagon-trains, and her own village reeves warning that releasing another thousand sacks would leave her estates without spring seed.',
      '“Tell Valedorn’s clerks that Goldmere grows wheat, not miracles,” Elsbeth told her factor crisply. “Every measure leaves on audited scales, under paid escort, and not one bushel leaves until my own tenants’ winter bins are locked.”',
      'West of Goldmere, where the raised stone causeway cut through the black peat bogs of Blackfen, Baroness Mirelle Ashcombe stood atop the Twin Basalt Watchtowers of Moat Ashcombe watching fog drift past the Grand Sounding-Post. Her barony was small and could field no continental army, yet every heavy wagon moving along the Ashen Southern Supply Road between Ironvale’s foundries and Goldmere’s wheat-fields had to cross her bridge and pay at her toll bar.',
      '“Double the watch on the portcullis and keep the sounding-horn dry,” Mirelle instructed her captain, her practical eyes narrowing toward the south. “When great lords grow hungry, small baronies are the first dish they try to eat.”',
      'Out of those locked granaries and burned-out rural parishes rose a voice that neither Electors nor generals could silence.',
      'Veyra Sorn had emerged from a devastated border district where royal tax-collectors stripped seed-barley from cottages whose roofs had already collapsed in the flood. Lean, fierce-eyed, possessed of an urgent, biting eloquence that cut effortlessly across noisy market squares, she organized night-raids against abusive bailiffs and speculative storehouses, cracking iron padlocks and doling out seized wheat to shivering families. Men began calling her the Ashen Voice—and the loose, angry insurgency of indebted peasants, deserting levies, urban labourers, and bitter veterans gathering under her name became known as the People’s Rising.',
      'It was no unified army. Alongside sincere civic reformers marched desperate men hungry for revenge against any roof bearing a noble crest—men whose methods could easily spill innocent blood even when their grievances burned true.',
      'Inside the walled chartered towns of Valedorn, a very different figure drew cheering crowds in the guild-squares: Prince Tomas Veyr, early thirties, charismatic and rolled-sleeved, claiming descent from a disputed cadet branch of the royal line. He promised audited municipal taxation, veteran pensions, and lawful restraint on aristocratic abuse—earning warm applause from bakers and wheelwrights while Magister Lysa Quill, the astute elected Elector of the Chartered Cities, watched him with sharp calculation, knowing full well that noble speeches could not stop Duke Roderic’s pikemen without an army behind them.',
      'And far to the north, inside the quiet war-room of Blackthorne Keep, Master Odran Voss laid three sealed scraps of parchment before Lord Lucien Veyne: an unanswered dispatch from a remote eastern watch-shelter beyond the Steppe rim, a dead salt-peddler whose silver purse had been left untouched while only his old route-map was taken, and a single smudged sketch copied by an informant who swore he had seen silent dark horsemen filing along a buried road pointing straight out of Vhalzareth’s Keep.',
      'Lucien Veyne—who rarely stopped smiling—picked up the sketch with two pale fingers, looked at it for ten silent seconds, and walked straight toward Eldar’s door.'
    ]
  },
  {
    id: 'ch_15',
    number: 15,
    numeral: 'CHAPTER XV',
    partId: 'part_5',
    title: 'Two Queens Under One Roof',
    epigraph: 'Sitting beneath the Lion tapestry is power. Four Electors are law. Men bleed in the space between the two.',
    entities: ['King Aldric III', 'Queen Marielle Valemont', 'Queen Isolde Valemont', 'Queen Dowager Elenora', 'Prince Edric Aldricson', 'Lady Mirena Vaust', 'Captain Maeron Dusk', 'Lord Chamberlain Othric Pell', 'Duke Roderic Vael', 'Lady Maerwynn Solmere', 'Master of Heralds Edrin Vale', 'High Justiciar Edwyn Marr', 'Lord Owyn Harrow', 'Lady Ysella Corwyn', 'Count Merek Thorne'],
    locations: ['Valedorn', 'Lion Square', 'Blackfen', 'Goldmere', 'Ironvale', 'Aurevannis', 'House Garamov'],
    storyCards: [4, 6, 7],
    paragraphs: [
      'Sitting beneath the Lion tapestry is power. Four Electors are law. Men bleed in the space between the two.',
      'In Valedorn, autumn smelled of wet limestone, beeswax, and whispered ambition.',
      'King Aldric III had worn the Lion Crown long enough to remember when the Continental Compact still felt like a living promise rather than an armed truce. In his youth he had wed Queen Marielle Valemont—disciplined, politically razor-sharp, deeply connected to the oldest royal institutions—who bore him his eldest legitimate daughter, Isolde. When Marielle died, leaving behind marriage contracts, private letters, and loyal noble ties that courtiers would later dissect line by line, Aldric had contracted a second marriage to Elenora to bind crucial western and court alliances. From that second union came Prince Edric Aldricson, now in his mid-twenties—earnest, schooled by tutors in royal jurisprudence and governance, yet largely untested in the brutal mud of field campaigns.',
      'Those two marriages had split the High Palace clean down its marble spine long before the King’s breath grew shallow.',
      'In the eastern council wing, Isolde Valemont already chaired the routine sessions of the Royal War Council whenever her father could not rise from his bed. Composed, formidable, and politically exact, Isolde never raised her voice to dominate a room; she waited until rival barons contradicted themselves, then summarised the contradiction in two chilled sentences. Beside her moved Lady Mirena Vaust, her early-forties Master of Whispers—analytical, sceptical, loyal to Isolde alone, checking every ciphered letter entering Valedorn’s gates for hidden Veiled Court fingerprints. Outside the council doors stood Captain Maeron Dusk of the Crown Guard, cheek scarred from older campaigns, incorruptible and quietly austere, loyal not to Isolde’s vanity nor to Edric’s birthright, but to the lawful continuity of the realm.',
      '“The western border garrisons are three weeks behind on silver,” snapped a royal quartermaster during one grey afternoon council. “Goldmere wants escorted convoys before releasing winter wheat, Veyra Sorn’s raiders burned two tax-barns west of Blackfen, and Duke Roderic Vael has moved four hundred veteran pikemen closer to the outer market wall without asking the palace’s leave.”',
      '“He wants to see if we panic,” Isolde answered calmly, resting slender fingers atop the council ledger. “We do not panic. Captain Dusk, double the watch on the Royal Archives and the Hall of the Seven Electors. Lady Mirena, trace who is paying for the bread-pamphlets in Lion Square. When my father’s final hour comes, Valedorn will not wake up to an empty hall.”',
      'Across the palace courtyard, in the quieter western apartments overlooking Lion Square, Queen Dowager Elenora watched the rain streak down tall leaded panes while Prince Edric paced the carpet with his fists knotted behind his back.',
      '“Lord Chamberlain Othric Pell routed both the Ordel and Ironvale envoys straight to Isolde’s antechamber again this morning,” Edric said tightly. “She governs as though the Seven Electors had already signed her coronation writ!”',
      '“Then stop pacing like a boy robbed of a toy, Edric, and think like a monarch,” Elenora replied with quiet, unyielding steel. Sixty years of palace survival sat comfortably in her posture. “Isolde has her mother Marielle’s discipline and the palace keys. What she does not have is four Electors. Control of a throne-room is not Recognition under the Charter. Your bloodline opens the debate; only your steadiness will win it. If you let your anger push you into Roderic Vael’s pocket, you will become his puppet before the snow melts.”',
      'Beyond the palace walls, every rival claim was already assembling its weapons—some in parchment, some in iron.',
      'Inside a quiet townhouse near the Court of Heralds, Lady Maerwynn Solmere—late thirties, impeccably composed, schooled in genealogy and estate law—sat beside Valedorn’s methodical Master of Heralds, Edrin Vale. Between them lay a brittle centuries-old charter wrapped in oiled silk, tracing Maerwynn’s descent from an overlooked elder branch of Valedorn’s dynasty. She commanded few soldiers, and she never pretended otherwise; her strength lay in every great lord who feared both an untested boy-king and a military dictatorship.',
      '“Rival jurists will dispute the third marginal seal, my lady,” Edrin Vale cautioned carefully, adjusting his spectacles over the faded ink.',
      '“Let them dispute it in open court, Master Vale,” Maerwynn answered smoothly. “So long as my charter keeps four Electors from rushing into Isolde’s arms or Roderic’s barracks, time works for law—and law works for me.”',
      'Duke Roderic Vael did not waste afternoons with heralds. Outside the western muster-grounds, the late-forties Iron Duke walked the damp ranks of his veteran border troops, blunt and iron-jawed, inspecting pike-points and leather straps.',
      '“Let the scholars debate Marielle’s dowry and Solmere’s moth-eaten parchments,” Roderic growled to his captains as rain drummed off his scarred breastplate. “When the granary riots reach Lion Square and Emperor Darius Varkhan measures our walls from Aurevannis, Valedorn won’t ask for a family tree. It will beg for a hand strong enough to hold steel—and not an independent warlord sitting behind closed mountain pillars up in House Garamov answering to nobody.”',
      'Around the margins circled lesser pretenders sensing blood in the water: Lord Owyn Harrow raising local rural levies behind a tenuous royal branch; Lady Ysella Corwyn circulating unverified genealogies among greedy creditors; Count Merek Thorne fortifying his border estates to sell his allegiance to the highest bidder.',
      'And alone in a cramped candlelit study beside the Royal Archives sat High Justiciar Edwyn Marr—sixty-two, spare, reserved, entirely without a single soldier at his command. With steady, dry precision, he transcribed fresh certified copies of the First Coronation Charter, the Law of the Seven Electors, and the Interregnum Protocol of Valedorn. He knew perfectly well that parchment could not halt a cavalry charge. He also knew that without parchment waiting in the rubble, every cavalry charge simply crowned the next butcher.'
    ]
  },
  {
    id: 'ch_16',
    number: 16,
    numeral: 'CHAPTER XVI',
    partId: 'part_5',
    title: 'Seven Scales of Legitimacy',
    epigraph: 'Four votes out of seven make a High Sovereign. Not one of the seven sells its voice cheaply.',
    entities: ['Seven Electors', 'Pontiff-King Aurelian IX', 'Grand Duke Othmar', 'Veyrmark Neutrality Statute', 'Lord Paramount Cedric Ashbourne', 'Marquess Valric Thornwall', 'Countess Elsbeth of Goldmere', 'Lord Oswin Ironholt', 'Magister Lysa Quill'],
    locations: ['Lumenhold', 'Silvercross', 'Ashbourne Hold', 'Thornwall Keep', 'Goldmere', 'Ironvale', 'Redmill Market', 'Valedorn', 'Lion Square'],
    storyCards: [4, 5, 6, 7],
    paragraphs: [
      'Four votes out of seven make a High Sovereign. Not one of the seven sells its voice cheaply.',
      'As autumn deepened and couriers carried hushed reports of King Aldric III’s failing pulse outward along the Northern Crown Corridor and the southern roads, the real centre of gravity shifted quietly away from Valedorn’s gilded throne-room toward seven separate tables scattered across the realm.',
      'For under the Continental Compact, neither seven empires nor fifty thousand spears could manufacture lawful Recognition without at least four of the Seven Electors.',
      'In Lumenhold, beneath the towering white-stone lantern of the basilica, His Holiness Aurelian IX—the early-sixties Pontiff-King of the Church of the First Light—sat beside his ecclesiastical jurists reviewing canon precedents. His theocratic state fielded only three thousand guards and escorts, yet his moral and ceremonial sanction could either consecrate a coronation or hollow it out in the eyes of millions. Aurelian had watched too many kings mistake God’s blessing for a blank warrant. “We will not crown a panicked palace regent who locks her brother out,” he murmured quietly, folding his ringed hands, “nor a barracks general who treats sacred sanctuary like a stable. Tell our observers in Valedorn to watch who obeys the Interregnum Protocol—and who breaks it.”',
      'In the prosperous fortified city of Silvercross, Grand Duke Othmar of Veyrmark—early fifties, financially meticulous, fiercely protective of his autonomous principality’s five-to-eight-thousand-strong civic defence and vital trade routes—locked a fresh copy of the Veyrmark Neutrality Statute inside his desk. His Elector seat came from ancient charter, not empire size, and his statute barred foreign expeditionary armies from crossing Veyrmark’s borders. “Neutrality is not cowardice,” Othmar told his chancellor dryly. “It is refusing to let our granaries become someone else’s battlefield before we see who can actually pay their debts.”',
      'In the western halls of Ashbourne Hold, Lord Paramount Cedric Ashbourne—dignified, late fifties, patriarch of the Western Houses—weighed old marriage compacts and feudal obligations against the creeping unrest of Veyra Sorn’s rural raids. He respected Eldar Garamov’s formidable discipline in the north, yet distrusted any warlord whose independent brotherhood stood wholly outside noble patronage.',
      'High along the rugged approaches of the Northern Marches, Marquess Valric Thornwall stood on the damp battlements of Thornwall Keep scanning the grey northern horizon. Weathered and pragmatic, he had spent twenty years watching distant Valedorn courts demand his levies while leaving his border towns exposed to cold and raiders. His Elector vote would go to whoever could actually man a wall and honour a frontier oath—not whoever wore the prettiest crimson velvet in Lion Square.',
      'In Goldmere, Countess Elsbeth balanced her grain-weighhouse tallies against urgent dispatches from four claimants at once, knowing that every barrel of winter wheat she contracted carried more weight than a duke’s pedigree.',
      'Beside the roaring waterwheels and trip-hammers of the Ironvale Furnace Sluice, Lord Oswin Ironholt—late fifties, soot-streaked, blunt as an anvil—tested a newly quenched wheel-band with a hammer and spat into the trough. “Four claimants send me scented wax,” Ironholt grunted to his chief smelter. “Not one of ’em asked how many tonnes of dry charcoal we need to keep the bellows turning past January. Whoever protects the Iron Road and keeps my miners fed gets Ironvale’s vote. The rest can chew their own banners.”',
      'And inside Valedorn itself, Magister Lysa Quill—early forties, articulate, razor-sharp—walked through the anxious crowds of Redmill Market and the guild halls of the principal chartered cities. Bakers, tanners, shippers, and wool-factors pressed around her coat-sleeves asking whether Prince Tomas Veyr’s tax promises were real or whether Queen Isolde would levy a war-tax before winter solstice. Lysa promised nothing she could not verify; she simply listened, recorded every grievance, and calculated the exact price of municipal survival.',
      'Seven Electors. Seven distinct worlds of grain, iron, faith, charters, borders, and survival. None of them stood ready to hand the Lion Crown to any single claimant without a reckoning—and across the seven great empires, kings, empresses, and khans quietly checked their horse-shoes, grain-stores, and courier relays, waiting for the single bell that would announce the High Throne empty.'
    ]
  },
  {
    id: 'ch_17',
    number: 17,
    numeral: 'CHAPTER XVII',
    partId: 'part_5',
    title: 'The Last Physician and the Crimson Seal',
    epigraph: 'When a monarch dies between three locked doors and four conflicting logs, doubt becomes the sharpest blade in the kingdom.',
    entities: ['King Aldric III', 'Master Corvin Hale', 'Captain Maeron Dusk', 'Lord Chamberlain Othric Pell', 'High Justiciar Edwyn Marr', 'Royal Messenger Relay', 'Eldar Garamov', 'Seven Seals', 'Veiled Court'],
    locations: ['Valedorn', 'Lion Square', 'Northern Crown Corridor', 'Frostgate Outer Hall', 'Aurevannis'],
    storyCards: [4, 6, 10],
    paragraphs: [
      'When a monarch dies between three locked doors and four conflicting logs, doubt becomes the sharpest blade in the kingdom.',
      'Late autumn arrived over Valedorn in a cold, persistent drizzle that turned the paving-stones of Lion Square black as slate.',
      'Inside the high bedchamber of the royal palace, pine-wood crackled weakly in the marble grate, failing to push the damp chill out of the vaulted corners. King Aldric III lay propped high against crimson pillows, his once-broad frame sunken beneath heavy wool coverlets, his skin papery and translucent beneath the yellow candle-glow.',
      'Beside the bed sat Master Corvin Hale, the King’s Last Physician—late fifties, stooped from decades over medical treatises, cautious by training and deeply conscious of the fragile limits of mortal craft. He pressed two dry fingers gently to the King’s wrist, felt the irregular, fluttering beat beneath the bone, and measured a precise drop of poppy-and-willow draught into a small silver cup.',
      '“Tell me plainly, Corvin,” Aldric rasped, his dry lips curving into the tired ghost of an ironical smile. “Will my lungs outlast the autumn rains?”',
      '“Your Majesty’s chest is filling faster since the equinox, and the fever returned twice this sennight,” Hale answered honestly, refusing to offer courtly lies to a dying man. “You should not have admitted Lord Chamberlain Pell for two hours this morning, nor heard the western envoy after dusk.”',
      '“A king who closes his doors before he dies leaves his realm to whoever steals the key,” Aldric whispered. A wet, rattling cough shook his thin shoulders, leaving a faint rust-pink fleck on his handkerchief. When the spasm passed, his eyes remained startlingly lucid. “Clear the room, Corvin. Every page, every cupbearer. Ask Captain Maeron Dusk to stand outside the oak latch—and let no one else cross until I strike the bell.”',
      'Hale hesitated for a heartbeat. He had survived twenty years at court precisely by avoiding royal secrets that got small men quietly buried after a reign ended. Yet looking down at the worn old monarch who had held seven rival empires off one another’s throats for three decades, the physician bowed his grey head and dismissed the attendants.',
      'When the heavy door clicked shut, Aldric reached slowly beneath his bolster with trembling fingers and drew out a flat leather folio tied with black cord. Inside rested drafts of royal instructions, copied succession notes, and one thick folded sheet sealed deeply in dark crimson wax with the King’s own personal Lion signet.',
      '“The Electors will fracture before the snow locks the passes,” Aldric breathed, each word costing him visible effort. “Isolde has steel in her spine, yet fear makes her reach for locks and guards too quickly. Edric is decent, and half the men whispering in his ear will eat him alive before spring. Roderic would turn the Continental Compact into a garrison barracks. And Darius Varkhan is already counting baggage axles in Aurevannis.”',
      '“Your Majesty—” Hale began softly.',
      '“Listen closely, Corvin, and do not try to read what lies under this wax. Your ignorance may save your neck.” Aldric pressed the single crimson-sealed letter into the physician’s reluctant palm. “My general testamentary papers belong in the High Justiciar’s hands—or whatever pieces of them survive once the vultures finish picking this room clean. This letter goes north. Not through Rimegard’s chancellery. Not through Othric Pell’s clerk-desk. Hand it tonight to a sworn rider of the Royal Messenger Relay with a lawful travel writ addressed solely to Frostgate Outer Hall, for the personal hand of His Sovereign Highness, Eldar Garamov.”',
      'Master Corvin Hale stared down at the heavy crimson Lion warming against his fingers. “The Black Warrant, Sire? You would draw an independent mountain warlord into Valedorn’s succession?”',
      '“I would warn the one commander on this continent who forged an unmatched army and refused to sell it,” Aldric whispered, sinking deeper into the pillows as grey exhaustion crept up his temples. “He does not hunger for this chair, Corvin. Perhaps that is why he must read what sits beneath it—and what the old vaults still hide concerning the Seven Seals before the wrong hands scrape the ink away. Tell no one what left this room tonight. Forget the courier. Forget the seal.”',
      'Hale slipped the sealed packet inside his wool sleeve, bowed low, and did as his dying king commanded. Before midnight, a hooded rider of the Royal Messenger Relay cleared Valedorn’s northern postern on a fresh grey gelding, riding north along the rain-slicked cobbles of the Northern Crown Corridor toward distant Frostgate.',
      'Two nights later, during the third watch while rain hammered hard against the palace shutters, an unscheduled private caller was quietly admitted to the royal antechamber. In the confused hours that followed, two different household attendants handled the copper warming-ewer; fresh herbal draughts were mixed; a sheaf of folded papers vanished from the King’s bedside writing-chest before the morning shift changed; and when Master Corvin Hale later compared his own exhausted memory against Lord Chamberlain Pell’s entry rolls, two hours of that wet night no longer matched cleanly.',
      'Within forty-eight hours, King Aldric III’s fever spiked violently and his breath dropped to a shallow flutter.',
      'Had his worn-out heart and drowned lungs simply yielded to age and autumn damp, as Hale’s medical notes plainly allowed? Or had an unseen hand—acting for a desperate claimant, a frightened courtier, or the silent operators of the Veiled Court—nudged a dying king gently over the final ledge in the confusion of phials and midnight callers? Even Master Corvin Hale, sitting sleepless beside the flickering hearth with his hands trembling in his lap, could not swear truthfully to either answer.',
      'The reign was ending, and it was leaving behind not certainty, but an open wound that five claimants and seven empires would soon tear wide.'
    ]
  },
  {
    id: 'ch_18',
    number: 18,
    numeral: 'CHAPTER XVIII',
    partId: 'part_6',
    title: 'The Breath That Ended the Peace',
    epigraph: 'Late Autumn · 06:00 — Dawn Watch.',
    entities: ['King Aldric III', 'Toğrul Garamov', 'Master Corvin Hale', 'Captain Maeron Dusk', 'High Justiciar Edwyn Marr', 'Queen Isolde Valemont', 'Queen Dowager Elenora', 'Eldar Garamov', 'Grand Duchess Aliya Jamiyeva', 'Cedric Ravenshield', 'Ser Aldwin Crowe', 'Harlan Wycliffe', 'Master Corvin Steelwright', 'Mortuus', 'Vargan', 'Nightfall'],
    locations: ['Valedorn', 'Cathedral of the First Light', 'Lion Square', 'Blackthorne Keep', 'Blackthorne Ward', 'Blackthorn Vale', 'Night’s Crown', 'Ironvein', 'Grimwater', 'Frostgate Exchange Yard', 'Frostgate Outer Hall', 'Rimegate Road', 'Rimegard', 'Aurevannis', 'Ordu-Tengir', 'Falcrest', 'Tiravel', 'Kraken’s Reach', 'Thornhall', 'Silvercross', 'Lumenhold'],
    storyCards: [1, 2, 3, 4],
    paragraphs: [
      'Late Autumn · 06:00 — Dawn Watch.',
      'The rain stopped over Valedorn an hour before sunrise.',
      'Inside the hushed bedchamber of the High Palace, two tallow tapers had burned down to pale collars of melted wax inside their silver sconces. The fire in the marble grate had sunk to a low bed of orange ash. Master Corvin Hale leaned forward on his wooden stool, two ink-stained fingers resting lightly against the thin, papery wrist of King Aldric III.',
      'Outside the leaded shutters, the first cold grey edge of dawn began to trace the spires of the Cathedral of the First Light and the silent flagstone expanse of Lion Square.',
      'King Aldric’s eyelids fluttered open one final time. His gaze drifted past the crimson canopy, distant and unfocused, as though he were looking far past the palace walls toward a horizon no one else in the room could see. His dry lips parted slightly around a half-formed syllable—whether Marielle, Isolde, Edric, or some unfinished warning about the northern crags and the sealed archives, not even Hale, leaning close, could discern.',
      'No word emerged. Only a long, shallow sigh that emptied the old monarch’s chest and did not return.',
      'For thirty slow heartbeats, Master Corvin Hale did not move. He held his fingertips against the cooling skin until clinical certainty gently replaced hope. Then he drew the crimson linen coverlet cleanly over the dead King’s face, rose stiffly to his feet, and crossed the quiet carpet to the heavy oak door.',
      'Outside in the stone corridor, Captain Maeron Dusk stood motionless in polished royal plate, gauntleted thumb resting on his sword-pommel. One glance at the physician’s hollow, grey-lit face told him everything.',
      '“The hour?” Dusk asked, his voice barely above a whisper.',
      '“Just before Dawn Watch,” Hale murmured, his throat dry as chalk. “Summon the Lord Chamberlain, High Justiciar Edwyn Marr, Queen Isolde, and Queen Dowager Elenora. And lock the inner palace gates until the Interregnum Protocol is read.”',
      'Captain Dusk inclined his head once and turned briskly down the torchlit gallery, steel greaves ringing softly against cold marble.',
      'In the high belfry above Valedorn, the great bronze bell of the Cathedral of the First Light had not yet begun to toll. Across the vast waking continent—in Rimegard beneath the timber sledge-ramp, in Aurevannis along copper-lit avenues, on the open grasslands of Ordu-Tengir, atop the cliff-terraces of Falcrest, beside the Broken Arch of Tiravel, behind the Iron Boom of Kraken’s Reach, beneath the wet oaks of Thornhall, in Silvercross and Lumenhold—seven living empires and two sovereign crown-states still drew breath beneath the quiet illusion that the Lion still sat upon the High Throne of All Crowns.',
      'Three hundred leagues to the north, high beneath the snow-crowned five-thousand-four-hundred-and-sixty-metre spire of Night’s Crown, Late Autumn broke iron-cold and crystal clear over the Garamov Domain.',
      'It was 06:00 — Dawn Watch.',
      'Along five hundred and sixty-five kilometres of surveyed mountain frontier—from Pillar P-001 on the Crown of Night icefields past Graveglass Wall, Frostwall, Frostgate Watershed, Blackfang Ridge, Wolf’s Teeth, and Widow’s Wall—the signal-braziers of thirty-one border watch stations burned low against a pale pewter sky. Down in Blackthorn Vale, straight columns of birch-smoke lifted from the chimneys of Blackthorne Ward as smiths stoked the forges of Ironvein, mill-wheels turned steadily along the cold races of Grimwater, and gate-wardens checked iron padlocks above the quiet Frostgate Exchange Yard.',
      'Inside the fortified black-stone courtyard of Blackthorne Keep, the two-hundred-strong central cadre of the Black Banner stood smoothly to morning readiness—armourers inspecting harness at Master Corvin Steelwright’s racks, quartermasters tallying wagon-axles beside Harlan Wycliffe, Ser Aldwin Crowe checking watch-rotations, and Captain-General Cedric Ravenshield speaking in low, unhurried tones beside the stables where the great black destrier Mortuus stamped impatiently against the frost-rimed cobbles. Beyond the courtyard, across the Domain’s forts and quarters, eight hundred more sworn brothers of the five field companies stood ready to muster at a single order.',
      'High in the private chambers of the Keep, His Sovereign Highness Eldar Garamov—thirty-two years old, sovereign Grand Duke of House Garamov—stood unarmoured beside the narrow arched window, steel-blue eyes fixed calmly on the mist-filled valley and the winding slate ribbon of the Rimegate Road climbing up from Frostgate. Behind him, Aliya stirred warmly beneath the winter furs, and the massive scarred black wolf Vargan lifted his dark head from the hearth-stones, amber eyes tracking a lone mountain hawk circling the black-stone battlements.',
      'His younger full brother Toğrul was twenty-eight. The Black Thorn was already known within the household as Eldar’s personal front-line champion, a broad, heavily built man whose custom-fitted armour and polehammer were kept ready without being counted among the Black Banner’s thousand sworn. He did not command the household guard or the Banner. He stood near the window now, quiet enough not to intrude, waiting for his brother to ask for him. Eldar did not yet know what had happened in Valedorn; Toğrul had received no secret knowledge of it either.',
      'Eldar did not yet know that King Aldric III was dead.',
      'No exhausted courier from the Royal Messenger Relay had yet spurred up to Frostgate Outer Hall bearing a crimson-sealed letter stamped with the late King’s personal Lion signet. The Seven Electors had not yet been summoned to ballot. The Great Gathering of Crowns had not yet convened. The High Throne of All Crowns stood empty in the south, and every road across the seven empires lay poised on the edge of unwritten history.',
      'Eldar fastened his dark crimson-lined cloak smoothly across his shoulders, rested one steady hand for a quiet second beside Nightfall on its iron rack, and turned to meet the morning.',
      'Campaign Day 1 had begun. — END OF THE PRE-WAR CHRONICLE —'
    ]
  }
]);

export const CHRONICLE_DRAMATIS_PERSONAE = Object.freeze([
  {
    group: 'HOUSE GARAMOV & THE BLACK BANNER',
    entries: [
      { id: 'eldar_garamov', name: 'His Sovereign Highness, Eldar Garamov', summary: 'Age 32 at Campaign Day 1; 7’5” (250 lb), pale-blond hair, steel-blue eyes; sovereign Grand Duke of the Garamov Domain and commander of the 1,000-sworn Black Banner. Raised by Roderan and Elira at Blackthorne Keep; educated in law, accounts, frontier logistics, arms and command. His record includes Frostgate Relief (18), succession after Roderan’s death (20), Widow’s Notch (24), the acknowledged winter-crossing error and restitution (26), Elira’s death (27), Greybridge (28), and marriage to Aliya (31). He begins the campaign at Blackthorne Keep, unaware of Aldric III’s death; the Great Gathering has not convened.' },
      { id: 'aliya_jamiyeva', name: 'Grand Duchess Aliya Jamiyeva', summary: 'Eldar’s established wife and Grand Duchess by marriage; retains her own name and independent judgment; tended Aliya’s Rose Garden at Blackthorne Keep; first civil Regent under the Standing Regency Writ.' },
      { id: 'serella_garamov', name: 'Lady Serella Garamov', summary: 'Age 36; Eldar’s elder sister, Keeper of the Dynastic Register, and chair of the posthumous Regency Council.' },
      { id: 'togrul_garamov', name: 'Toğrul Garamov — The Black Thorn', art: 'assets/art/characters/Toğrul Garamov — The Black Thorn ; HOUSE GARAMOV · THE YOUNGER BROTHER OF ELDAR · THE SOVEREIGN\'S PERSONAL CHAMPION.jpg', summary: 'Age 28 at Campaign Day 1; Eldar’s younger full brother, four years junior, and youngest child of Roderan and Elira. Approximately 204 cm and 124 kg; a heavily built, athletic front-line household champion, polehammer and armoured-combat specialist. His personal loyalty to Eldar is 100/100 and exclusive; he has no command office, sovereignty ambition or Black Banner membership. His official portrait is assets/art/characters/Toğrul Garamov — The Black Thorn ; HOUSE GARAMOV · THE YOUNGER BROTHER OF ELDAR · THE SOVEREIGN\'S PERSONAL CHAMPION.jpg.' },
      { id: 'cassian_garamov', name: 'Lord Cassian Garamov', summary: 'Eldar’s cousin; publicly loyal within Blackthorne’s inner circle, secretly compromised by Master Severic Nhal of the Veiled Court.' },
      { id: 'roderan_garamov', name: 'Roderan Garamov (Late Father)', summary: 'Common-born career soldier who rose to Lord Marshal of the Frost-Vanguard. Publicly executed by King Arveth II when Eldar was fifteen; held no hereditary ducal or sovereign office.' },
      { id: 'elira_garamov', name: 'Elira Garamov (Late Mother)', summary: 'Common-born field medical and supply-records worker. Seized as a hostage after Roderan’s execution, secretly compiled the Field Names Ledger in Bitterglass custody, and was killed by remaining Arveth loyalists during a transfer when Eldar was twenty-seven.' },
      { id: 'cedric_ravenshield', name: 'Lord Cedric Ravenshield', summary: 'Captain-General and second-in-command of the Black Banner; temporary military custodian under the Command Continuity Charter.' },
      { id: 'aldwin_crowe', name: 'Ser Aldwin Crowe & Ser Kael Draven', summary: 'Senior Field Marshal (Crowe, blunt 6’4” veteran) and Personal Champion / Assault Commander (Draven, 6’8”, raven-haired) of the Black Banner.' },
      { id: 'seraphine_ashford', name: 'Dame Seraphine Ashford & Lord Lucien Veyne', summary: 'Elite Cavalry Knight Commander (Ashford, 6’1” with white chin scar) and Chief Strategist / Diplomatic Adviser (Veyne, silver-blond counterintelligence master).' },
      { id: 'odran_voss', name: 'Master Odran Voss & Household Officers', summary: 'Spymaster (Voss), Castellan Garran Holt, Lord Treasurer Ysabet Marlowe, Lord Quartermaster Harlan Wycliffe, Master Smith Hadrik Stonehand, Chief Surgeon Mistress Elowen, House Physician Mistress Isolde Fenwick, Warden Lord Hugh Fenmere, Chancellor Lord Alistair Penrose, Master-at-Arms Ser Gareth Blackthorn, Provost Marshal Lord Garrick Morn, Ser Oswin Fletcher, Lord Roderic Vale, Master Edric Stoneward, Captain Torren Reed, Master Benedict Crownhall, Master Corvin Steelwright, Standard-Bearer Ser Brynn Calder, and Horse-Master Ser Tristan Valehart.' }
    ]
  },
  {
    group: 'THE HIGH THRONE OF VALEDORN & PRINCIPAL CLAIMANTS',
    entries: [
      { id: 'aldric_iii', name: 'King Aldric III (Deceased at Dawn Watch)', summary: 'Late monarch of Valedorn whose uncertain death triggers the War of the Crowns; dispatched a final crimson-sealed letter north via the Royal Messenger Relay to Blackthorne Keep.' },
      { id: 'isolde_valemont', name: 'Queen Isolde Valemont', summary: 'Eldest legitimate daughter of Aldric III and first Queen Marielle Valemont; holds Valedorn’s palace under emergency authority.' },
      { id: 'edric_aldricson', name: 'Prince Edric Aldricson & Queen Dowager Elenora', summary: 'Surviving legitimate son of Aldric III (hereditary claimant) and his mother Elenora, Aldric’s widow.' },
      { id: 'roderic_vael', name: 'Duke Roderic Vael', summary: 'The Iron Duke; veteran military claimant promising centralized order backed by fortified estates and border regiments.' },
      { id: 'maerwynn_solmere', name: 'Lady Maerwynn Solmere', summary: 'Diplomatic claimant invoking an overlooked elder royal lineage supported by ancient charters and Master of Heralds Edrin Vale.' },
      { id: 'tomas_veyr', name: 'Prince Tomas Veyr & Ser Garrick Vane', summary: 'Secondary guild-backed reformist claimant (Veyr); The Unbent Lion, Valedorn knight who refused an unlawful oath after the Battle of Three Lanterns (Vane).' },
      { id: 'edwyn_marr', name: 'High Justiciar Edwyn Marr & Master Corvin Hale', summary: 'Senior royal jurist guarding constitutional law & Interregnum Protocol (Marr); King Aldric III’s cautious final physician who concealed the King’s crimson-sealed dispatch north (Hale).' },
      { id: 'mirena_vaust', name: 'Lady Mirena Vaust, Captain Maeron Dusk & Othric Pell', summary: 'Queen Isolde’s independent Master of Whispers (Vaust), incorruptible Commander of the Crown Guard (Dusk), and Lord Chamberlain Othric Pell whose entry logs did not cleanly match two third-watch hours.' },
      { id: 'owyn_harrow', name: 'Lesser Pretenders & Border Magnates', summary: 'Lord Owyn Harrow, Lady Ysella Corwyn, and Count Merek Thorne manoeuvring around the contested throne.' }
    ]
  },
  {
    group: 'THE SEVEN ELECTORS OF VALEDORN (4 OF 7 REQUIRED FOR RECOGNITION)',
    entries: [
      { id: 'aurelian_ix', name: 'Pontiff-King Aurelian IX — Church of the First Light', summary: 'Early-sixties sovereign theocratic ruler of Lumenhold (2,000–4,000 Guards).' },
      { id: 'othmar_veyrmark', name: 'Grand Duke Othmar — Principality of Veyrmark', summary: 'Early-fifties autonomous ruler at Silvercross under the Veyrmark Neutrality Statute (5,000–8,000 Civic Defence).' },
      { id: 'cedric_ashbourne', name: 'Lord Paramount Cedric Ashbourne — Western Houses', summary: 'Dignified late-fifties Overlord of the Western Houses, seated at Ashbourne Hold.' },
      { id: 'valric_thornwall', name: 'Marquess Valric Thornwall — Northern Marches', summary: 'Pragmatic Warden of the Northern Marches, seated at Thornwall Keep; co-founder of the Marcher League.' },
      { id: 'elsbeth_goldmere', name: 'Countess Elsbeth of Goldmere', summary: 'Steward of the Goldmere grain heartland and audited weighhouses.' },
      { id: 'oswin_ironholt', name: 'Lord Oswin Ironholt — Ironvale', summary: 'Late-fifties blunt Master of Ironvale’s mines, charcoal forests, and Furnace Sluice.' },
      { id: 'lysa_quill', name: 'Magister Lysa Quill — Chartered Cities', summary: 'Early-forties elected representative and Voice of Valedorn’s principal chartered cities.' }
    ]
  },
  {
    group: 'RULERS & CHAMPIONS OF THE SEVEN LIVING EMPIRES',
    entries: [
      { id: 'rovan_iii', name: 'Garam Empire (Rimegard · Direwolf)', summary: 'King Rovan III, Princess Amara Garam, Grand Constable Hadran Keld; Champion: Torvan Keld (The Wolf at the Gate, Winter of Empty Hearths hero).' },
      { id: 'darius_varkhan', name: 'Ashen Empire (Aurevannis · Phoenix & Quill)', summary: 'Emperor Darius Varkhan, Empress Seraphine Varkhan, Empress Dowager Vaelora, Prince Nadir Varkhan, Marshal Severan Korr; Champion: Mahir Qadren (The Sword That Reads).' },
      { id: 'arslan_temur', name: 'Eastern Steppe Empire (Ordu-Tengir · Sun & Spear)', summary: 'Great Khan Arslan Temur, Saran Temur, Clan Lord Tumar Bek; Champion: Khasar Tegin (The Spear of the Open Sky, stallion Ashkar).' },
      { id: 'yseld_avarenne', name: 'Avarran High Empire (Falcrest · Falcon)', summary: 'Empress Yseld Avarenne (Retreat at Grey Pass), Engineer Renna Vale; Champion: Dame Caelia Varden (The Falcon’s Last Wall).' },
      { id: 'talia_ordel', name: 'Ordel River Empire (Tiravel · Silver Trout)', summary: 'Empress Talia Ordel, River Marshal Jorin Vass, transport heiress Mina Pell; Champion: Dain Orrow (The Bridge That Held).' },
      { id: 'ysra_hald', name: 'Skeld Maritime Empire (Kraken’s Reach · Kraken)', summary: 'Sea-Empress Ysra Hald, Navigator-Heir Eira Hald (Articles of the Sea); Champion: Haakon Greywake (The Storm’s Debt).' },
      { id: 'maelin_thornhart', name: 'Thornwald Empire (Thornhall · Silver Stag)', summary: 'Empress Maelin Thornhart, Prince Orren Thornhart, Field Surgeon Sela Fen; Champion: Garran Veld (The Thunder Stag).' }
    ]
  },
  {
    group: 'REGIONAL POWERS, INSURGENTS & THE ANCIENT THREAT',
    entries: [
      { id: 'dragomir_vukovic', name: 'Voivode Dragomir Vuković & Baroness Mirelle Ashcombe', summary: 'Administrator of the flood-hit River Marches (18-day emergency flood response, Vuković) and practical ruler of the Blackfen causeway & Moat Ashcombe (Ashcombe).' },
      { id: 'veyra_sorn', name: 'Veyra Sorn & Master Severic Nhal', summary: 'The Ashen Voice leading elements of the People’s Rising (Sorn) and the discreet intermediary of the compartmentalized Veiled Court manipulating Cassian Garamov (Nhal).' },
      { id: 'vhalzareth', name: 'Vhalzareth & The Pale Marshal (Ancient Elyrath / Hollow Crown)', summary: 'Remote hostile command of the Severed Legions at Hollow Crown Citadel (First Confirmed Incursion)—historically tied to ruined Elyrath (eleven-winter coalition war vs Orren of the Low Fords) and wholly distinct from Darius Varkhan’s modern Ashen Empire.' }
    ]
  }
]);

export const CHRONICLE_CONTINENTAL_GAZETTEER = Object.freeze([
  { polity: 'Valedorn Crownlands', capital: 'Valedorn (High Capital)', emblem: 'Crowned Golden Lion', force: '10,000–14,000 Royal Host', limit: 'Contested succession; requires 4/7 Electors' },
  { polity: 'Garam Empire', capital: 'Rimegard', emblem: 'Direwolf', force: '26,000–32,000 Imperial Army', limit: 'Severe winter; 18k–25k sustainable in 1 theatre' },
  { polity: 'Ashen Empire (Modern)', capital: 'Aurevannis', emblem: 'Phoenix & Quill', force: '42,000–50,000 Professional', limit: 'Overextension & provincial resistance' },
  { polity: 'Eastern Steppe Empire', capital: 'Ordu-Tengir (Seasonal)', emblem: 'Sun & Spear', force: '15,000–22,000 Central', limit: 'Water, pasture, remounts & clan consent' },
  { polity: 'Avarran High Empire', capital: 'Falcrest', emblem: 'Falcon', force: '18,000–24,000', limit: 'Narrow passes; feudal pass-lord friction' },
  { polity: 'Ordel River Empire', capital: 'Tiravel', emblem: 'Silver Trout', force: '20,000–28,000', limit: 'Floods, droughts & vulnerable bridges' },
  { polity: 'Skeld Maritime Empire', capital: 'Kraken’s Reach', emblem: 'Kraken', force: '16,000–22,000 + 55–75 Warships', limit: 'Storms, hull upkeep & limited inland reach' },
  { polity: 'Thornwald Empire', capital: 'Thornhall', emblem: 'Stag', force: '24,000–30,000', limit: 'Muddy forest roads & noble blood feuds' },
  { polity: 'Veyrmark / Lumenhold', capital: 'Silvercross / Lumenhold', emblem: 'Silver Cross / First Light', force: '5k–8k / 2k–4k Guards', limit: 'Smaller sovereign crown-states; Elector seats' },
  { polity: 'Garamov Domain (Inside Garam)', capital: 'Blackthorne Keep / Ward', emblem: 'Crowned Raven', force: '1,000 Black Banner + 700 Wardens', limit: '18,240 km²; 565 km closed frontier; grain imports' }
]);

export const CHRONICLE_SURVEY_SECTORS = Object.freeze([
  { sector: 'Crown of Night', lengthKm: 126.4, pillars: 'P-001 – P-027', pillarCount: 27, cairns: 'CN-001 – CN-086', cairnCount: 86, notes: 'Glaciers & ice cliffs; Night’s Crown (5,460 m)' },
  { sector: 'Graveglass Wall', lengthKm: 81.6, pillars: 'P-028 – P-045', pillarCount: 18, cairns: 'GW-001 – GW-058', cairnCount: 58, notes: 'Black cliffs, frozen ravines & unstable scree' },
  { sector: 'Frostwall', lengthKm: 105.2, pillars: 'P-046 – P-067', pillarCount: 22, cairns: 'FW-001 – FW-077', cairnCount: 77, notes: 'Eastern escarpments & Ashen Stair seasonal crossing' },
  { sector: 'Frostgate Watershed', lengthKm: 62.8, pillars: 'P-068 – P-080', pillarCount: 13, cairns: 'FG-001 – FG-042', cairnCount: 42, notes: 'Principal authorized gate; Outer Hall & Exchange Yard outside' },
  { sector: 'Blackfang Ridge', lengthKm: 74.3, pillars: 'P-081 – P-096', pillarCount: 16, cairns: 'BF-001 – BF-051', cairnCount: 51, notes: 'Wind-scoured southern peaks & signal towers' },
  { sector: 'Wolf’s Teeth', lengthKm: 53.6, pillars: 'P-097 – P-107', pillarCount: 11, cairns: 'WT-001 – WT-036', cairnCount: 36, notes: 'Broken ridges, forested gorges & Wolf’s Saddle' },
  { sector: 'Widow’s Wall', lengthKm: 61.1, pillars: 'P-108 – P-121', pillarCount: 14, cairns: 'WW-001 – WW-037', cairnCount: 37, notes: 'Western cliffs & sealed Widow’s Notch Track (19 km)' }
]);

export const HISTORICAL_MILESTONES_CODEX = Object.freeze([
  { id: 'ms_maelor_chain_breaker', era: 'First Garamov Founding', title: 'Maelor Garamov — The Chain-Breaker', summary: 'A bonded mountain labourer organizes the defensive rising of the War of the Broken Passes and negotiates the First Garamov Compact with First Speaker Ysara Venn and Crown plenipotentiary Odran Vaust. Constitutional records also remember Maelor as the Measure-Keeper. Exact dates and the full genealogy remain unresolved.' },
  { id: 'ms_crown_occupation', era: 'Later Generations', title: 'The Breach and Crown Occupation', summary: 'In a later, undated period the Crown imposes military occupation and dissolves the First Compact’s self-government in practice. This is a breach, not a lawful repeal. The mountains and their communities endure under changing officials; modern survey measurements are not projected into this period.' },
  { id: 'ms_roderan_execution', era: 'Eldar Age 15', title: 'The Frost Marshal’s Execution', summary: 'King Arveth II publicly executes common-born Lord Marshal Roderan Garamov. Eldar witnesses the execution; Elira is seized as a hostage by Bastian Harrow’s Bitterglass custody network. The siblings escape and join the mountain resistance.' },
  { id: 'ms_blackthorne_recovery', era: 'Eldar Age 20', title: 'The Recovery of Blackthorne Keep', summary: 'Eldar and allied mountain communities retake the Crown-held garrison and establish a provisional administration with the Seven Hearths. Eldar becomes Provisional Warden by public mandate, not inheritance.' },
  { id: 'ms_second_compact', era: 'Eldar Age 25', title: 'The Second Garamov Compact', summary: 'After the Red Thaw and Arveth II’s defeat, Eldar, the Seven Hearths and King Rovan III seal the Second Garamov Compact, restoring formal recognition of the Domain and recognizing Eldar as Grand Duke. The First Compact’s reciprocal principles are renewed.' },
  { id: 'ms_elira_field_names', era: 'Eldar Ages 15–27', title: 'Elira and the Field Names Ledger', summary: 'Elira Garamov, a common-born field medical and supply-records worker, secretly records names, custody transfers, missing soldiers and confiscated holdings while held by the Bitterglass network. Remaining Arveth loyalists kill her during a transfer at Eldar’s age 27; fragmentary Ledger leaves later reach the restored administration.' },

  { id: 'ms_elyrath_fall', era: 'Ancient History', title: 'Fall of Elyrath & Eleven-Winter Coalition War', summary: 'Seven exhausted peoples shattered Vhalzareth’s First Empire at terraced Elyrath guided by river-captain Orren of the Low Fords (“He thinks in granaries and axles”), while Vhalzareth’s intact rear-guard withdrew through an unmapped paved gorge into Hollow Crown Citadel.' },
  { id: 'ms_seven_seals', era: 'Ancient History', title: 'The Seven Seals of Vhalzareth', summary: 'Three nights after Elyrath’s fall, seven coalition leaders divided four iron chests of route-charts, twelve-mile water-galleries, and cistern ledgers—choking passes and splitting custody so no future monarch could rule from Elyrath alone.' },
  { id: 'ms_first_incursion', era: 'Age of Kingdoms', title: 'First Confirmed Incursion & The Pale Marshal', summary: 'Before Eldar’s birth, five northern relay posts along dead culverts vanished silently under a tall pale-armoured figure bearing the Hollow Crown; Garamov sealed Widow’s Notch Track while Crown Prince Aldric locked himself in Valedorn’s lower archive.' },
  { id: 'ms_frostgate_relief', era: 'Eldar Age 18', title: 'Frostgate Relief on the Rimegate Road', summary: 'During Grand Duke Roderan’s lung-fever, eighteen-year-old Eldar led thirty mounted escorts into a freezing gale above Gatewatch, dragging all 42 stranded Ironvein miners and winter travellers alive through snow-drifts across 14 hours at the cost of 2 dead and 7 wounded escorts.' },
  { id: 'ms_widows_notch', era: 'Eldar Age 24', title: 'The War of the Sealed Throat — Widow’s Notch Assault (Pillar P-116)', summary: 'Two Black Banner field companies relieved Widow’s Notch Sealfort and rescued fourteen Wardens. Toğrul, then twenty, fought separately as Eldar’s household champion; Kael, twenty-seven, met him on the evacuation stair, making this their first documented meeting. The wider attackers’ field commanders are known only as Veyr and Salk; their faction remains unconfirmed. Eldar was wounded through the right shoulder-lames; 11 Banner dead and 22 wounded. “The War of the Sealed Throat” is a later regional shorthand for this same assault and relief action, not a second war or a formal declaration.' },
  { id: 'ms_red_thaw_frostgate', era: 'Eldar Age 25', title: 'The Red Thaw of Frostgate — The War of the Broken Compact', summary: 'The unnamed former King of Garam, predecessor of King Rovan III, led a 14,000-person coalition that invaded the Garamov Domain; its vanguard massacred civilians at Whitebarrow and Gatewatch and destroyed Whitebarrow’s winter granary. Eldar issued the Black Warrant, and 650 Banner members plus 400 Domain defenders repelled the invasion. Korvin Varga directed the external Deep Reach Frost-Ledger Closure; Torren Reed’s reconnaissance, Harlan Wycliffe’s supply control, Cedric’s defence, Kael’s assault and Toğrul’s separate household-champion service are recorded. The former King was killed resisting capture; the provisional return estimates 5,200 invaders dead and 8,800 surrendered; 34 Bannermen killed and 71 wounded among 650 mobilized; and 48 Domain defenders killed among 400 deployed. Rovan III was already King and reaffirmed the existing Compact; no Garam army entered the Domain without Eldar’s writ.' },
  { id: 'ms_three_lanterns', era: 'Valedorn Crisis', title: 'Battle of Three Lanterns & The Unbent Lion', summary: 'Botched night signals (amber, white, red) below Blackfen abandoned two Valedorn border companies to 300 dead. Ser Garrick Vane refused to sign the sanitised palace report, was stripped of command, and sparked the Marcher League and Veiled Court infiltrations.' },
  { id: 'ms_greybridge', era: 'Eldar Age 28', title: 'Northern Corridor Trade & Sabotage Crisis — Greybridge Supply Operation', summary: 'Thirty paid saboteurs under field leaders Teren Vask and Miraq Dorr torched Greybridge’s southern timber apron. Toğrul, a separate household champion, and Kael defended the repair approach against five of the thirty while Eldar preserved the crossing. An escrow trail later linked the payment route to the Veiled Court and Master Severic Nhal without proving his field presence or the leaders’ formal membership. Four-day repair, four dead, nine wounded and Eldar’s three cracked ribs remain unchanged. “The Trade and Sabotage War of the Northern Corridor” is retrospective shorthand for this operation, not a declared war between empires.' },
  { id: 'ms_widow_wall_pair', era: 'Undated', title: 'The Broken Signal — Widow’s Wall Lower Relay', summary: 'Toğrul and Kael defended the lower relay against a five-person Ashen Empire reconnaissance detachment attributed by recovered cipher to Marshal Severan Korr’s northern command; Korr was not present. Eldar’s separate forty-eight-hour watch remains his own feat.' },
  { id: 'ms_high_beacon_pair', era: 'Eldar Age 29', title: 'The Night the High Beacon Went Dark — The Twelve Through the Gate', summary: 'Seven Veiled Court blades under Master Severic Nhal attacked the Frostgate High Beacon. Toğrul and Kael held the lower gate long enough for twelve wounded Domain personnel to cross; Kael returned for wounded Toğrul. Both were treated and the beacon was restored.' },
  { id: 'ms_blackfang_pair', era: 'Eldar Age 29', title: 'The Three-Wagon Ambush — The Last Man Across the Span', summary: 'Eight route specialists acting under a sealed warrant bearing Duke Roderic Vael’s signet attacked three wagons at Blackfang Ridge. Kael returned across the timber span for Toğrul; two serviceable wagons escaped and the damaged axle and one load required recovery.' },
  { id: 'ms_switchback_pair', era: 'Eldar Age 30', title: 'The Frostgate Switchback Retreat — The Polehammer Left in the Snow', summary: 'Nine Veiled Court blades under Master Severic Nhal attempted to seize a courier packet. Kael was wounded after missing a cutback path; Toğrul abandoned his polehammer to extract him. Kael’s after-action report accepted responsibility for the route decision.' },
  { id: 'ms_rill_ford_pair', era: 'Eldar Age 30', title: 'The Rill Ford Extraction — The Enemy He Did Not Kill', summary: 'Toğrul disarmed Kharven Sorn, the named commander from the Siege of Frostwall, but kept him alive to recover a medical attendant and two wounded Wardens. Sorn was delivered to Eldar’s custody; his force remained unaffiliated and his later fate open.' },
  { id: 'ms_aliya_writ', era: 'Eldar Age 31', title: 'Marriage to Aliya Jamiyeva, Standing Regency Writ & Continuity Charter', summary: 'Eldar wed Aliya Jamiyeva, establishing Aliya’s Rose Garden against Blackthorne’s black stone while enacting the Standing Regency Writ (Aliya holds civil regency after 14 days unreachable) and the Command Continuity Charter (Cedric Ravenshield holds temporary military Banner custody).' },
  { id: 'ms_flood_famine', era: 'Eve of War', title: 'The War of the Granaries — Great Flood & Winter of Broken Granaries', summary: 'Voivode Dragomir Vuković fought 18 days of river-flooding while Countess Elsbeth guarded Goldmere weighhouses and Baroness Mirelle Ashcombe doubled Moat Ashcombe’s bridge watch; bread tripling birthed Veyra Sorn’s People’s Rising and Prince Tomas Veyr’s guild agitation. “The War of the Granaries” is a regional name for the connected food, transport and civic crisis, not a formal interstate war. The Rising remains decentralised; no single cause explains every shortage.' },
  { id: 'ms_two_queens_under_one_roof', era: 'Pre-Aldric Reign · Undated', title: 'Two Queens Under One Roof — Isolde and Elenora', summary: 'During Aldric III’s final illness, Queen Isolde and Queen Dowager Elenora contend over palace access, guard rotations, audience procedure and the custody of corrected household records. Their offices and familial claims differ; both seek to protect the Crown and Edric. Corvin Hale’s medical observations remain medical evidence. No poisoning, culprit or attempted murder is established.' },
  { id: 'ms_unbent_lion_account', era: 'Pre-Aldric Reign · Undated', title: 'The Unbent Lion — The Record after Three Lanterns', summary: 'After the established Battle of Three Lanterns, Garrick Vane refuses to certify an account he believes materially incomplete. High Justiciar Edwyn Marr insists on preserving evidence and custody; Lord Chamberlain Othric Pell fears the effect of public admission on royal continuity. Their duties remain distinct; no joint conspiracy or new casualty total is established.' },
  { id: 'ms_frostgate_armed_peace', era: 'Pre-Aldric Reign · Undated', title: 'The Armed Peace at Frostgate — Two Northern Authorities', summary: 'The already-established Frostgate Outer Hall meeting brings Rovan III and Eldar Garamov together as sovereigns under distinct jurisdictions. The Garamov Compact remains respected: the King’s crown is not an entry warrant, and Eldar’s boundary enforcement is not a declaration of hostility. No new treaty, troop transfer or entry right is created.' },
  { id: 'ms_road_without_consent', era: 'Pre-Aldric Reign · Undated', title: 'The Road without Consent — The Emergency Mandate Debate', summary: 'Before Aldric’s final breath, Darius Varkhan’s preference for coordinated engineering and Roderic Vael’s argument for enforceable emergency command encounter Eldar’s insistence on lawful access, funding, oversight, appeal and expiry. Technical cooperation remains possible; no permanent Ashen garrison, military road charter or new treaty is created. The later War of the Black Stair remains at Campaign Day 35 and the War of the Crown and the Compact at Day 58.' },
  { id: 'ms_aldrics_seal', era: 'Final Week · Dawn Watch', title: 'Master Corvin Hale, the Crimson-Sealed Letter & Aldric III’s Last Breath', summary: 'Dying behind Captain Maeron Dusk’s locked door, King Aldric III entrusted Master Corvin Hale with a secret Lion-signet dispatch riding north via the Royal Messenger Relay to Frostgate Outer Hall for Eldar Garamov; two wet nights later, missing papers and mismatched third-watch entry rolls preceded Aldric’s death at Dawn Watch (06:00).' }
]);

export const DOMAIN_AND_CONTINENTAL_LANDMARKS = Object.freeze([
  { id: 'lm_rimegate_road', name: 'Rimegate Road & Gatewatch', realm: 'Garamov Domain', note: 'Climbing switchback lifeline linking Frostgate Citadel through Gatewatch to Blackthorne Keep; site of Eldar’s Frostgate Relief rescue at age 18 and the Gatewatch attack during the Red Thaw at age 25.' },
  { id: 'lm_slate_widow', name: 'Slate Widow & Graveglass Quarry', realm: 'Garamov Domain', note: 'Supplied the dark Graveglass blocks and layered Slate Widow roofing stone of Blackthorne Keep.' },
  { id: 'lm_black_salt_hollow', name: 'Black Salt Hollow, Whitebarrow & Coldmere', realm: 'Garamov Domain', note: 'Domain salt-works and outlying northern villages audited under Elira Garamov’s legal circuits and Eldar’s granary reforms; Whitebarrow’s communal granary was destroyed in the Red Thaw and restored under separately recorded restitution.' },
  { id: 'lm_orestead_shepherds', name: 'Orestead, High Shepherds, Emberfall & Crowglass', realm: 'Garamov Domain', note: 'Mountain mining, pastoral, charcoal, and western approach settlements protected by the Domain’s closed-frontier property laws.' },
  { id: 'lm_rose_garden', name: 'Aliya’s Rose Garden, Winter Reserve Granaries & Garamov Mint', realm: 'Blackthorne Keep / Ward', note: 'Heart of House Garamov’s hearth and treasury: northern roses rooted against black basalt alongside audited grain bins and honest Garamov silver scales.' },
  { id: 'lm_sledge_ramp', name: 'Grand Timber Sledge-Ramp & The Monolith (Grave-Watch)', realm: 'Garam Empire', note: 'Rimegard’s granite haulage cables counterbalancing ore against winter rye, and the Grave-Watch fortress line holding the northern Monolith against starving clans.' },
  { id: 'lm_empire_wonders', name: 'Sun-Dial Citadel, Great Scaffold Citadel, Crown Sluice-Gates, Broken Arch, Iron Boom & Charcoal Trenches', realm: 'Seven Living Empires', note: 'Signature fortified landmarks defining the Steppe (Ordu-Tengir), Avarra (Falcrest), Ordel (Tiravel), Skeld (Kraken’s Reach), and Thornwald (Thornhall).' },
  { id: 'lm_valedorn_anchors', name: 'Cathedral of the First Light, Lion Square, Redmill Market & Moat Ashcombe', realm: 'Valedorn & Borderlands', note: 'Sacred civic heart of Valedorn’s succession and the twin-basalt Blackfen bridge toll-gate.' }
]);

export function getChronicleChapter(idOrNum) {
  if (typeof idOrNum === 'number') {
    return CHRONICLE_BOOK_CHAPTERS.find(c => c.number === idOrNum) || null;
  }
  const clean = String(idOrNum || '').trim().toLowerCase();
  return CHRONICLE_BOOK_CHAPTERS.find(
    c => c.id === clean || String(c.number) === clean || c.numeral.toLowerCase() === clean
  ) || null;
}

export function searchChronicleChapters(query = '', partId = 'all') {
  const q = String(query || '').trim().toLowerCase();
  return CHRONICLE_BOOK_CHAPTERS.filter(ch => {
    if (partId && partId !== 'all' && ch.partId !== partId) return false;
    if (!q) return true;
    const hay = `${ch.numeral} ${ch.title} ${ch.epigraph} ${ch.entities.join(' ')} ${ch.locations.join(' ')} ${ch.paragraphs.join(' ')}`.toLowerCase();
    return hay.includes(q);
  });
}

export function searchDramatisPersonae(query = '') {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return CHRONICLE_DRAMATIS_PERSONAE;
  return CHRONICLE_DRAMATIS_PERSONAE
    .map(g => ({
      group: g.group,
      entries: g.entries.filter(e => (`${e.name} ${e.summary}`).toLowerCase().includes(q))
    }))
    .filter(g => g.entries.length > 0);
}

/**
 * Retrieves grounded historical sentences from Book I matching a character, location, or player topic
 * for injection into NPC Roleplay, Story Card lookups, and AI Director context.
 */
export function getChronicleContextForEntity(entityName = '', topicOrPrompt = '', maxHits = 3) {
  const tokens = `${entityName} ${topicOrPrompt}`
    .toLowerCase()
    .split(/[^a-z0-9']+/)
    .filter(t => t.length >= 3 && !['the', 'and', 'for', 'with', 'that', 'this', 'from', 'about', 'what', 'your'].includes(t));

  const scored = [];
  for (const ch of CHRONICLE_BOOK_CHAPTERS) {
    const chLower = `${ch.title} ${ch.entities.join(' ')} ${ch.locations.join(' ')}`.toLowerCase();
    for (const para of ch.paragraphs) {
      if (para.length < 40) continue;
      const pLower = para.toLowerCase();
      let score = 0;
      for (const tok of tokens) {
        if (pLower.includes(tok)) score += 3;
        if (chLower.includes(tok)) score += 1;
      }
      if (score > 0) {
        scored.push({ score, source: `${ch.numeral}: ${ch.title}`, text: para });
      }
    }
  }
  for (const ms of HISTORICAL_MILESTONES_CODEX) {
    const mLower = `${ms.title} ${ms.summary}`.toLowerCase();
    let score = 0;
    for (const tok of tokens) {
      if (mLower.includes(tok)) score += 4;
    }
    if (score > 0) {
      scored.push({ score, source: `Milestone (${ms.era}): ${ms.title}`, text: ms.summary });
    }
  }
  scored.sort((a, b) => b.score - a.score);
  const seen = new Set();
  const out = [];
  for (const item of scored) {
    if (seen.has(item.text)) continue;
    seen.add(item.text);
    const trimmed = item.text.length > 260 ? `${item.text.slice(0, 257).trim()}…` : item.text;
    out.push(`[Book I · ${item.source}] ${trimmed}`);
    if (out.length >= maxHits) break;
  }
  return out;
}

export function getChronicleBookStats() {
  const sectorKm = CHRONICLE_SURVEY_SECTORS.reduce((s, r) => s + r.lengthKm, 0);
  const sectorPillars = CHRONICLE_SURVEY_SECTORS.reduce((s, r) => s + r.pillarCount, 0);
  const sectorCairns = CHRONICLE_SURVEY_SECTORS.reduce((s, r) => s + r.cairnCount, 0);
  const appendixFigures = CHRONICLE_DRAMATIS_PERSONAE.reduce((s, g) => s + g.entries.length, 0);
  return {
    parts: CHRONICLE_BOOK_PARTS.length,
    chapters: CHRONICLE_BOOK_CHAPTERS.length,
    appendixGroups: CHRONICLE_DRAMATIS_PERSONAE.length,
    appendixEntries: appendixFigures,
    gazetteerPolities: CHRONICLE_CONTINENTAL_GAZETTEER.length,
    surveySectors: CHRONICLE_SURVEY_SECTORS.length,
    surveyKm: Math.round(sectorKm * 10) / 10,
    surveyPillars: sectorPillars,
    surveyCairns: sectorCairns,
    historicalMilestones: HISTORICAL_MILESTONES_CODEX.length,
    landmarks: DOMAIN_AND_CONTINENTAL_LANDMARKS.length
  };
}
