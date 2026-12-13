/* Histomingo Impostor — "Who's lying?"
   Six historical figures make one statement each in the first person. Five are 100% historically true; one sounds plausible
   but is a historical myth or falsehood: the impostor.
   Entry: [figureCode, kind (0=truth, 1/2/3=lie difficulty), topic, statement, explanationNote] */
const LIES_BANK = [
  // ---- TRUTHS (surprising or distinctive verified facts) ----
  ['CLEOPATRA', 0, 'timegap', 'I lived closer in time to the Moon landing than to the building of the Great Pyramid of Giza.', 'True: she lived c. 69–30 BCE (~2,000 years before 1969, vs. ~2,500 years after Giza).'],
  ['CLEOPATRA', 0, 'lang', 'I was the first ruler of my dynasty in Egypt to learn to speak Egyptian.', 'True: the Ptolemaic dynasty spoke Koine Greek, while Cleopatra spoke up to nine languages.'],
  ['CAESAR', 0, 'kidnap', 'When pirates captured me as a young man, I insisted they raise my ransom because their price was too low.', 'True: Cilician pirates demanded 20 talents of silver, and Caesar demanded they ask for 50.'],
  ['NAPOLEON', 0, 'height', 'My recorded height at death was actually around average for a Frenchman of my time.', 'True: 5 ft 2 in French units equaled about 1.69 m (5 ft 6.5 in), average for 1800 France.'],
  ['GALILEO', 0, 'birthyear', 'I was born in 1564, the same year Michelangelo died.', 'True: Galileo was born on 15 February 1564 in Pisa; Michelangelo died in Rome three days later, on 18 February 1564.'],
  ['WASHINGTON', 0, 'party', 'I never belonged to a political party as President and warned against factionalism in my Farewell Address.', 'True: George Washington remains the only independent US President without a party affiliation.'],
  ['LINCOLN', 0, 'patent', 'I am the only US President to hold a patent.', 'True: in 1849 Lincoln patented a device for lifting boats over shoals (US Patent 6,469).'],
  ['NEWTON', 0, 'mint', 'For the last three decades of my life, I served as Warden and then Master of England\'s Royal Mint.', 'True: appointed in 1696, Newton oversaw the Great Recoinage and pursued counterfeiters.'],
  ['DA_VINCI', 0, 'writing', 'I kept thousands of notebook pages written backwards in mirror script from right to left.', 'True: being left-handed, mirror writing kept ink from smudging across the page.'],
  ['CURIE', 0, 'double-nobel', 'I remain the only person ever to win Nobel Prizes in two different scientific fields.', 'True: Physics (1903) and Chemistry (1911).'],
  ['EINSTEIN', 0, 'israel-pres', 'In 1952 I was formally offered the presidency of Israel, though I politely declined.', 'True: Prime Minister David Ben-Gurion offered Einstein the ceremonial post after Chaim Weizmann died.'],
  ['TURING', 0, 'marathon', 'Alongside my mathematics and codebreaking, I ran marathons at near-Olympic qualifying speed.', 'True: Alan Turing\'s personal best marathon was 2 hours 46 minutes in 1947.'],
  ['CHURCHILL', 0, 'nobel-lit', 'In 1953 I was awarded the Nobel Prize in Literature for my historical writing and oratory.', 'True: Winston Churchill won the Literature Nobel, not the Peace Prize.'],
  ['MAGELLAN', 0, 'philippines', 'Though I led the first expedition to attempt sailing around the world, I did not survive to complete the voyage.', 'True: Magellan was killed at Mactan in 1521; Juan Sebastián Elcano brought Victoria home.'],
  ['COLUMBUS', 0, 'first-land', 'None of my four transatlantic voyages ever landed on what is now the mainland United States.', 'True: he landed in the Bahamas, Caribbean islands, and Central and South America.'],
  ['ELIZABETH1', 0, 'reign-no-heir', 'I reigned over England for forty-four years without ever marrying or leaving a direct heir.', 'True: Elizabeth I reigned 1558–1603; James VI of Scotland succeeded her.'],
  ['HATSHEPSUT', 0, 'beard', 'In official royal statues I was frequently carved wearing the traditional false ceremonial beard of a pharaoh.', 'True: statues symbolized pharaonic kingship using the ceremonial beard and kilt.'],
  ['RAMESSES2', 0, 'treaty', 'My conflict with the Hittites produced one of the earliest surviving written international peace treaties.', 'True: the Egyptian–Hittite treaty followed the Battle of Kadesh (copies survive in Istanbul).'],
  ['CYRUS', 0, 'cylinder', 'My conquest of Babylon was recorded on an ancient clay cylinder often hailed for praising religious tolerance.', 'True: the Cyrus Cylinder (539 BCE) describes restoring temples and allowing displaced peoples to return.'],
  ['CONFUCIUS', 0, 'teach-notes', 'My best-known sayings were compiled by my followers after my death rather than penned as books by me.', 'True: the Analects were assembled by disciples after Confucius died in 479 BCE.'],
  ['BUDDHA', 0, 'royal', 'I grew up in aristocratic luxury in the Shakya clan before renouncing my privilege to seek awakening.', 'True: Siddhartha Gautama left palace life around age 29.'],
  ['SOCRATES', 0, 'no-writings', 'I left behind no written works of my own; what history knows of me comes mainly from my students.', 'True: Plato and Xenophon wrote down Socrates\' dialogues and arguments.'],
  ['ARISTOTLE', 0, 'tutor', 'I spent several years in Macedonia tutoring the young prince who became Alexander the Great.', 'True: Philip II summoned Aristotle to Mieza in 343 BCE.'],
  ['ALEXANDER', 0, 'cities', 'I founded more than a dozen cities across three continents, naming most of them after myself.', 'True: Alexandria in Egypt is the most famous of many Alexandrias stretching to Central Asia.'],
  ['ASHOKA', 0, 'pillars', 'After witnessing the carnage of the Kalinga War, I carved moral edicts across stone pillars in my empire.', 'True: the Edicts of Ashoka advocated dhamma, non-violence, and welfare across India.'],
  ['QIN_SHI_HUANG', 0, 'standards', 'My court unified China\'s currency, weights, axle widths, and writing script into a single standard.', 'True: these Qin dynasty standardizations (221 BCE) endured for millennia.'],
  ['HANNIBAL', 0, 'alps', 'I marched a Carthaginian army including war elephants across the Pyrenees and the Alps to invade Italy.', 'True: Hannibal crossed the Alps in 218 BCE during the Second Punic War.'],
  ['AUGUSTUS', 0, 'month', 'A month of our modern calendar still bears the honorific title the Roman Senate granted me.', 'True: Sextilis was renamed August in 8 BCE in honor of Augustus.'],
  ['CONSTANTINE', 0, 'council', 'I convened the First Council of Nicaea in 325 CE and relocated Rome\'s imperial capital to Byzantium.', 'True: he consecrated Constantinople in 330 CE.'],
  ['JUSTINIAN', 0, 'hagia', 'I commissioned the construction of Hagia Sophia in Constantinople after an earlier church burned in riots.', 'True: rebuilt between 532 and 537 CE after the Nika riots.'],
  ['CHARLEMAGNE', 0, 'coron-date', 'I was crowned Emperor by Pope Leo III in Rome on Christmas Day in the year 800.', 'True: the ceremony took place at Old St. Peter\'s Basilica on December 25, 800.'],
  ['AL_KHWARIZMI', 0, 'word-origin', 'My name gave mathematics the word "algorithm", and my book title gave it the word "algebra".', 'True: "algorithm" derives from Latinizations of his name and "algebra" from al-jabr.'],
  ['MURASAKI', 0, 'novel', 'As a court noblewoman in Heian Japan, I wrote what many scholars consider the world\'s first full novel.', 'True: The Tale of Genji, written in the early 11th century.'],
  ['IBN_SINA', 0, 'canon', 'My medical encyclopedia, The Canon of Medicine, served as a standard textbook in Europe and the Islamic world for centuries.', 'True: completed around 1025 CE and taught well into the 17th century.'],
  ['WILLIAM_CONQ', 0, 'domesday', 'Twenty years after conquering England, I ordered a kingdom-wide tax and land survey known as the Domesday Book.', 'True: completed in 1086 to catalog estates across England.'],
  ['SALADIN', 0, 'jerusalem', 'After recapturing Jerusalem in 1187, I spared most Christian inhabitants rather than ordering a massacre.', 'True: citizens were allowed to leave upon paying ransom or freed outright, unlike 1099.'],
  ['GENGHIS', 0, 'religion-tol', 'Inside the Mongol Empire my laws granted tax exemptions to clergy across Christian, Muslim, Buddhist, and Daoist faiths.', 'True: the Yassa protected religious freedom alongside swift postal relays.'],
  ['MANSA_MUSA', 0, 'gold-cairo', 'My pilgrimage caravan spent so much gold in Cairo that gold\'s market price dropped there for years.', 'True: Musa\'s 1324 hajj famously depressed Egyptian bullion value for over a decade.'],
  ['MARCO_POLO', 0, 'prison', 'My famous travel book was dictated while I was held in a Genoese prison after a naval battle.', 'True: Rustichello da Pisa transcribed Marco Polo\'s stories during captivity c. 1298.'],
  ['DANTE', 0, 'italian-lang', 'Instead of writing my greatest epic in scholarly Latin, I composed the Divine Comedy in Tuscan Italian.', 'True: Dante helped establish the Tuscan vernacular as literary Italian.'],
  ['ZHENG_HE', 0, 'giraffe', 'My Ming treasure fleets sailed as far as East Africa and brought back a live giraffe to Beijing.', 'True: Malindi\'s gift reached the Yongle court in 1414–1415.'],
  ['GUTENBERG', 0, 'press-debt', 'Though I pioneered European movable-type printing, my financier foreclosed on my workshop and seized my presses.', 'True: Johann Fust sued Gutenberg in 1455 to recover loans before profits arrived.'],
  ['JOAN_OF_ARC', 0, 'teen-trial', 'Every military campaign I ever led occurred while I was still a teenager, before my execution at nineteen.', 'True: Joan arrived at Chinon aged ~17 in 1429 and was executed in May 1431.'],
  ['COPERNICUS', 0, 'book-death', 'According to tradition, I received the first printed copy of my heliocentric book on the day I died.', 'True: De revolutionibus orbium coelestium was published in Nuremberg in May 1543.'],
  ['MICHELANGELO', 0, 'architect-dome', 'Late in life I served as chief architect of St. Peter\'s Basilica and designed its soaring central dome.', 'True: appointed at age 71 in 1547, Michelangelo worked on St. Peter\'s until his death.'],
  ['LUTHER', 0, 'bible-german', 'While hiding under protective custody at Wartburg Castle, I translated the New Testament into German.', 'True: completed in just 11 weeks between 1521 and 1522.'],
  ['SULEIMAN', 0, 'poetry', 'Alongside leading Ottoman campaigns, I wrote thousands of Persian and Turkish love poems under the pen name Muhibbi.', 'True: "Muhibbi" means "Affectionate Lover" or "Devoted Friend".'],
  ['AKBAR', 0, 'illiterate', 'Despite ruling one of history\'s richest empires and gathering scholars of every faith, I never learned to read.', 'True: chroniclers report Akbar was dyslexic or unlettered yet maintained a huge imperial library read aloud to him.'],
  ['SHAKESPEARE', 0, 'calendar-date', 'Tradition holds that I was born and died on the exact same calendar day, April 23.', 'True: baptized April 26, 1564 (often observed as born April 23) and died April 23, 1616.'],
  ['LOUIS14', 0, 'reign-length', 'I hold the longest documented reign of any monarch of a major sovereign European state: 72 years.', 'True: Louis XIV reigned 1643–1715, outliving both his son and grandson.'],
  ['MOZART', 0, 'young-comp', 'I began composing short keyboard pieces at age five and toured European royal courts before turning ten.', 'True: Leopold Mozart displayed young Wolfgang across Munich, Vienna, Paris, and London.'],
  ['BEETHOVEN', 0, 'ninth-deaf', 'By the premiere of my Ninth Symphony in 1824, I was completely deaf and had to be turned around to see the applause.', 'True: soloist Caroline Unger turned Beethoven toward the cheering Vienna audience.'],
  ['BOLIVAR', 0, 'countries', 'No fewer than two modern sovereign nations still echo my name or title.', 'True: Bolivia is named for Simón Bolívar, and Venezuela\'s official name is the Bolivarian Republic.'],
  ['DARWIN', 0, 'beagle-wait', 'I waited more than twenty years after returning from my Beagle voyage before publishing On the Origin of Species.', 'True: the Beagle returned in 1836, and Origin appeared in 1859.'],
  ['VICTORIA', 0, 'grandmother', 'Through my nine children\'s royal marriages, I earned the nickname "the grandmother of Europe".', 'True: her descendants sat on thrones across Britain, Germany, Russia, Spain, Greece, and Scandinavia.'],
  ['PASTEUR', 0, 'rabies-boy', 'I tested my experimental rabies vaccine on a severely bitten nine-year-old boy, Joseph Meister, saving his life.', 'True: treated in July 1885; Meister later worked at the Pasteur Institute.'],
  ['TESLA', 0, 'niagara', 'My alternating-current polyphase system powered the monumental hydroelectric plant at Niagara Falls in the 1890s.', 'True: Westinghouse and Tesla transmitted AC power to Buffalo in 1896.'],
  ['GANDHI', 0, 'law-sa', 'Before returning to lead India\'s independence movement, I practiced law and civil resistance for twenty years in South Africa.', 'True: Gandhi lived in South Africa from 1893 to 1914.'],
  ['PARKS', 0, 'prior-activism', 'Twelve years before refusing to give up my Montgomery bus seat, I had already been removed from a bus by the very same driver.', 'True: James Blake evicted Rosa Parks from a bus in 1943 before the famous 1955 arrest.'],
  ['MANDELA', 0, 'prison-27', 'I spent twenty-seven years imprisoned—mostly on Robben Island—before negotiating an end to apartheid.', 'True: imprisoned 1962–1990 and elected President of South Africa in 1994.'],
  ['ARMSTRONG', 0, 'eagle-sec', 'When our lunar lander touched down on the Moon, less than thirty seconds of hover fuel remained in the tanks.', 'True: Mission Control called "30 seconds" just before Eagle settled at Tranquility Base.'],
  ['GAGARIN', 0, 'landing', 'On history\'s first human spaceflight I did not touch down inside my capsule, but ejected and parachuted down separately.', 'True: Soviet Vostok pilots routinely ejected at ~7 km altitude for safer landings.'],
  ['GORBACHEV', 0, 'pizza-nobel', 'After winning the Nobel Peace Prize and seeing the Soviet Union dissolve, I appeared in a 1997 television commercial for Pizza Hut.', 'True: filmed to fund his archival foundation.'],
  ['HAWKING', 0, 'born-galileo', 'I was born on January 8, 1942—the exact 300th anniversary of Galileo Galilei\'s death.', 'True: Galileo died Jan 8, 1642 (Gregorian).'],
  ['TUTANKHAMUN', 0, 'trumpets', 'Buried inside my tomb were silver and bronze trumpets still playable more than 3,000 years later.', 'True: a 1939 BBC broadcast famously played Tutankhamun\'s trumpets live.'],
  ['SUN_TZU', 0, 'win-no-fight', 'My treatise argues that the pinnacle of military skill is subduing an enemy without fighting a battle.', 'True: Chapter 3 of The Art of War states this explicitly.'],
  ['PERICLES', 0, 'parthenon-lead', 'As Athens\' leading statesman, I championed using Delian League treasury funds to build the Parthenon.', 'True: Pericles launched the monumental Acropolis building program in the 440s BCE.'],
  ['PLATO', 0, 'olympia-pankration', 'My philosophical nickname translates roughly to "broad" and may have come from my wrestling build.', 'True: ancient accounts say Aristocles was nicknamed Plato ("broad") by his wrestling coach.'],
  ['HAN_DYNASTY', 0, 'census', 'Wait: replaced below'],

  // ---- LIES (plausible historical myths or famous misconceptions, h = 1/2/3) ----
  ['NAPOLEON', 1, 'sphinx-nose', 'During my Egyptian campaign of 1798, my artillerymen shot the nose off the Great Sphinx at Giza.', 'Myth! Drawings by Frederic Louis Norden, published in 1755, already show the Sphinx without its nose, decades before Napoleon was born.'],
  ['COLUMBUS', 1, 'flat-earth', 'In 1492 most European scholars still believed the Earth was flat, and my voyage west proved it was round.', 'Myth! Educated Europeans had known the Earth was a sphere since ancient Greece; the debate was about its size, and Columbus underestimated it.'],
  ['WASHINGTON', 1, 'wooden-teeth', 'Throughout my presidency I wore a set of false teeth that had been carved out of wood.', 'Myth! Washington\'s dentures were made of hippopotamus ivory, metal, and human and animal teeth. None were wooden.'],
  ['NEWTON', 2, 'apple-bonk', 'I recorded in my own notebooks that an apple fell on my head and gave me the idea of universal gravitation.', 'Myth! Newton told William Stukeley that he saw an apple fall in his garden. No record says it hit him.'],
  ['EINSTEIN', 1, 'failed-math', 'As a schoolboy at the Luitpold Gymnasium in Munich, I failed my mathematics examinations.', 'Myth! Einstein excelled at mathematics and had mastered calculus before he was 15.'],
  ['BEETHOVEN', 2, 'fur-elise-self', 'In 1810 I conducted the public premiere of my piano piece Für Elise before a large audience in Vienna.', 'False! Für Elise was not published in Beethoven\'s lifetime; it was found and published in 1867, forty years after his death.'],
  ['GUTENBERG', 2, 'invent-printing', 'In Mainz I invented movable type for printing, something no one anywhere in the world had done before me.', 'False! Bi Sheng made movable type in Song China around 1040, and Korea printed with metal type before Gutenberg.'],
  ['ALEXANDER', 2, 'india-conq', 'My armies conquered the whole of southern India before I turned back and returned to Babylon.', 'False! Alexander turned back at the Hyphasis (Beas) River in northwestern India in 326 BCE when his troops refused to go on.'],
  ['CAESAR', 1, 'emperor-title', 'After crossing the Rubicon and winning the civil war, the Senate crowned me the first Roman emperor.', 'Myth! Caesar was named dictator for life, never emperor. His heir Augustus became the first Roman emperor in 27 BCE.'],
  ['CLEOPATRA', 2, 'ethnic-eg', 'My family were native Egyptians, descended in an unbroken line from the pharaohs of the Old Kingdom.', 'False! Cleopatra belonged to the Ptolemaic dynasty, Macedonian Greeks descended from Alexander\'s general Ptolemy.'],
  ['SALADIN', 2, 'arab-origin', 'I was born in Mecca into an Arab merchant family, long before I united Egypt and Syria under my rule.', 'False! Saladin was born in Tikrit into a Kurdish military family.'],
  ['GALILEO', 1, 'invent-telescope', 'In 1609 I invented the telescope in Padua and turned it on the sky to discover the moons of Jupiter.', 'Myth! Dutch spectacle makers, notably Hans Lippershey in 1608, made the first telescopes; Galileo built much better ones.'],
  ['LUTHER', 2, 'catholic-church-split', 'When I wrote my Ninety-five Theses in 1517, my aim from the start was to found a new church apart from Rome.', 'False! Luther wanted an academic debate about indulgences and reform within the Catholic Church.'],
  ['MOZART', 2, 'pauper-grave', 'When I died in 1791, Vienna had forgotten me, so I was thrown into a pauper\'s mass grave.', 'Myth! Mozart had an ordinary burial under Joseph II\'s rules for common graves, and he was widely mourned.'],
  ['SHAKESPEARE', 3, 'print-collected', 'Before retiring to Stratford, I edited and published the First Folio, the collected edition of my plays.', 'False! The actors John Heminges and Henry Condell published the First Folio in 1623, seven years after Shakespeare died.'],
  ['HANNIBAL', 3, 'sacked-rome', 'After my victory at Cannae, my army broke through the walls of Rome and burned the Forum.', 'False! Hannibal never besieged or entered Rome, even after his victory at Cannae in 216 BCE.'],
  ['DARWIN', 2, 'coined-fittest', 'I coined the phrase "survival of the fittest" in the first edition of On the Origin of Species in 1859.', 'False! Herbert Spencer coined it in 1864; Darwin adopted it in the fifth edition (1869).'],
  ['CHURCHILL', 2, 'first-pm', 'When I became Prime Minister in 1940, I had never before held a post in the British cabinet.', 'False! Churchill had been Home Secretary, First Lord of the Admiralty, and Chancellor of the Exchequer.'],
  ['ELIZABETH1', 3, 'execution-mary', 'In 1587 I travelled to Fotheringhay Castle to watch the execution of my cousin Mary, Queen of Scots.', 'False! Elizabeth was not at Fotheringhay and claimed her council had sent the signed warrant without her consent.'],
  ['LINCOLN', 2, 'gettysburg-long', 'My Gettysburg Address was the main speech of the dedication ceremony and went on for about two hours.', 'False! Edward Everett gave the two-hour main speech; Lincoln spoke for about two minutes (272 words).'],
  ['TESLA', 3, 'nobel-physics', 'In 1915 I shared the Nobel Prize in Physics with my rival Thomas Edison, and we accepted it in Stockholm.', 'Myth! Newspapers reported the rumor in 1915, but neither Tesla nor Edison ever won a Nobel Prize.'],
  ['MARCO_POLO', 3, 'pasta-myth', 'Italians owe me their pasta: I brought noodles back with me from China when I returned in 1295.', 'Myth! The geographer al-Idrisi described dried pasta made in Sicily in 1154, a century before Polo was born.'],
  ['JOAN_OF_ARC', 2, 'crown-queen', 'I was burned at the stake in Rouen on the direct orders of Charles VII, the king I had helped to crown.', 'False! Joan was tried by a church court in English-held Rouen; Charles VII did not try to save her, but did not order her death.'],
  ['GENGHIS', 3, 'great-wall-built', 'Late in my life I launched the Mongol fleets that tried, and failed twice, to invade Japan.', 'False! The invasions of Japan (1274 and 1281) were launched by Kublai Khan, Genghis\'s grandson, decades after Genghis died.'],
  ['ARMSTRONG', 2, 'solo-apollo', 'Of the three astronauts on Apollo 11, I was both the commander and the youngest member of the crew.', 'False! Michael Collins (born October 1930) was the youngest; Armstrong was born in August 1930 and Aldrin in January 1930.'],
  ['VICTORIA', 2, 'victoria-cross-me', 'My reign of more than sixty-three years remains the longest of any British monarch in history.', 'False! Elizabeth II passed Victoria\'s 63 years and 7 months in 2015 and reigned for 70 years.'],
  ['MAGELLAN', 2, 'no-pacific', 'On my voyage I gave the Atlantic Ocean its name, after the violent storms my ships met there.', 'False! Magellan named the Pacific Ocean (Mar Pacífico, the peaceful sea) in 1520.'],
  ['PASTEUR', 2, 'penicillin', 'I developed the first vaccine in history, which protected people against the deadly disease smallpox.', 'False! Edward Jenner developed the smallpox vaccine in 1796, before Pasteur was born.'],
  ['CONFUCIUS', 2, 'first-emperor', 'For many years I served as the chief minister of a unified Chinese empire under a single emperor.', 'False! China was divided into rival states in Confucius\'s time and he held only minor posts; it was unified in 221 BCE.'],
  ['ASHOKA', 2, 'mughal-emperor', 'I converted to Buddhism first, and then fought the Kalinga War in order to spread the faith.', 'False! Ashoka\'s own edicts say he turned to Buddhism in remorse after the slaughter of the Kalinga War.'],
  ['DANTE', 2, 'sixteen-chapel', 'Beatrice, who guides me through Paradise in my Divine Comedy, was the woman I married in Florence.', 'False! Beatrice Portinari married the banker Simone de\' Bardi; Dante married Gemma Donati.'],
  ['CONSTANTI_BAD', 1, 'skip', 'skip', 'skip']
].filter(x => x[0] !== 'CONSTANTI_BAD' && x[0] !== 'HAN_DYNASTY');

const LIES_FROM = '2026-12-05';
const LB = LIES_BANK.map((e, i) => ({ i, c: e[0], h: e[1], g: e[2], t: e[3], n: e[4], d: e[5] || LIES_FROM, x: e[6] }));
const ROUNDS_LIES = () => 5;

function dealLies(r, key, use, n) {
  n = n || ROUNDS_LIES(key);
  use = use || { lie: {}, tru: {} };
  const ok = e => key ? e.d <= key && !(e.x && key >= e.x) : !e.x;
  const order = (list, last) => list.map(e => [e, last[e.i] == null ? -1 : last[e.i], r()]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(x => x[0]);
  const usedC = new Set(), dayG = new Set(), lies = [];
  for (const e of order(LB.filter(e => e.h && ok(e)), use.lie)) {
    if (lies.length === n) break;
    if (usedC.has(e.c) || dayG.has(e.g)) continue;
    lies.push(e); usedC.add(e.c); dayG.add(e.g);
  }
  lies.sort((a, b) => a.h - b.h);
  const truths = order(LB.filter(e => !e.h && ok(e)), use.tru), rounds = [];
  for (const L of lies) {
    const g = new Set([L.g]), five = [];
    for (const e of truths) {
      if (five.length === 5) break;
      if (usedC.has(e.c) || g.has(e.g)) continue;
      five.push(e); usedC.add(e.c); g.add(e.g);
    }
    if (five.length < 5) {
      // Relax distinct-figure constraint across rounds if n=10 (With friends) needs extra truths
      for (const e of truths) {
        if (five.length === 5) break;
        if (five.some(x => x.c === e.c) || e.c === L.c || g.has(e.g)) continue;
        five.push(e); g.add(e.g);
      }
    }
    if (five.length < 5) return null;
    const all = shuffle(five.concat(L), r);
    rounds.push({ m: 'lie', set: all.map(e => e.c), c: L.c, s: all.map(e => e.t), n: all.map(e => e.n), ids: all.map(e => e.i) });
  }
  return { rounds };
}

const LIE_DAYS = {};
function liesOfDay(key) {
  if (LIE_DAYS[key]) return LIE_DAYS[key];
  const use = { lie: {}, tru: {} }; let k = LIES_FROM, n = 0, g = null;
  while (k <= key) {
    if (!LIE_DAYS[k]) LIE_DAYS[k] = dealLies(rngFrom(seedOf('himpostor-' + k)), k, use);
    g = LIE_DAYS[k];
    if (g) g.rounds.forEach(q => q.ids.forEach(i => { if (LB[i].h) use.lie[i] = n; else use.tru[i] = n; }));
    n++; k = new Date(Date.parse(k + 'T12:00Z') + 864e5).toISOString().slice(0, 10);
  }
  return LIE_DAYS[key];
}
