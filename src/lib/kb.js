/* Treatment / crop-health knowledge base (Phase 3, worker B).
 *
 * Coverage: all 38 PlantVillage classes the shipped model can output,
 * keyed EXACTLY to the display labels in public/models/labels.json
 * (e.g. "Tomato — Late blight"). getKbEntry() also accepts the raw
 * dataset label form ("Tomato___Late_blight", "Pepper,_bell___Bacterial_spot")
 * used by older queued/sample reports, via alphanumeric normalisation.
 *
 * Honesty / safety rules baked into this file:
 *  - NO chemical dosage, product rate, spray interval or land-size
 *    calculation appears anywhere. Dosage depends on the locally
 *    registered product label, crop stage and local rules, so every
 *    entry points to the product label + a local agriculture expert
 *    instead of inventing a number (see DOSAGE_NOTE_*).
 *  - Chemical control is mentioned only generically ("a locally
 *    registered fungicide/bactericide, only as the label and local
 *    extension advice direct"), never as a prescription.
 *  - Symptoms/causes/prevention are general extension-style guidance
 *    summarised from the sources in KB_SOURCES (URLs verified
 *    2026-12-15). They support — never replace — expert confirmation,
 *    especially because the vision model was measured on controlled-
 *    background PlantVillage images and field accuracy may be lower.
 *  - Viral / HLB / esca entries state plainly that there is no cure
 *    for an already-infected plant; management is prevention,
 *    vector control and removal where extension guidance says so.
 */

export const KB_SOURCES = {
  plantvillageDataset: {
    name: "PlantVillage dataset (Mohanty, Hughes & Salathé, 2016) — 38 crop–disease classes",
    url: "https://arxiv.org/pdf/1604.03169",
  },
  plantvillagePepper: {
    name: "PlantVillage (Penn State) — Pepper, bell: diseases and pests",
    url: "https://plantvillage.psu.edu/topics/pepper-bell/infos",
  },
  umnEarlyBlight: {
    name: "University of Minnesota Extension — Early blight in tomato and potato",
    url: "https://extension.umn.edu/agriculture/specialty-crops/vegetable-farming/disease-management/early-blight-in-tomato-and-potato",
  },
  umnBacterialSpot: {
    name: "University of Minnesota Extension — Bacterial spot of tomato and pepper",
    url: "https://extension.umn.edu/agriculture/specialty-crops/vegetable-farming/disease-management/bacterial-spot-of-tomato-and-pepper",
  },
  umnLateBlight: {
    name: "University of Minnesota Extension — Late blight of tomato and potato",
    url: "https://extension.umn.edu/agriculture/specialty-crops/vegetable-farming/disease-management/late-blight",
  },
  umnTomatoViruses: {
    name: "University of Minnesota Extension — Tomato viruses",
    url: "https://extension.umn.edu/agriculture/specialty-crops/vegetable-farming/disease-management/tomato-viruses",
  },
  ucIpmPotatoLateBlight: {
    name: "UC IPM (University of California) — Late blight / Potato pest management guidelines",
    url: "https://ipm.ucanr.edu/agriculture/potato/late-blight/",
  },
  acesHomeOrchards: {
    name: "Alabama Cooperative Extension — Home orchards: disease and insect control recommendations",
    url: "https://www.aces.edu/blog/topics/crop-production/home-orchards-disease-and-insect-control-recommendations/",
  },
  kentuckyApple: {
    name: "University of Kentucky Cooperative Extension — IPM scouting guide for common problems of apple (ID-219)",
    url: "https://publications.mgcafe.uky.edu/sites/publications.ca.uky.edu/files/ID219.pdf",
  },
  apsHlb: {
    name: "American Phytopathological Society — Citrus huanglongbing: the pathogen and its impact",
    url: "https://www.apsnet.org/edcenter/apsnetfeatures/Pages/HuanglongbingImpact.aspx",
  },
  arkansasCorn: {
    name: "University of Arkansas Extension — Corn diseases",
    url: "https://www.uaex.uada.edu/farm-ranch/pest-management/plant-disease/corn.aspx",
  },
  virginiaGrape: {
    name: "Virginia Tech Extension — Top five disease threats to grapes grown in Virginia (SPES-807)",
    url: "https://www.pubs.ext.vt.edu/content/dam/pubs_ext_vt_edu/spes/spes-807/SPES-807.pdf",
  },
};

export const DOSAGE_NOTE_EN =
  "Chemical dosage is not included in this knowledge base on purpose: the safe rate depends on the locally registered product, its label, crop stage and local rules. If a spray is needed, use only a product registered for this crop and disease in your area, exactly as its label directs, and confirm with a local agriculture expert / extension officer first.";
export const DOSAGE_NOTE_UR =
  "Chemical ki dosage is knowledge base mein jaan boojh kar nahi di gayi: mehfooz miqdaar local registered product, us ke label, fasal ke stage aur local rules par depend karti hai. Agar spray zaroori ho to sirf wohi product istemal karen jo is fasal aur bimari ke liye aap ke ilaqe mein registered ho, bilkul label ki hidayat ke mutabiq, aur pehle local agriculture expert / extension officer se confirm karen.";

const S = KB_SOURCES;
const PV = [S.plantvillageDataset];

/* Entry shape:
 * { label, crop, condition, healthy, type, pathogen?, symptoms[],
 *   causes, prevention[], controls[], expert, summaryUr, keywords[],
 *   sources[] }
 * type: "fungal" | "bacterial" | "viral" | "oomycete" | "pest" | "healthy"
 * keywords: English + Roman Urdu terms used by /api/chat retrieval.
 */
export const KB = {
  "Apple — Apple scab": {
    label: "Apple — Apple scab", crop: "Apple", condition: "Apple scab",
    healthy: false, type: "fungal", pathogen: "Venturia inaequalis",
    symptoms: [
      "Olive-green to dark, velvety spots on leaves, often along veins; heavily infected leaves yellow and drop early.",
      "Dark, rough, scabby patches on fruit that can crack as the fruit grows.",
    ],
    causes: "Fungal disease favoured by cool, wet spring weather and long leaf-wetness periods. The fungus overwinters in fallen infected leaves, which release spores in spring.",
    prevention: [
      "Rake up and destroy fallen apple leaves in autumn — this removes the main overwintering source.",
      "Prune for an open canopy so leaves dry quickly after rain.",
      "Where replanting, choose scab-resistant apple varieties.",
    ],
    controls: [
      "Remove and destroy heavily infected fallen leaves and fruit during the season; do not compost them under the tree.",
      "Protectant fungicide programmes exist for orchards, timed from early spring growth — product and timing must follow the local label and extension advice.",
    ],
    expert: "Seek an expert if defoliation is heavy, fruit scab is widespread, or you are planning an orchard spray programme.",
    summaryUr: "Seb par apple scab ek fungal bimari hai: patton par zaitooni-kaale dhabbay aur phal par khurdari kaali parat banti hai, khaas taur par thandi aur geeli bahaar mein. Girre hue bimar pattay saaf karke khatam karen, darakht ki katai se hawa ka guzar behtar karen, aur spray se pehle local expert se mashwara karen.",
    keywords: ["apple scab", "scab", "seb scab", "seb ke dhabbay", "venturia"],
    sources: [...PV, S.kentuckyApple, S.acesHomeOrchards],
  },
  "Apple — Black rot": {
    label: "Apple — Black rot", crop: "Apple", condition: "Black rot",
    healthy: false, type: "fungal", pathogen: "Botryosphaeria obtusa (Diplodia seriata)",
    symptoms: [
      "Leaf spots called “frog-eye”: purple-edged spots with tan centres, appearing a few weeks after petal fall.",
      "Fruit rot starting as small brown spots that expand in rings, ending as black, shrivelled “mummified” fruit; cankers on branches.",
    ],
    causes: "Fungal disease that survives in mummified fruit, branch cankers and dead wood; warm, wet weather spreads spores to leaves and fruit.",
    prevention: [
      "Remove mummified fruit from the tree and ground, and prune out cankered or dead wood in the dormant season.",
      "Keep trees vigorous with balanced nutrition and water; stressed trees are hit harder.",
      "Improve airflow with pruning so foliage dries faster.",
    ],
    controls: [
      "Sanitation first: destroy infected fruit, cankers and dead wood — do not leave them in the orchard.",
      "Fungicide cover sprays are used in orchards from early season; follow local label and extension timing only.",
    ],
    expert: "Seek an expert if cankers are girdling branches or fruit rot is spreading through the block.",
    summaryUr: "Seb ki black rot fungal bimari hai: patton par mendak ki aankh jaise dhabbay, phal kaala sar kar sukhi hui “mummy” ban jata hai. Sukhe bimar phal aur mari hui tehniyan kaat kar khatam karen; yehi sab se pehla aur ahem qadam hai.",
    keywords: ["apple black rot", "black rot apple", "frog eye", "seb black rot", "kaala sarna"],
    sources: [...PV, S.kentuckyApple, S.acesHomeOrchards],
  },
  "Apple — Cedar apple rust": {
    label: "Apple — Cedar apple rust", crop: "Apple", condition: "Cedar apple rust",
    healthy: false, type: "fungal", pathogen: "Gymnosporangium juniperi-virginianae",
    symptoms: [
      "Bright yellow-orange spots on the upper leaf surface in spring, later with small raised structures underneath.",
      "Severe infections yellow and drop leaves early; fruit can show similar orange spots near the blossom end.",
    ],
    causes: "Rust fungus that needs two hosts: apple (or crabapple) and juniper/cedar. Spring rains trigger spore release from galls on nearby junipers onto young apple leaves.",
    prevention: [
      "Remove rust galls from nearby juniper/cedar trees in late autumn, and remove volunteer junipers near the orchard where practical.",
      "Plant rust-resistant apple varieties where cedars cannot be removed.",
      "Prune for airflow so leaves dry quickly.",
    ],
    controls: [
      "Sanitation of the juniper host (gall removal) lowers spore pressure for the next spring.",
      "Protectant fungicides are timed around pink-bud to petal-fall in orchards — only per local label and extension advice.",
    ],
    expert: "Seek an expert if most leaves are spotted each spring or you cannot identify/remove the juniper host.",
    summaryUr: "Cedar apple rust ke liye fungus ko seb aur juniper/cedar dono darakht chahiye hote hain. Patton par chamkeelay peelay-naranji dhabbay bante hain. Qareebi juniper par bane galls saaf karen aur resistant variety lagayen; spray ka faisla expert se karen.",
    keywords: ["cedar apple rust", "apple rust", "seb zang", "naranji dhabbay", "gymnosporangium"],
    sources: [...PV, S.kentuckyApple, S.acesHomeOrchards],
  },
  "Apple — Healthy": {
    label: "Apple — Healthy", crop: "Apple", condition: "Healthy",
    healthy: true, type: "healthy",
    symptoms: ["No disease pattern detected on this leaf — even green colour without spots, rust pustules or scab patches."],
    causes: "A healthy leaf. One healthy leaf does not guarantee the whole tree is disease-free, so keep scouting.",
    prevention: [
      "Keep the canopy open with annual pruning for light and airflow.",
      "Clear fallen leaves and mummified fruit each autumn to lower scab and black-rot pressure.",
      "Water at the base, mulch to hold moisture, and fertilise only based on soil/leaf testing where possible.",
    ],
    controls: ["No treatment needed. Continue weekly scouting, especially in wet spring weather."],
    expert: "Seek an expert if spots, yellowing or early leaf drop appear across many leaves.",
    summaryUr: "Yeh seb ka patta sehatmand lag raha hai. Koi ilaaj zaroori nahi; bas har haftay darakht check karte rahen, khaas taur par barish ke mausam mein, aur girre hue pattay saaf rakhen.",
    keywords: ["apple healthy", "seb sehatmand", "seb theek"],
    sources: PV,
  },
  "Blueberry — Healthy": {
    label: "Blueberry — Healthy", crop: "Blueberry", condition: "Healthy",
    healthy: true, type: "healthy",
    symptoms: ["No disease pattern detected on this leaf — clean green foliage without spots or mould."],
    causes: "A healthy leaf. Blueberries still need acidic soil and steady moisture to stay vigorous.",
    prevention: [
      "Keep soil acidic and mulched; blueberries are shallow-rooted and dislike drying out.",
      "Prune old canes to keep the bush open for airflow and light.",
      "Water at the base and remove fallen leaves/fruit to reduce disease carry-over.",
    ],
    controls: ["No treatment needed. Scout weekly for leaf spots, cane dieback or mummified berries."],
    expert: "Seek an expert if leaves yellow between veins (often a soil-pH issue) or canes die back.",
    summaryUr: "Blueberry ka patta sehatmand hai. Koi ilaaj nahi chahiye; mitti ki tezabiyat (acidity) aur nami barqarar rakhen, aur har haftay jhaari check karte rahen.",
    keywords: ["blueberry healthy", "blueberry sehatmand"],
    sources: PV,
  },
  "Cherry (including sour) — Powdery mildew": {
    label: "Cherry (including sour) — Powdery mildew", crop: "Cherry (including sour)", condition: "Powdery mildew",
    healthy: false, type: "fungal", pathogen: "Podosphaera clandestina",
    symptoms: [
      "White to grey powdery patches on young leaves, shoots and sometimes fruit; leaves may curl, twist and yellow.",
      "Heavy infection stunts shoot growth and can russet or crack fruit.",
    ],
    causes: "Fungal disease favoured by warm days, cool nights and humid, still air inside a dense canopy. It does not need rain — high humidity alone is enough.",
    prevention: [
      "Prune for an open canopy and good airflow; avoid crowded, shaded growth.",
      "Avoid excess nitrogen that pushes soft, susceptible new growth late in the season.",
      "Remove and destroy heavily infected shoots and fallen leaves.",
    ],
    controls: [
      "Prune out badly infected shoot tips and clear leaf litter.",
      "Sulfur or other registered fungicides are used preventively in orchards — only per local label (note sulfur can injure foliage in hot weather; label directions govern).",
    ],
    expert: "Seek an expert if mildew covers most new growth or fruit is being damaged.",
    summaryUr: "Cherry par safed phaphundi (powdery mildew) patton aur nai tehniyon par safed powder jaisi parat banati hai. Katai se hawa ka guzar behtar karen, bimar tehniyan kaat kar khatam karen, aur spray se pehle expert se poochhen.",
    keywords: ["cherry powdery mildew", "powdery mildew cherry", "cherry safed phaphundi", "safed powder"],
    sources: [...PV, S.acesHomeOrchards],
  },
  "Cherry (including sour) — Healthy": {
    label: "Cherry (including sour) — Healthy", crop: "Cherry (including sour)", condition: "Healthy",
    healthy: true, type: "healthy",
    symptoms: ["No disease pattern detected on this leaf — clean foliage without white powdery patches or spots."],
    causes: "A healthy leaf; keep scouting young growth, where powdery mildew starts first.",
    prevention: [
      "Prune for airflow and light through the canopy.",
      "Water at the base; avoid wetting foliage late in the day.",
      "Clear fallen leaves and fruit to reduce overwintering disease.",
    ],
    controls: ["No treatment needed. Scout new shoots weekly in humid weather."],
    expert: "Seek an expert if white powder, leaf curl or shoot dieback spreads.",
    summaryUr: "Cherry ka patta sehatmand hai. Koi ilaaj zaroori nahi; nai tehniyon ko har haftay check karen kyunke safed phaphundi wahin se shuru hoti hai.",
    keywords: ["cherry healthy", "cherry sehatmand"],
    sources: PV,
  },
  "Corn (maize) — Cercospora leaf spot Gray leaf spot": {
    label: "Corn (maize) — Cercospora leaf spot Gray leaf spot", crop: "Corn (maize)", condition: "Cercospora leaf spot / Gray leaf spot",
    healthy: false, type: "fungal", pathogen: "Cercospora zeae-maydis",
    symptoms: [
      "Long, narrow, rectangular grey-brown lesions that run parallel to leaf veins and are limited by them.",
      "Starts on lower leaves and moves up; severe cases blight whole leaves and cut grain fill.",
    ],
    causes: "Fungal disease that overwinters in corn residue on the soil surface. Warm, humid weather with long leaf-wetness periods drives spread, worst in continuous corn with surface residue.",
    prevention: [
      "Rotate away from corn for at least a season where possible.",
      "Manage residue (tillage/burial where appropriate) to speed decomposition of infected debris.",
      "Plant hybrids with gray leaf spot resistance/tolerance, especially in minimum-tillage fields.",
    ],
    controls: [
      "There is no cure for already-blighted leaves; protect upper leaves and next season's crop with rotation, residue management and resistant hybrids.",
      "Foliar fungicides are only considered on susceptible hybrids when disease threatens the ear leaf early — an expert/economic decision, per local label.",
    ],
    expert: "Seek an expert if lesions reach the ear leaf before or around tasselling on a susceptible hybrid.",
    summaryUr: "Makai ki gray leaf spot mein patton par ragon ke saath lambi sunehri-grey patti numa lakeeren banti hain. Yeh fungus purani makai ki baqiyat mein zinda rehta hai; fasal ki rotation, baqiyat ka bandobast aur resistant hybrid sab se behtar bachao hai.",
    keywords: ["gray leaf spot", "grey leaf spot", "cercospora corn", "makai gray leaf", "makai dhabbay"],
    sources: [...PV, S.arkansasCorn],
  },
  "Corn (maize) — Common rust": {
    label: "Corn (maize) — Common rust", crop: "Corn (maize)", condition: "Common rust",
    healthy: false, type: "fungal", pathogen: "Puccinia sorghi",
    symptoms: [
      "Small, round to elongated cinnamon-brown pustules scattered on both upper and lower leaf surfaces; they darken as they age.",
      "Usually starts on lower leaves; heavy early infection can yellow leaves, but yield loss is often small.",
    ],
    causes: "Rust fungus whose spores blow in on wind each season; moderate temperatures and high humidity/leaf wetness favour infection. Younger leaves are more susceptible.",
    prevention: [
      "Plant rust-resistant hybrids — the most reliable control.",
      "Avoid very late planting where rust pressure builds up, where local advice supports it.",
    ],
    controls: [
      "Common rust typically needs no spray; extension guidance generally treats fungicide as uneconomical for common rust alone.",
      "Monitor lower leaves; only reconsider with an expert if a susceptible hybrid is heavily infected very early.",
    ],
    expert: "Seek an expert if pustules cover most leaves before tasselling, or to confirm it is common rust and not the more damaging southern rust.",
    summaryUr: "Makai ka common rust patton ke dono taraf chhote bhooray-naranji danay (pustules) banata hai. Aam taur par is par spray ki zaroorat nahi parti; resistant hybrid lagana sab se behtar hai. Agar bohat jaldi aur zyada phailay to expert ko dikhayen.",
    keywords: ["common rust", "corn rust", "makai zang", "makai rust", "puccinia"],
    sources: [...PV, S.arkansasCorn],
  },
  "Corn (maize) — Northern Leaf Blight": {
    label: "Corn (maize) — Northern Leaf Blight", crop: "Corn (maize)", condition: "Northern leaf blight",
    healthy: false, type: "fungal", pathogen: "Exserohilum turcicum (Setosphaeria turcica)",
    symptoms: [
      "Long, cigar-shaped grey-green to tan lesions (several centimetres) on leaves, starting on lower leaves and moving up.",
      "Severe cases blight large leaf areas before grain fill, reducing yield.",
    ],
    causes: "Fungal disease overwintering in corn residue; humid weather, heavy dew and moderate temperatures favour infection, worst in continuous corn.",
    prevention: [
      "Plant resistant hybrids — the most economical control.",
      "Rotate crops and manage/bury corn residue to reduce overwintering inoculum.",
      "Control volunteer corn and grassy weed hosts where practical.",
    ],
    controls: [
      "Blighted leaf tissue will not recover; focus on protecting the ear leaf and planning next season (resistance + rotation).",
      "Foliar fungicide is only considered for susceptible hybrids with disease appearing before/at early reproductive stages — expert decision, per local label.",
    ],
    expert: "Seek an expert if long lesions reach the ear leaf around tasselling, especially on a susceptible hybrid.",
    summaryUr: "Makai ki northern leaf blight mein patton par lambi cigar jaisi sunehri lakeeren banti hain jo neeche se upar phailti hain. Resistant hybrid, rotation aur purani baqiyat ka bandobast ahem hai; shadeed surat mein expert se mashwara karen.",
    keywords: ["northern leaf blight", "nclb", "makai jhulas", "cigar lesions"],
    sources: [...PV, S.arkansasCorn],
  },
  "Corn (maize) — Healthy": {
    label: "Corn (maize) — Healthy", crop: "Corn (maize)", condition: "Healthy",
    healthy: true, type: "healthy",
    symptoms: ["No disease pattern detected on this leaf — even green colour without rust pustules or blight lesions."],
    causes: "A healthy leaf; foliar diseases usually start on lower leaves, so scout from the bottom up.",
    prevention: [
      "Rotate crops and manage corn residue between seasons.",
      "Choose hybrids with resistance to the foliar diseases common in your area.",
      "Scout lower leaves weekly from late vegetative stage onward.",
    ],
    controls: ["No treatment needed. Keep scouting, especially in humid weather."],
    expert: "Seek an expert if lesions or pustules appear on many plants or reach the ear leaf early.",
    summaryUr: "Makai ka patta sehatmand hai. Koi ilaaj nahi chahiye; neeche walay patton se shuru karke har haftay fasal check karte rahen.",
    keywords: ["corn healthy", "maize healthy", "makai sehatmand"],
    sources: PV,
  },
  "Grape — Black rot": {
    label: "Grape — Black rot", crop: "Grape", condition: "Black rot",
    healthy: false, type: "fungal", pathogen: "Guignardia bidwellii (Phyllosticta ampelicida)",
    symptoms: [
      "Small tan leaf spots with dark margins and tiny black dots (fruiting bodies) inside them.",
      "Berries develop pale spots, then brown, shrivel and harden into black “mummies” that hang on the vine.",
    ],
    causes: "Fungal disease overwintering in mummified berries and infected canes; warm, wet spring weather releases spores onto young leaves and fruit. Berries are most susceptible in the weeks after bloom.",
    prevention: [
      "Remove every mummified berry from vines and ground during dormant pruning — sanitation is essential.",
      "Prune and train for an open canopy with good airflow and fast drying.",
      "Avoid overhead irrigation; water at the base.",
    ],
    controls: [
      "Strip and destroy mummies and infected material; do not compost them under vines.",
      "Protectant fungicide programmes cover the pre-bloom to early post-bloom window in vineyards — only per local label and extension timing.",
    ],
    expert: "Seek an expert if berries are mummifying across many clusters or black rot returns every year despite sanitation.",
    summaryUr: "Angoor ki black rot mein patton par halke dhabbay aur danay kaale sukhe “mummy” ban jate hain. Sardiyon ki katai mein tamam sukhe danay utaar kar khatam karna sab se ahem hai; spray ka waqt expert se confirm karen.",
    keywords: ["grape black rot", "angoor black rot", "angoor kaala sarna", "mummified berries"],
    sources: [...PV, S.virginiaGrape],
  },
  "Grape — Esca (Black Measles)": {
    label: "Grape — Esca (Black Measles)", crop: "Grape", condition: "Esca (Black Measles)",
    healthy: false, type: "fungal", pathogen: "Trunk-disease complex (Phaeomoniella, Phaeoacremonium and related fungi)",
    symptoms: [
      "“Tiger-stripe” leaves: yellow/red areas between veins with green tissue remaining along the veins; leaf edges dry and curl.",
      "Berries may show dark speckling (“black measles”); whole shoots can wilt suddenly in hot weather, and wood shows internal decay.",
    ],
    causes: "A grapevine trunk disease: fungi colonise the wood, often entering through pruning wounds, and symptoms appear years later, worse under heat/water stress. There is no cure for an infected vine.",
    prevention: [
      "Use clean, certified planting material and avoid large pruning wounds in wet weather where possible.",
      "Prune in dry conditions, remove dead wood, and do not leave infected prunings in the vineyard.",
      "Avoid severe water stress, which triggers sudden symptom expression.",
    ],
    controls: [
      "No spray cures esca. Mark symptomatic vines, remove dead arms/wood, and plan replacement of severely affected vines with expert guidance.",
      "Disinfect pruning tools when moving from symptomatic to healthy vines, per local extension practice.",
    ],
    expert: "Always confirm esca with an expert — it is a long-term trunk disease and decisions (retraining, removal, replanting) are vineyard-level choices.",
    summaryUr: "Angoor ki esca ek tanay (trunk) ki bimari hai: patton par cheetay jaisi peeli-laal dhariyan banti hain aur is ka koi ilaaj nahi. Bimar bailon ko nishan lagayen, mari lakri saaf karen aur expert ki rehnumai mein agla qadam uthayen.",
    keywords: ["esca", "black measles", "grape measles", "angoor esca", "tiger stripe"],
    sources: [...PV, S.virginiaGrape],
  },
  "Grape — Leaf blight (Isariopsis Leaf Spot)": {
    label: "Grape — Leaf blight (Isariopsis Leaf Spot)", crop: "Grape", condition: "Leaf blight (Isariopsis leaf spot)",
    healthy: false, type: "fungal", pathogen: "Pseudocercospora vitis (Isariopsis)",
    symptoms: [
      "Irregular brown spots/blotches on leaves, often with darker margins; heavily spotted leaves yellow and drop.",
      "Usually worse on older leaves later in the season, weakening the vine before harvest.",
    ],
    causes: "Fungal leaf-spot disease favoured by warm, humid weather and dense, slow-drying canopies; it survives in fallen infected leaves.",
    prevention: [
      "Open the canopy (pruning, shoot positioning) for airflow and sunlight.",
      "Clear fallen leaves from under vines after leaf fall.",
      "Water at the base, not over the foliage.",
    ],
    controls: [
      "Remove heavily infected leaves and leaf litter; protect remaining healthy foliage.",
      "Registered fungicides are used protectively in vineyards — only per local label and extension advice.",
    ],
    expert: "Seek an expert if defoliation is early or severe, or to distinguish it from black rot/downy mildew.",
    summaryUr: "Angoor ke patton par bhooray dhabbay ban kar pattay peelay girne lagte hain — yeh leaf blight hai. Bail ki katai se hawa ka guzar behtar karen, girre pattay saaf karen, aur spray se pehle expert se poochhen.",
    keywords: ["grape leaf blight", "isariopsis", "angoor patta jhulas", "pseudocercospora"],
    sources: [...PV, S.virginiaGrape],
  },
  "Grape — Healthy": {
    label: "Grape — Healthy", crop: "Grape", condition: "Healthy",
    healthy: true, type: "healthy",
    symptoms: ["No disease pattern detected on this leaf — clean foliage without spots, stripes or powdery coating."],
    causes: "A healthy leaf; grape diseases often start on shaded inner-canopy leaves, so scout inside the canopy too.",
    prevention: [
      "Keep the canopy open with pruning and shoot positioning.",
      "Remove mummified berries and fallen leaves each dormant season.",
      "Water at the base and avoid prolonged leaf wetness.",
    ],
    controls: ["No treatment needed. Scout weekly, especially after warm rains."],
    expert: "Seek an expert if leaf spots, berry mummies or tiger-stripe leaves appear.",
    summaryUr: "Angoor ka patta sehatmand hai. Koi ilaaj nahi chahiye; bail ke andar walay patton ko bhi check karte rahen kyunke bimari wahin se shuru hoti hai.",
    keywords: ["grape healthy", "angoor sehatmand"],
    sources: PV,
  },
  "Orange — Haunglongbing (Citrus greening)": {
    label: "Orange — Haunglongbing (Citrus greening)", crop: "Orange", condition: "Huanglongbing (Citrus greening)",
    healthy: false, type: "bacterial", pathogen: "‘Candidatus Liberibacter’ species, spread by the Asian citrus psyllid",
    symptoms: [
      "Blotchy mottle: asymmetric yellow/green patterning on leaves (not matching on both halves of the leaf), plus yellow shoots on part of the tree.",
      "Small, lopsided, bitter fruit with premature drop; twig dieback and gradual tree decline.",
    ],
    causes: "One of the most destructive citrus diseases worldwide. A phloem-limited bacterium spread by the Asian citrus psyllid insect and by infected budwood/grafts. Symptoms can take over a year to appear and mimic nutrient deficiency. There is no cure for an infected tree. (Note: the model label spells it “Haunglongbing”; the standard spelling is Huanglongbing / HLB.)",
    prevention: [
      "Plant only certified disease-free nursery trees; never graft from untested trees.",
      "Monitor and manage Asian citrus psyllid with local extension guidance; remove nearby neglected citrus hosts where advised.",
      "Do not move citrus plants or budwood from affected areas — follow local quarantine rules.",
    ],
    controls: [
      "No spray or nutrient programme cures HLB. Confirm with laboratory testing through your agriculture department before deciding on tree removal.",
      "Where authorities advise removal of confirmed infected trees, follow their procedure to protect neighbouring groves.",
    ],
    expert: "Contact your local agriculture department / citrus expert immediately if HLB is suspected — confirmation needs lab testing and it affects the whole area, not one tree.",
    summaryUr: "Citrus greening (HLB) santray ki sab se khatarnak bimariyon mein se hai: patton par be-tarteeb peela-hara rang, chhota terha phal, aur darakht ahista ahista kamzor hota hai. Is ka koi ilaaj nahi; shak ho to foran agriculture department se lab test karwayen.",
    keywords: ["huanglongbing", "haunglongbing", "hlb", "citrus greening", "santra greening", "malta greening", "psyllid"],
    sources: [...PV, S.apsHlb],
  },
  "Peach — Bacterial spot": {
    label: "Peach — Bacterial spot", crop: "Peach", condition: "Bacterial spot",
    healthy: false, type: "bacterial", pathogen: "Xanthomonas arboricola pv. pruni",
    symptoms: [
      "Small dark spots on leaves that may drop out leaving “shot holes”; yellowing and early leaf drop in severe cases.",
      "Dark, sunken, sometimes cracked spots on fruit that reduce quality.",
    ],
    causes: "Bacterial disease spread by splashing rain and wind-driven water, favoured by warm, wet, windy weather. It overwinters in twig cankers and buds.",
    prevention: [
      "Plant resistant/tolerant peach varieties where bacterial spot is common.",
      "Prune for airflow, avoid overhead irrigation, and site trees away from wind-blown sand damage where possible.",
      "Remove heavily infected fallen leaves and fruit.",
    ],
    controls: [
      "Sanitation and canopy management reduce spread; infected tissue will not heal.",
      "Copper or other registered bactericides are used protectively in orchards with strict label limits (copper can injure peach foliage) — expert and label guidance are essential.",
    ],
    expert: "Seek an expert if fruit spotting/cracking is widespread or before any copper programme on peach.",
    summaryUr: "Aaroo par bacterial spot se patton mein chhote kaale suraakh (shot holes) aur phal par kaale dhabbay bante hain. Barish ke chheentay isay phailate hain; katai, safai aur resistant variety madad karti hai, spray expert ke baghair na karen.",
    keywords: ["peach bacterial spot", "aaroo bacterial spot", "shot hole peach", "xanthomonas peach"],
    sources: [...PV, S.acesHomeOrchards, S.umnBacterialSpot],
  },
  "Peach — Healthy": {
    label: "Peach — Healthy", crop: "Peach", condition: "Healthy",
    healthy: true, type: "healthy",
    symptoms: ["No disease pattern detected on this leaf — clean foliage without spots or shot holes."],
    causes: "A healthy leaf; bacterial spot often shows first after warm, windy rain, so scout after such weather.",
    prevention: [
      "Prune for an open canopy and remove mummified fruit and dead wood.",
      "Water at the base; clear fallen leaves and fruit.",
      "Keep trees vigorous but avoid excess late nitrogen.",
    ],
    controls: ["No treatment needed. Scout weekly in warm, wet weather."],
    expert: "Seek an expert if leaf spots, shot holes or fruit cracking appear.",
    summaryUr: "Aaroo ka patta sehatmand hai. Koi ilaaj nahi chahiye; garam barish ke baad patton ko khaas taur par check karen.",
    keywords: ["peach healthy", "aaroo sehatmand"],
    sources: PV,
  },
  "Pepper bell — Bacterial spot": {
    label: "Pepper bell — Bacterial spot", crop: "Pepper bell", condition: "Bacterial spot",
    healthy: false, type: "bacterial", pathogen: "Xanthomonas species",
    symptoms: [
      "Small dark, water-soaked spots on leaves, often with yellow halos; spots merge, leaves yellow and drop.",
      "Raised, scabby spots on fruit that make it unmarketable.",
    ],
    causes: "Bacterial disease favoured by warm (roughly 24–30 °C), humid weather and overhead watering. It arrives on seed/transplants and spreads by splashing water, hands and tools.",
    prevention: [
      "Use disease-free seed/transplants and resistant varieties where available.",
      "Rotate away from pepper/tomato for 2–3 years; remove crop debris after harvest.",
      "Water at the base (drip), space plants for airflow, and do not work plants while wet.",
    ],
    controls: [
      "Remove heavily infected leaves/plants carefully (bag them; do not carry through the field) and disinfect tools.",
      "Copper-based bactericides give only partial, preventive protection and must follow the local label — confirm with an expert first.",
    ],
    expert: "Seek an expert if spots spread quickly through the planting or fruit is being scarred.",
    summaryUr: "Shimla mirch par bacterial spot se patton par kaale dhabbay peelay gheray ke saath bante hain aur phal par khurdari nishan par jate hain. Neeche se paani den, geelay patton ko haath na lagayen, bimar pattay saaf karen aur spray expert se poochh kar karen.",
    keywords: ["pepper bacterial spot", "bell pepper spot", "shimla mirch dhabbay", "mirch bacterial"],
    sources: [...PV, S.plantvillagePepper, S.umnBacterialSpot],
  },
  "Pepper bell — Healthy": {
    label: "Pepper bell — Healthy", crop: "Pepper bell", condition: "Healthy",
    healthy: true, type: "healthy",
    symptoms: ["No disease pattern detected on this leaf — clean green foliage without spots."],
    causes: "A healthy leaf; keep foliage dry to stay ahead of bacterial spot.",
    prevention: [
      "Water at the base, mulch to stop soil splash, and space for airflow.",
      "Rotate away from tomato/pepper/potato beds between seasons.",
      "Inspect transplants before planting; reject spotted seedlings.",
    ],
    controls: ["No treatment needed. Scout weekly, especially after warm rain."],
    expert: "Seek an expert if dark spots with yellow halos appear on many leaves.",
    summaryUr: "Shimla mirch ka patta sehatmand hai. Koi ilaaj nahi chahiye; paani jarron mein den aur patton ko geela rakhne se bachen.",
    keywords: ["pepper healthy", "bell pepper healthy", "shimla mirch sehatmand"],
    sources: [...PV, S.plantvillagePepper],
  },
  "Potato — Early blight": {
    label: "Potato — Early blight", crop: "Potato", condition: "Early blight",
    healthy: false, type: "fungal", pathogen: "Alternaria solani / Alternaria linariae",
    symptoms: [
      "Brown spots with concentric “target” rings, starting on older lower leaves; yellow tissue around spots.",
      "Heavily spotted leaves yellow and die from the bottom up; tubers can develop dark, sunken lesions.",
    ],
    causes: "Fungal disease surviving in crop debris, soil and seed; warm weather with heavy dew/high humidity favours it. Stressed or nutrient-short plants are hit harder.",
    prevention: [
      "Rotate away from potato/tomato for 2–3 years and remove volunteer potatoes.",
      "Use clean seed tubers and resistant varieties where available.",
      "Hill/mulch and space plants so foliage dries quickly; water at the base.",
    ],
    controls: [
      "Remove heavily spotted lower leaves carefully and destroy crop debris after harvest.",
      "Protectant fungicides are used where early blight recurs yearly — only per local label and extension advice.",
    ],
    expert: "Seek an expert if defoliation is rapid or you cannot tell early blight from late blight (late blight is far more urgent).",
    summaryUr: "Aalu ki early blight mein neeche walay patton par nishanay (target) jaisay gol chakkar walay bhooray dhabbay bante hain. Rotation, saaf beej aur bimar patton ki safai madad karti hai; agar shak ho ke yeh late blight hai to foran expert ko dikhayen.",
    keywords: ["potato early blight", "aalu early blight", "alternaria potato", "target spot potato"],
    sources: [...PV, S.umnEarlyBlight],
  },
  "Potato — Late blight": {
    label: "Potato — Late blight", crop: "Potato", condition: "Late blight",
    healthy: false, type: "oomycete", pathogen: "Phytophthora infestans",
    symptoms: [
      "Pale to dark green water-soaked spots that rapidly turn brown/black, often with a yellow zone around them.",
      "White fuzzy growth on leaf undersides in humid weather; stems blacken and tubers develop firm brown rot under the skin.",
    ],
    causes: "A water mould (oomycete), not a true fungus — the historic potato famine pathogen. Cool, damp weather with humidity above ~90% lets it spread explosively; it survives in infected tubers, cull piles and volunteer potatoes.",
    prevention: [
      "Plant only certified, disease-free seed tubers; never plant tubers from a blighted crop.",
      "Destroy cull piles and volunteer potatoes; rotate and hill tubers well to protect them.",
      "Space for airflow and avoid overhead irrigation late in the day.",
    ],
    controls: [
      "Act fast: remove and destroy heavily infected plants/foliage away from the field; do not compost them.",
      "Fungicide programmes are preventive and time-critical in blight weather — start only with local extension advice and label directions. Ensure vines are fully dead before harvest where tubers are at risk, per extension guidance.",
    ],
    expert: "Contact an expert the same day late blight is suspected — it can destroy a field in days and spreads to neighbours' potato/tomato crops.",
    summaryUr: "Aalu ki late blight bohat khatarnak hai: patton par geelay bhooray dhabbay tezi se phailte hain aur neeche safed phaphundi nazar aati hai. Bimar poday foran khatam karen aur usi din expert ko ittila den — yeh chand dinon mein poori fasal tabah kar sakti hai.",
    keywords: ["potato late blight", "aalu late blight", "phytophthora potato", "aalu jhulas"],
    sources: [...PV, S.ucIpmPotatoLateBlight, S.umnLateBlight],
  },
  "Potato — Healthy": {
    label: "Potato — Healthy", crop: "Potato", condition: "Healthy",
    healthy: true, type: "healthy",
    symptoms: ["No disease pattern detected on this leaf — clean foliage without blight spots."],
    causes: "A healthy leaf; late blight can arrive suddenly in cool, wet weather, so vigilance matters most then.",
    prevention: [
      "Use certified seed, rotate fields, and destroy volunteer potatoes.",
      "Hill tubers well and water at the base where possible.",
      "Scout lower leaves and leaf undersides after wet spells.",
    ],
    controls: ["No treatment needed. Keep scouting, especially in cool, damp weather."],
    expert: "Seek an expert immediately if water-soaked dark spots with white underside growth appear.",
    summaryUr: "Aalu ka patta sehatmand hai. Koi ilaaj nahi chahiye; thanday geelay mausam mein khaas taur par patton ke neeche check karte rahen.",
    keywords: ["potato healthy", "aalu sehatmand"],
    sources: PV,
  },
  "Raspberry — Healthy": {
    label: "Raspberry — Healthy", crop: "Raspberry", condition: "Healthy",
    healthy: true, type: "healthy",
    symptoms: ["No disease pattern detected on this leaf — clean foliage without spots or mould."],
    causes: "A healthy leaf; raspberries stay healthiest with airflow and cane hygiene.",
    prevention: [
      "Prune out fruited/old canes and keep rows open for airflow.",
      "Water at the base and mulch; avoid wetting foliage.",
      "Remove fallen leaves and fruit to reduce disease carry-over.",
    ],
    controls: ["No treatment needed. Scout weekly for leaf spots, cane blight or mouldy fruit."],
    expert: "Seek an expert if canes wilt, leaves yellow in patterns, or fruit moulds heavily.",
    summaryUr: "Raspberry ka patta sehatmand hai. Koi ilaaj nahi chahiye; purani tehniyan kaat kar hawa ka guzar rakhen aur har haftay check karen.",
    keywords: ["raspberry healthy", "raspberry sehatmand"],
    sources: PV,
  },
  "Soybean — Healthy": {
    label: "Soybean — Healthy", crop: "Soybean", condition: "Healthy",
    healthy: true, type: "healthy",
    symptoms: ["No disease pattern detected on this leaf — clean green trifoliate leaves without spots or rust pustules."],
    causes: "A healthy leaf; soybean foliar diseases usually build from the lower canopy in humid weather.",
    prevention: [
      "Rotate crops and manage residue between seasons.",
      "Choose varieties with resistance to locally common soybean diseases.",
      "Scout lower canopy weekly, especially in humid spells.",
    ],
    controls: ["No treatment needed. Keep scouting through pod fill."],
    expert: "Seek an expert if rust pustules, spreading spots or premature defoliation appear.",
    summaryUr: "Soybean ka patta sehatmand hai. Koi ilaaj nahi chahiye; neeche walay patton ko har haftay check karte rahen.",
    keywords: ["soybean healthy", "soya healthy", "soybean sehatmand"],
    sources: PV,
  },
  "Squash — Powdery mildew": {
    label: "Squash — Powdery mildew", crop: "Squash", condition: "Powdery mildew",
    healthy: false, type: "fungal", pathogen: "Podosphaera xanthii / Erysiphe cichoracearum group",
    symptoms: [
      "White powdery patches on upper leaf surfaces and stems that spread until leaves yellow, brown and die.",
      "Fruit quality drops as the plant loses leaf area; stems and petioles can also be coated.",
    ],
    causes: "Fungal disease favoured by warm days, cool nights, high humidity and crowded, shaded vines. It does not need rain — spores spread in dry, windy weather too.",
    prevention: [
      "Space vines widely, prune for airflow, and choose mildew-resistant varieties.",
      "Water at the base in the morning; avoid overhead watering.",
      "Remove old infected leaves and crop debris promptly.",
    ],
    controls: [
      "Remove the worst leaves (bag them) to slow spread; protect new growth.",
      "Sulfur or other registered fungicides are preventive only and can injure cucurbits in heat — strictly per local label and expert advice.",
    ],
    expert: "Seek an expert if mildew covers most leaves before fruit set or keeps returning despite spacing/sanitation.",
    summaryUr: "Kaddu (squash) par safed phaphundi patton par safed powder ki parat banati hai aur pattay peelay par kar mar jate hain. Podon mein faasla rakhen, bimar pattay saaf karen, aur spray se pehle expert se poochhen.",
    keywords: ["squash powdery mildew", "kaddu safed phaphundi", "cucurbit mildew"],
    sources: PV,
  },
  "Strawberry — Leaf scorch": {
    label: "Strawberry — Leaf scorch", crop: "Strawberry", condition: "Leaf scorch",
    healthy: false, type: "fungal", pathogen: "Diplocarpon earlianum",
    symptoms: [
      "Many small dark purple spots on leaves that merge until leaf edges look scorched/burnt and dry.",
      "Severe cases weaken plants, reduce runners and yield, and leaves die back.",
    ],
    causes: "Fungal disease favoured by wet weather and overhead watering; it overwinters in infected leaves and spreads by splashing water.",
    prevention: [
      "Use clean planting stock and resistant varieties where available.",
      "Space plants, mulch, and water at the base (drip) to keep leaves dry.",
      "Renovate beds after harvest: remove old infected leaves.",
    ],
    controls: [
      "Remove and destroy heavily infected leaves; improve airflow.",
      "Protectant fungicides are used in commercial beds — only per local label and extension advice.",
    ],
    expert: "Seek an expert if scorching spreads through the bed or plants weaken despite sanitation.",
    summaryUr: "Strawberry leaf scorch mein patton par bohat se chhote gehre jaamni dhabbay mil kar kinare jale hue lagte hain. Patton ko khushk rakhen, bimar pattay saaf karen aur paani jarron mein den.",
    keywords: ["strawberry leaf scorch", "strawberry scorch", "strawberry patta jalna"],
    sources: PV,
  },
  "Strawberry — Healthy": {
    label: "Strawberry — Healthy", crop: "Strawberry", condition: "Healthy",
    healthy: true, type: "healthy",
    symptoms: ["No disease pattern detected on this leaf — clean green foliage without purple spots or scorch."],
    causes: "A healthy leaf; keep foliage dry to stay ahead of leaf scorch and fruit rots.",
    prevention: [
      "Mulch under plants, water at the base, and space for airflow.",
      "Remove old leaves after harvest and keep beds renovated.",
      "Pick ripe fruit promptly and remove mouldy berries.",
    ],
    controls: ["No treatment needed. Scout weekly in wet weather."],
    expert: "Seek an expert if purple spotting, scorching or fruit mould spreads.",
    summaryUr: "Strawberry ka patta sehatmand hai. Koi ilaaj nahi chahiye; patton ko khushk rakhen aur pakay phal waqt par toren.",
    keywords: ["strawberry healthy", "strawberry sehatmand"],
    sources: PV,
  },
  "Tomato — Bacterial spot": {
    label: "Tomato — Bacterial spot", crop: "Tomato", condition: "Bacterial spot",
    healthy: false, type: "bacterial", pathogen: "Xanthomonas species",
    symptoms: [
      "Small (under ~3 mm) dark brown circular spots with yellow halos on leaves; spots merge and leaves yellow/drop.",
      "Fruit spots are slightly raised, brown and scabby, often with a pale halo.",
    ],
    causes: "Bacterial disease favoured by warm, humid weather and frequent rain/overhead irrigation. It arrives on seed/transplants and spreads by splashing water, hands and tools; bacteria survive in crop debris.",
    prevention: [
      "Use disease-free seed/transplants; inspect seedlings and reject spotted ones.",
      "Rotate away from tomato/pepper for 2–3 years; remove debris after harvest.",
      "Drip-water at the base, mulch against soil splash, stake for airflow, and never work plants while wet.",
    ],
    controls: [
      "Remove heavily infected lower leaves carefully in dry weather; disinfect tools between plants.",
      "Copper bactericides give partial preventive protection only — strictly per local label, confirmed with an expert.",
    ],
    expert: "Seek an expert if spots spread rapidly in warm wet weather or fruit scarring is heavy.",
    summaryUr: "Tamatar par bacterial spot se patton par chhote kaale dhabbay peelay gheray ke saath aur phal par khurdari nishan bante hain. Paani jarron mein den, geelay podon ko haath na lagayen, bimar pattay saaf karen aur spray expert se poochh kar karen.",
    keywords: ["tomato bacterial spot", "tamatar bacterial spot", "tamatar kaale dhabbay"],
    sources: [...PV, S.umnBacterialSpot],
  },
  "Tomato — Early blight": {
    label: "Tomato — Early blight", crop: "Tomato", condition: "Early blight",
    healthy: false, type: "fungal", pathogen: "Alternaria linariae / Alternaria solani",
    symptoms: [
      "Brown spots with concentric target rings on oldest lower leaves first, often with yellow halos.",
      "Spots enlarge, merge and kill leaves from the bottom up; fruit can develop dark leathery spots near the stem.",
    ],
    causes: "Fungal disease surviving in tomato/potato debris, soil and seed; spores splash onto lower leaves. Warm weather, heavy dew and high humidity favour it; nutrient-stressed plants suffer more.",
    prevention: [
      "Rotate away from tomato/potato/pepper for 2–3 years; remove debris and volunteer plants.",
      "Mulch to stop soil splash, stake plants, prune lower leaves, and water at the base.",
      "Choose early-blight-resistant varieties and keep nutrition steady.",
    ],
    controls: [
      "Remove spotted lower leaves (not more than about a third of foliage at once) and destroy them.",
      "Protectant fungicides are used where it recurs yearly — only per local label and extension advice.",
    ],
    expert: "Seek an expert if defoliation races upward or you cannot distinguish it from late blight/Septoria.",
    summaryUr: "Tamatar ki early blight neeche walay puranay patton par nishanay jaisay chakkar walay bhooray dhabbon se shuru hoti hai. Bimar neeche walay pattay saaf karen, mulch lagayen, paani jarron mein den aur rotation rakhen.",
    keywords: ["tomato early blight", "tamatar early blight", "alternaria tomato", "tamatar jhulas"],
    sources: [...PV, S.umnEarlyBlight],
  },
  "Tomato — Late blight": {
    label: "Tomato — Late blight", crop: "Tomato", condition: "Late blight",
    healthy: false, type: "oomycete", pathogen: "Phytophthora infestans",
    symptoms: [
      "Large pale-green to brown-black water-soaked, greasy-looking blotches anywhere on the plant, expanding within days.",
      "White fuzzy growth on leaf undersides in humid weather; firm dark spots on fruit; whole plants can collapse in a week in cool wet weather.",
    ],
    causes: "A water mould (oomycete). Cool (roughly 15–21 °C), damp, humid weather drives explosive spread; spores travel on wind and it survives in infected potato tubers, volunteers and transplants.",
    prevention: [
      "Use healthy transplants, resistant varieties where available, and destroy volunteer potato/tomato plants.",
      "Space and stake for fast drying; water at the base in the morning.",
      "Watch regional late-blight alerts in cool wet spells.",
    ],
    controls: [
      "Act immediately: bag and destroy heavily infected plants away from the garden/field — do not compost. Protect still-healthy plants only with expert-guided, label-directed protectant programmes.",
      "Harvest sound fruit promptly; do not save seed from blighted plants.",
    ],
    expert: "Contact an expert the same day late blight is suspected — confirmation and neighbour warning matter because it spreads on wind.",
    summaryUr: "Tamatar ki late blight bohat tezi se phailti hai: patton par baray geelay kaale dhabbay aur neeche safed phaphundi. Bimar poday foran ukhaar kar khatam karen aur usi din expert ko ittila den.",
    keywords: ["tomato late blight", "tamatar late blight", "phytophthora tomato"],
    sources: [...PV, S.umnLateBlight, S.ucIpmPotatoLateBlight],
  },
  "Tomato — Leaf Mold": {
    label: "Tomato — Leaf Mold", crop: "Tomato", condition: "Leaf mold",
    healthy: false, type: "fungal", pathogen: "Passalora fulva (Fulvia fulva)",
    symptoms: [
      "Pale yellow spots on upper leaf surfaces with olive-green to grey-brown velvety mould directly underneath.",
      "Starts on older leaves; severe cases yellow, curl and drop leaves, weakening the plant.",
    ],
    causes: "Fungal disease of humid, poorly ventilated conditions — classic in greenhouses/tunnels and dense field canopies with long leaf wetness.",
    prevention: [
      "Ventilate greenhouses/tunnels, space and prune plants for airflow, and avoid overhead watering.",
      "Use resistant varieties where leaf mold is a recurring greenhouse problem.",
      "Remove crop debris and disinfect greenhouse surfaces between crops.",
    ],
    controls: [
      "Lower humidity first (ventilation, spacing, base watering) and remove heavily infected leaves.",
      "Registered fungicides are a supplement, not a substitute for humidity control — per local label and expert advice.",
    ],
    expert: "Seek an expert if mold spreads through a tunnel/greenhouse crop despite ventilation.",
    summaryUr: "Tamatar leaf mold zyada nami aur band hawa mein hoti hai: patte ke upar peelay dhabbay aur neeche zaitooni phaphundi. Hawa ka guzar aur nami kam karna sab se ahem ilaaj hai.",
    keywords: ["tomato leaf mold", "leaf mould tomato", "tamatar phaphundi", "fulvia"],
    sources: PV,
  },
  "Tomato — Septoria leaf spot": {
    label: "Tomato — Septoria leaf spot", crop: "Tomato", condition: "Septoria leaf spot",
    healthy: false, type: "fungal", pathogen: "Septoria lycopersici",
    symptoms: [
      "Many small circular spots with dark borders and pale/tan centres (tiny black dots may appear in centres), starting on lower leaves.",
      "Spots merge, leaves yellow and drop from the bottom up, exposing fruit to sunscald; fruit itself is rarely spotted.",
    ],
    causes: "Fungal disease surviving in tomato debris and nightshade weeds; rain splash spreads it upward in warm, wet weather, typically as fruit begins to set.",
    prevention: [
      "Rotate away from tomato for 2–3 years; remove debris and nightshade weeds.",
      "Mulch against soil splash, stake plants, prune lower leaves, water at the base.",
      "Do not work plants while foliage is wet.",
    ],
    controls: [
      "Remove heavily spotted lower leaves in dry weather and destroy them.",
      "Protectant fungicides are used where Septoria recurs — only per local label and extension advice.",
    ],
    expert: "Seek an expert if defoliation is rapid or spots cannot be told apart from early/late blight.",
    summaryUr: "Tamatar Septoria mein neeche walay patton par bohat se chhote dhabbay halke darmiyan ke saath bante hain aur pattay girte jate hain. Bimar pattay saaf karen, mulch lagayen aur paani jarron mein den.",
    keywords: ["septoria", "tomato septoria", "tamatar septoria", "septoria leaf spot"],
    sources: [...PV, S.umnEarlyBlight],
  },
  "Tomato — Spider mites Two-spotted spider mite": {
    label: "Tomato — Spider mites Two-spotted spider mite", crop: "Tomato", condition: "Two-spotted spider mite (pest, not a disease)",
    healthy: false, type: "pest", pathogen: "Tetranychus urticae (mite pest)",
    symptoms: [
      "Fine yellow/white speckling (stippling) on leaves, starting on lower leaves; leaves turn bronze, dry and drop.",
      "Tiny moving specks and fine webbing on leaf undersides — tap a leaf over white paper to see mites move.",
    ],
    causes: "A mite pest, not a pathogen. Hot, dry, dusty conditions and drought-stressed plants trigger outbreaks; broad-spectrum insecticide sprays often make it worse by killing predatory mites/insects.",
    prevention: [
      "Keep plants evenly watered and mulched; reduce dust on paths/foliage.",
      "Inspect transplants and leaf undersides weekly in hot weather.",
      "Avoid unnecessary broad-spectrum insecticides to protect natural predators.",
    ],
    controls: [
      "Forceful water sprays aimed at leaf undersides dislodge mites on small plantings; repeat every few days.",
      "Conserve/release predatory mites where available; insecticidal soap/horticultural oil only per local label, with full underside coverage, confirmed with an expert.",
    ],
    expert: "Seek an expert if webbing covers growing tips or bronzing spreads despite water sprays — miticide choice and resistance management need local advice.",
    summaryUr: "Tamatar par spider mite ek keera hai, bimari nahi: patton par bareek peelay nukte, kansi jaisa rang aur neeche bareek jaala banta hai. Garam khushk mausam mein phailta hai; patton ke neeche zor se paani maren aur poday ko paani ki kami na honay den.",
    keywords: ["spider mite", "spider mites", "tamatar mite", "makri keera", "tetranychus", "webbing"],
    sources: PV,
  },
  "Tomato — Target Spot": {
    label: "Tomato — Target Spot", crop: "Tomato", condition: "Target spot",
    healthy: false, type: "fungal", pathogen: "Corynespora cassiicola",
    symptoms: [
      "Brown spots with concentric rings and yellow halos on leaves — similar to early blight but spots can be smaller and more numerous, including on upper leaves.",
      "Severe cases cause heavy defoliation; fruit can develop sunken spots with dark centres.",
    ],
    causes: "Fungal disease favoured by warm, humid weather and long leaf wetness; it survives in crop debris and has a wide host range.",
    prevention: [
      "Rotate crops, remove debris, and use clean transplants.",
      "Space/stake for airflow, mulch, and water at the base.",
      "Avoid working plants while wet.",
    ],
    controls: [
      "Remove heavily infected leaves and debris; protect healthy upper foliage.",
      "Protectant fungicides are used in commercial production — only per local label and expert advice, especially to distinguish it from early blight.",
    ],
    expert: "Seek an expert for confirmation — target spot is easily confused with early blight and bacterial spot, and management timing differs.",
    summaryUr: "Tamatar target spot mein patton par chakkar walay bhooray dhabbay bante hain jo early blight se milte julte hain. Safai, hawa ka guzar aur jarron mein paani madad karta hai; tasdeeq ke liye expert ko dikhayen.",
    keywords: ["target spot tomato", "tamatar target spot", "corynespora"],
    sources: PV,
  },
  "Tomato — Tomato Yellow Leaf Curl Virus": {
    label: "Tomato — Tomato Yellow Leaf Curl Virus", crop: "Tomato", condition: "Tomato yellow leaf curl virus (TYLCV)",
    healthy: false, type: "viral", pathogen: "Tomato yellow leaf curl virus, spread by whitefly (Bemisia tabaci)",
    symptoms: [
      "Upward curling/cupping of leaflets with yellowing at leaf edges; plants stunt with shortened internodes.",
      "Flowers drop and fruit set collapses, especially when young plants are infected.",
    ],
    causes: "Viral disease transmitted by whiteflies; there is no cure for an infected plant. Risk is highest where whitefly populations build up on tomato and weed hosts in warm weather.",
    prevention: [
      "Use TYLCV-resistant tomato varieties where the virus is common — the strongest defence.",
      "Protect seedlings with insect-proof netting, reflective mulch where locally advised, and remove weed hosts.",
      "Monitor/manage whitefly early with local extension guidance; remove infected plants promptly.",
    ],
    controls: [
      "Remove and destroy infected plants (bag them so whiteflies do not scatter) to protect healthy plants.",
      "No spray cures the virus; insecticide decisions target the whitefly vector only and need expert/label guidance.",
    ],
    expert: "Seek an expert if curling/yellowing spreads through young plants — variety choice and whitefly management decide the next crop.",
    summaryUr: "Tamatar yellow leaf curl virus safed makkhi (whitefly) se phailta hai: pattay upar murte hain, kinare peelay hote hain aur poda ruk jata hai. Is ka ilaaj nahi; bimar poday ukhaaren, resistant variety lagayen aur safed makkhi par qaboo rakhen.",
    keywords: ["yellow leaf curl", "tylcv", "tamatar peela patta murna", "whitefly virus", "safed makkhi"],
    sources: [...PV, S.umnTomatoViruses],
  },
  "Tomato — Tomato mosaic virus": {
    label: "Tomato — Tomato mosaic virus", crop: "Tomato", condition: "Tomato mosaic virus (ToMV)",
    healthy: false, type: "viral", pathogen: "Tomato mosaic virus (ToMV)",
    symptoms: [
      "Mottled light/dark green mosaic pattern on leaves, leaf distortion/narrowing, and stunting when infected young.",
      "Uneven fruit ripening and reduced yield; symptoms vary with variety and temperature.",
    ],
    causes: "Viral disease spread mainly by contact — hands, tools, stakes and infected seed/debris. It is very stable and survives in dried plant material. There is no cure for an infected plant; lab testing confirms which virus it is.",
    prevention: [
      "Use certified virus-free seed and resistant varieties (ToMV resistance codes on seed packets).",
      "Wash hands and disinfect tools/stakes, especially after handling infected plants or tobacco products.",
      "Remove infected plants and debris; do not save seed from infected crops.",
    ],
    controls: [
      "Remove and destroy infected plants carefully to limit contact spread to healthy ones.",
      "No spray cures ToMV; focus on hygiene, clean seed and resistant varieties next crop.",
    ],
    expert: "Seek an expert/lab test if mosaic symptoms spread — several tomato viruses look alike and seed/variety decisions depend on which one it is.",
    summaryUr: "Tamatar mosaic virus se patton par halka-gehra hara mosaic naqsha banta hai aur poda ruk jata hai. Yeh haathon aur auzaaron se phailta hai; bimar poday ukhaaren, haath aur auzaar saaf rakhen, resistant variety lagayen.",
    keywords: ["mosaic virus tomato", "tomv", "tamatar mosaic", "mosaic naqsha"],
    sources: [...PV, S.umnTomatoViruses],
  },
  "Tomato — Healthy": {
    label: "Tomato — Healthy", crop: "Tomato", condition: "Healthy",
    healthy: true, type: "healthy",
    symptoms: ["No disease pattern detected on this leaf — even green colour without spots, mould, curling or mosaic."],
    causes: "A healthy leaf; most tomato leaf diseases start low on the plant or after wet weather, so keep scouting.",
    prevention: [
      "Mulch, stake, prune lower leaves and water at the base in the morning.",
      "Rotate tomato beds 2–3 years and clear debris at season end.",
      "Inspect leaf undersides weekly for mites/whitefly and lower leaves for spots.",
    ],
    controls: ["No treatment needed. Keep scouting weekly."],
    expert: "Seek an expert if spots, curling, mosaic pattern or webbing appear on many leaves.",
    summaryUr: "Tamatar ka patta sehatmand hai. Koi ilaaj nahi chahiye; mulch lagayen, paani jarron mein den aur har haftay neeche walay pattay check karen.",
    keywords: ["tomato healthy", "tamatar sehatmand", "tamatar theek"],
    sources: PV,
  },
};

export const KB_LABELS = Object.keys(KB);

/* Normalise any label form to an alphanumeric key so display labels
 * ("Pepper bell — Bacterial spot"), raw dataset labels
 * ("Pepper,_bell___Bacterial_spot") and loose user text all match. */
export function normalizeLabelKey(value) {
  return String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
}

const KB_INDEX = new Map(KB_LABELS.map((label) => [normalizeLabelKey(label), KB[label]]));

/* Look up a KB entry by display label, raw PlantVillage label, or a
 * close variant. Returns null when unknown — callers must show an
 * honest "no guidance available" state, never invent one. */
export function getKbEntry(label) {
  if (!label) return null;
  if (KB[label]) return KB[label];
  return KB_INDEX.get(normalizeLabelKey(label)) || null;
}

/* Roman Urdu / English crop aliases for chat retrieval. */
export const CROP_ALIASES = [
  { crop: "Tomato", terms: ["tomato", "tamatar", "tamaatar"] },
  { crop: "Potato", terms: ["potato", "aalu", "alu", "aaloo"] },
  { crop: "Corn (maize)", terms: ["corn", "maize", "makai", "makki"] },
  { crop: "Apple", terms: ["apple", "seb", "saib"] },
  { crop: "Grape", terms: ["grape", "angoor", "angur"] },
  { crop: "Orange", terms: ["orange", "citrus", "santra", "malta", "kinnow", "lemon", "nimbu"] },
  { crop: "Peach", terms: ["peach", "aaroo", "aaru", "arhu"] },
  { crop: "Pepper bell", terms: ["pepper", "bell pepper", "shimla mirch", "shimla", "mirch"] },
  { crop: "Cherry (including sour)", terms: ["cherry"] },
  { crop: "Strawberry", terms: ["strawberry"] },
  { crop: "Squash", terms: ["squash", "kaddu", "kaddoo"] },
  { crop: "Blueberry", terms: ["blueberry"] },
  { crop: "Raspberry", terms: ["raspberry"] },
  { crop: "Soybean", terms: ["soybean", "soya"] },
];

/* Generic condition terms (EN + Roman Urdu) mapped to condition text
 * fragments, so "tamatar par safed phaphundi" style queries can match
 * even when the exact disease name is not used. Deliberately
 * conservative: generic terms alone never produce a diagnosis, they
 * only rank KB entries for an information answer. */
export const CONDITION_ALIASES = [
  { fragment: "powdery mildew", terms: ["powdery mildew", "safed phaphundi", "safed powder", "white powder"] },
  { fragment: "late blight", terms: ["late blight"] },
  { fragment: "early blight", terms: ["early blight"] },
  { fragment: "bacterial spot", terms: ["bacterial spot", "bacteria ke dhabbay"] },
  { fragment: "black rot", terms: ["black rot", "kaala sarna", "kala sarna"] },
  { fragment: "rust", terms: ["rust", "zang"] },
  { fragment: "mosaic", terms: ["mosaic"] },
  { fragment: "yellow leaf curl", terms: ["yellow leaf curl", "peela patta murna", "patta murna", "leaf curl"] },
  { fragment: "spider mite", terms: ["spider mite", "mite", "makri", "jaala", "webbing"] },
  { fragment: "leaf mold", terms: ["leaf mold", "leaf mould"] },
  { fragment: "septoria", terms: ["septoria"] },
  { fragment: "target spot", terms: ["target spot"] },
  { fragment: "scab", terms: ["scab"] },
  { fragment: "esca", terms: ["esca", "black measles"] },
  { fragment: "leaf scorch", terms: ["leaf scorch", "patta jalna"] },
  { fragment: "gray leaf spot", terms: ["gray leaf spot", "grey leaf spot", "cercospora"] },
  { fragment: "northern leaf blight", terms: ["northern leaf blight", "northern blight"] },
  { fragment: "healthy", terms: ["healthy", "sehatmand", "theek hai", "sahi hai"] },
];

/* Score KB entries against a free-text query (EN / Roman Urdu).
 * Returns [{ entry, score }] sorted desc, score > 0 only. */
export function searchKb(query) {
  const q = ` ${String(query || "").toLowerCase()} `;
  if (!q.trim()) return [];
  const cropHits = new Set(
    CROP_ALIASES.filter((c) => c.terms.some((t) => q.includes(t))).map((c) => c.crop)
  );
  const condHits = CONDITION_ALIASES.filter((c) => c.terms.some((t) => q.includes(t)));
  const scored = [];
  for (const entry of Object.values(KB)) {
    let score = 0;
    for (const kw of entry.keywords) if (q.includes(kw)) score += kw.includes(" ") ? 6 : 3;
    if (cropHits.has(entry.crop)) score += 2;
    for (const c of condHits) {
      if (entry.condition.toLowerCase().includes(c.fragment)) score += 4;
    }
    if (q.includes(entry.condition.toLowerCase())) score += 5;
    if (score > 0) scored.push({ entry, score });
  }
  return scored.sort((a, b) => b.score - a.score);
}

export function entriesForCrop(crop) {
  return Object.values(KB).filter((e) => e.crop === crop);
}
