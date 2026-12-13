// QEN.US link table — the outside sites each menu word opens.
// Each entry: [site name, one-line note, URL (built for the chosen city)]. The first entry opens when the menu word is clicked.
// If a site changes its address, edit only that line here.

export const REGION_INFO = {
  nyc: { cl: "newyork",      place: "New York, NY",      zil: "New-York,-NY",      eb: "ny--new-york",      reddit: "nyc" },
  la:  { cl: "losangeles",   place: "Los Angeles, CA",   zil: "Los-Angeles,-CA",   eb: "ca--los-angeles",   reddit: "LosAngeles" },
  chi: { cl: "chicago",      place: "Chicago, IL",       zil: "Chicago,-IL",       eb: "il--chicago",       reddit: "chicago" },
  hou: { cl: "houston",      place: "Houston, TX",       zil: "Houston,-TX",       eb: "tx--houston",       reddit: "houston" },
  phx: { cl: "phoenix",      place: "Phoenix, AZ",       zil: "Phoenix,-AZ",       eb: "az--phoenix",       reddit: "phoenix" },
  phl: { cl: "philadelphia", place: "Philadelphia, PA",  zil: "Philadelphia,-PA",  eb: "pa--philadelphia",  reddit: "philadelphia" },
  dal: { cl: "dallas",       place: "Dallas, TX",        zil: "Dallas,-TX",        eb: "tx--dallas",        reddit: "Dallas" },
  sa:  { cl: "sanantonio",   place: "San Antonio, TX",   zil: "San-Antonio,-TX",   eb: "tx--san-antonio",   reddit: "sanantonio" },
  fw:  { cl: "dallas",       place: "Fort Worth, TX",    zil: "Fort-Worth,-TX",    eb: "tx--fort-worth",    reddit: "FortWorth" },
  sd:  { cl: "sandiego",     place: "San Diego, CA",     zil: "San-Diego,-CA",     eb: "ca--san-diego",     reddit: "sandiego" },
  sf:  { cl: "sfbay",        place: "San Francisco, CA", zil: "San-Francisco,-CA", eb: "ca--san-francisco", reddit: "bayarea" },
  sea: { cl: "seattle",      place: "Seattle, WA",       zil: "Seattle,-WA",       eb: "wa--seattle",       reddit: "Seattle" },
  atl: { cl: "atlanta",      place: "Atlanta, GA",       zil: "Atlanta,-GA",       eb: "ga--atlanta",       reddit: "Atlanta" },
  mia: { cl: "miami",        place: "Miami, FL",         zil: "Miami,-FL",         eb: "fl--miami",         reddit: "Miami" },
  bos: { cl: "boston",       place: "Boston, MA",        zil: "Boston,-MA",        eb: "ma--boston",        reddit: "boston" },
  dc:  { cl: "washingtondc", place: "Washington, DC",    zil: "Washington,-DC",    eb: "dc--washington",    reddit: "washingtondc" },
  den: { cl: "denver",       place: "Denver, CO",        zil: "Denver,-CO",        eb: "co--denver",        reddit: "Denver" },
  lv:  { cl: "lasvegas",     place: "Las Vegas, NV",     zil: "Las-Vegas,-NV",     eb: "nv--las-vegas",     reddit: "vegas" },
  oc:  { cl: "orangecounty", place: "Orange County, CA", zil: "Orange-County,-CA", eb: "ca--irvine",        reddit: "orangecounty" },
  ie:  { cl: "inlandempire", place: "Riverside, CA",     zil: "Riverside,-CA",     eb: "ca--riverside",     reddit: "InlandEmpire" }
};
export const DEFAULT_REGION = "nyc";

const E = encodeURIComponent;
// URL builders
const CL   = (code, q) => r => `https://${r.cl}.craigslist.org/search/${code}` + (q ? `?query=${E(q)}` : "");
const IND  = q => r => `https://www.indeed.com/jobs?q=${E(q)}&l=${E(r.place)}`;
const YELP = q => r => `https://www.yelp.com/search?find_desc=${E(q)}&find_loc=${E(r.place)}`;
const ZR   = () => r => `https://www.zillow.com/homes/for_rent/${r.zil}_rb/`;
const ZB   = () => r => `https://www.zillow.com/homes/${r.zil}_rb/`;
const EB   = (kw) => r => `https://www.eventbrite.com/d/${r.eb}/${kw ? E(kw) + "/" : "events/"}`;
const MU   = q => () => `https://www.meetup.com/find/?keywords=${E(q)}`;
const OU   = q => () => `https://offerup.com/search?q=${E(q)}`;
const FBM  = q => () => `https://www.facebook.com/marketplace/search/?query=${E(q)}`;
const EBAY = q => () => `https://www.ebay.com/sch/i.html?_nkw=${E(q)}`;
const AMZ  = q => () => `https://www.amazon.com/s?k=${E(q)}&tag=sale4all0b20-20`;
const AMZ10 = q => () => `https://www.amazon.com/s?k=${E(q)}&rh=p_36%3A1-1000&tag=sale4all0b20-20`;
const CL10 = code => r => `https://${r.cl}.craigslist.org/search/${code}?max_price=10`;
const EBAY10 = q => () => `https://www.ebay.com/sch/i.html?_nkw=${E(q)}&_udhi=10&LH_BIN=1`;
const GG   = q => r => `https://www.google.com/search?q=${E(q + " near " + r.place)}`;
const RED  = () => r => `https://www.reddit.com/r/${r.reddit}/`;
const UP   = q => () => `https://www.upwork.com/nx/search/jobs/?q=${E(q)}`;
const FIV  = q => () => `https://www.fiverr.com/search/gigs?query=${E(q)}`;
const FIX  = url => () => url;

const AMZ_NOTE = "Amazon (affiliate link)";

export const LINKS = {
  // ── AI ──
  ai_meetups:   [["Meetup", "find AI meetups", MU("artificial intelligence")], ["Eventbrite", "AI events in your city", EB("ai")]],
  ai_events:    [["Eventbrite", "AI events and talks in your city", EB("ai")], ["Meetup", "AI meetup calendar", MU("AI")]],
  ai_qna:       [["Reddit r/ChatGPT", "ChatGPT questions and tips", FIX("https://www.reddit.com/r/ChatGPT/")], ["Reddit r/artificial", "general AI questions", FIX("https://www.reddit.com/r/artificial/")]],
  ai_prompts:   [["Reddit r/PromptEngineering", "prompt writing tips", FIX("https://www.reddit.com/r/PromptEngineering/")], ["PromptHero", "image prompt library", FIX("https://prompthero.com/")]],
  ai_showcase:  [["Midjourney Explore", "browse AI art", FIX("https://www.midjourney.com/explore")], ["Reddit r/aiArt", "show off AI work", FIX("https://www.reddit.com/r/aiArt/")]],
  ai_beginners: [["Elements of AI", "free intro to AI", FIX("https://www.elementsofai.com/")], ["Google AI Essentials", "Google's AI basics course", FIX("https://grow.google/ai-essentials/")]],
  ai_debate:    [["Hacker News", "tech and AI discussion", FIX("https://news.ycombinator.com/")], ["Reddit r/singularity", "the future of AI", FIX("https://www.reddit.com/r/singularity/")]],
  ai_free:      [["Reddit r/artificial", "anything AI", FIX("https://www.reddit.com/r/artificial/")]],

  ai_chat:      [["Top 10 AI Websites", "most visited AI sites", FIX("ten.html?top=ai-websites")], ["ChatGPT, Gemini, Claude and more", "ChatGPT, Gemini, Claude and more", FIX("ai.html#chat")]],
  ai_apps:      [["Top 10 AI Phone Apps", "most used AI phone apps", FIX("ten.html?top=ai-phone-apps")]],
  ai_writing:   [["writing and translation tools", "DeepL, Grammarly and more", FIX("ai.html#text")]],
  ai_translate: [["DeepL", "natural translation", FIX("https://www.deepl.com/")], ["Google Translate", "free translation", FIX("https://translate.google.com/")]],
  ai_image:     [["image tools", "Canva, Midjourney and more", FIX("ai.html#image")]],
  ai_video:     [["video tools", "CapCut, Runway and more", FIX("ai.html#video")]],
  ai_audio:     [["ElevenLabs", "AI voices", FIX("https://elevenlabs.io/")], ["Suno", "make songs with AI", FIX("https://suno.com/")]],

  ai_dev:         [["Indeed", "AI / ML engineer jobs", IND("machine learning engineer")], ["LinkedIn", "AI engineering jobs", FIX("https://www.linkedin.com/jobs/search/?keywords=machine%20learning")]],
  ai_data:        [["DataAnnotation", "AI training-data work", FIX("https://www.dataannotation.tech/")], ["Outlier", "AI training-data work", FIX("https://outlier.ai/")]],
  ai_prompt_work: [["Upwork", "prompt engineering gigs", UP("prompt engineering")]],
  ai_content:     [["Upwork", "AI content jobs", UP("ai content")], ["Fiverr", "AI content gigs", FIV("ai content")]],
  ai_side:        [["Fiverr", "side gigs using AI", FIV("ai")], ["Upwork", "AI side gigs", UP("ai")]],
  ai_freelance:   [["Upwork", "AI freelance jobs", UP("artificial intelligence")], ["Fiverr", "AI freelancers", FIV("artificial intelligence")]],
  ai_parttime:    [["Indeed", "part-time AI jobs", IND("AI part time")]],
  ai_jobs_etc:    [["Indeed", "all AI-related jobs", IND("artificial intelligence")]],

  ai_sell_prompts:   [["PromptBase", "buy and sell prompts", FIX("https://promptbase.com/")]],
  ai_sell_art:       [["Etsy", "AI and digital art", FIX("https://www.etsy.com/search?q=ai%20digital%20art")]],
  ai_sell_music:     [["Suno", "make and share AI music", FIX("https://suno.com/")]],
  ai_sell_templates: [["Gumroad", "AI templates", FIX("https://gumroad.com/discover?query=ai%20templates")]],
  ai_sell_ebooks:    [[AMZ_NOTE, "books on AI", AMZ("artificial intelligence books")]],
  ai_sell_courses:   [["Udemy", "AI courses", FIX("https://www.udemy.com/courses/search/?q=artificial%20intelligence")], ["Coursera", "AI courses", FIX("https://www.coursera.org/search?query=artificial%20intelligence")]],
  ai_sell_gpu:       [[AMZ_NOTE, "graphics cards (GPU)", AMZ("nvidia rtx graphics card")], ["eBay", "used graphics cards", EBAY("nvidia rtx")]],
  ai_market_etc:     [["Gumroad", "AI digital products", FIX("https://gumroad.com/discover?query=ai")]],

  ai_lessons:         [["Coursera", "AI courses", FIX("https://www.coursera.org/search?query=artificial%20intelligence")], ["DeepLearning.AI", "short AI courses", FIX("https://www.deeplearning.ai/")]],
  ai_web:             [["Get a website", "we build it, build it free yourself, or hire a freelancer", FIX("web.html")], ["Fiverr", "hire website builders", FIV("small business website")]],
  ai_video_prod:      [["Fiverr", "hire AI video makers", FIV("ai video")]],
  ai_automation:      [["Zapier", "automation", FIX("https://zapier.com/")], ["Make", "automation", FIX("https://www.make.com/")], ["n8n", "automation (free self-hosted)", FIX("https://n8n.io/")]],
  ai_translation_svc: [["DeepL", "AI translation", FIX("https://www.deepl.com/")]],
  ai_consult:         [["Upwork", "find an AI consultant", UP("ai consultant")]],

  tutor_ai:       [["QEN.US tutors", "learn AI 1:1 over Zoom", FIX("tutors.html#ai")]],
  tutor_english:  [["QEN.US tutors", "English lessons over Zoom", FIX("tutors.html#english")], ["italki", "1:1 English tutors", FIX("https://www.italki.com/en/teachers/english")], ["Preply", "1:1 English tutors", FIX("https://preply.com/en/online/english-tutors")]],
  tutor_spanish:  [["QEN.US tutors", "Spanish lessons over Zoom", FIX("tutors.html#spanish")], ["italki", "1:1 Spanish tutors", FIX("https://www.italki.com/en/teachers/spanish")], ["Preply", "1:1 Spanish tutors", FIX("https://preply.com/en/online/spanish-tutors")]],
  tutor_other:    [["QEN.US tutors", "more languages over Zoom", FIX("tutors.html#other")], ["italki", "tutors for 150+ languages", FIX("https://www.italki.com/")], ["Preply", "tutors for many languages", FIX("https://preply.com/")]],
  tutor_join:     [["Become a tutor", "list your Zoom lessons on QEN.US", FIX("tutors.html#join")]],

  ai_news:     [["Google News", "latest AI news", FIX("https://news.google.com/search?q=artificial%20intelligence")], ["The Verge AI", "AI tech news", FIX("https://www.theverge.com/ai-artificial-intelligence")]],
  ai_products: [["Product Hunt", "new AI products", FIX("https://www.producthunt.com/")]],
  ai_notice:   [["QEN.US help", "notices and help", FIX("info.html")]],

  // ── Everyday life ──
  unclaimed: [["MissingMoney.com", "search unclaimed money in many states at once (free)", FIX("https://www.missingmoney.com/")], ["Unclaimed.org", "your state's official unclaimed property office, incl. old savings bonds", FIX("https://unclaimed.org/")]],
  benefits:  [["USA.gov benefit finder", "see which government benefits you may qualify for", FIX("https://www.usa.gov/benefit-finder")], ["Benefits.gov", "official benefits questionnaire", FIX("https://www.benefits.gov/")]],
  free_tax:  [["IRS Free File", "file your federal taxes free", FIX("https://www.irs.gov/filing/free-file-do-your-federal-taxes-for-free")], ["IRS VITA", "free in-person tax help near you", FIX("https://www.irs.gov/vita")]],
  eitc:      [["IRS EITC Assistant", "check if you qualify for the Earned Income Tax Credit", FIX("https://www.irs.gov/eitcassistant")]],
  bill_help: [["Energy bill help", "LIHEAP and weatherization help (USA.gov)", FIX("https://www.usa.gov/help-with-energy-bills")], ["Lifeline", "discount on phone or internet service", FIX("https://www.lifelinesupport.org/")], ["Phone & internet bill help", "USA.gov guide", FIX("https://www.usa.gov/help-with-phone-internet-bills")]],
  cut_bills: [["AI chat assistants", "paste your bills and ask AI where to save", FIX("ai.html#chat")], ["Energy bill help", "programs that lower heating and cooling costs", FIX("https://www.usa.gov/help-with-energy-bills")]],

  meetups:    [["Meetup", "groups and hobbies", MU("social")], ["Craigslist", "activities", CL("act")], ["Google", "find local groups", GG("local social groups")]],
  events:     [["Eventbrite", "events in your city", EB()], ["Craigslist", "events", CL("eee")]],
  church:     [["Google", "find a church", GG("churches")], ["Yelp", "find a church", YELP("church")]],
  volunteer:  [["VolunteerMatch", "find volunteer work", FIX("https://www.volunteermatch.org/")], ["Craigslist", "volunteers", CL("vol")]],
  lost_found: [["Craigslist", "lost & found", CL("laf")], ["PawBoost", "lost pets", FIX("https://www.pawboost.com/")]],
  local_news: [["Google News", "news for your city", r => `https://news.google.com/search?q=${E(r.place)}`], ["Nextdoor", "neighborhood news", FIX("https://nextdoor.com/")]],
  pets:       [["Petfinder", "pet adoption", FIX("https://www.petfinder.com/")], ["Craigslist", "pets", CL("pet")], ["Yelp", "vets and grooming", YELP("pet grooming")]],
  free_board: [["Reddit", "your city's forum", RED()]],

  restaurants:      [["Yelp", "restaurants", YELP("restaurants")], ["Google", "search restaurants", GG("restaurants")]],
  quick_eats:       [["Yelp", "quick eats & takeout", YELP("fast food takeout")], ["Google", "search quick eats", GG("quick eats takeout")]],
  grocery:          [["Yelp", "grocery stores", YELP("grocery")], ["Google", "search grocery stores", GG("grocery stores")]],
  bakeries:         [["Yelp", "bakeries", YELP("bakeries")], ["Google", "search bakeries", GG("bakeries")]],
  pharmacies:       [["Yelp", "pharmacies", YELP("pharmacy")], ["Google", "search pharmacies", GG("pharmacies")]],
  gas_stations:     [["Google", "gas stations near you", GG("gas stations")], ["Yelp", "gas stations", YELP("gas stations")]],
  laundry:          [["Yelp", "laundry & dry cleaners", YELP("dry cleaning laundry")], ["Google", "search laundromats", GG("laundromat dry cleaner")]],
  medical_supplies: [["Yelp", "medical supply stores", YELP("medical supplies")], ["Google", "search medical supplies", GG("medical supply store")]],

  rent:            [["Zillow", "rental listings", ZR()], ["Craigslist", "apartments and houses", CL("apa")], ["Apartments.com", "apartments for rent", FIX("https://www.apartments.com/")], ["Google", "search rentals", GG("apartments for rent")]],
  roommates:       [["Craigslist", "rooms and shares", CL("roo")], ["Roomies", "find roommates", FIX("https://www.roomies.com/")], ["Google", "search roommates", GG("roommate wanted")]],
  real_estate:     [["Zillow", "homes for sale", ZB()], ["Redfin", "homes for sale", FIX("https://www.redfin.com/")], ["Realtor.com", "homes for sale", FIX("https://www.realtor.com/")], ["Google", "search homes", GG("homes for sale")]],
  commercial:      [["LoopNet", "commercial space", FIX("https://www.loopnet.com/")], ["Craigslist", "office & commercial", CL("off")], ["Google", "search commercial space", GG("commercial space for lease")]],
  short_term:      [["Furnished Finder", "furnished stays", FIX("https://www.furnishedfinder.com/")], ["Airbnb", "monthly stays", FIX("https://www.airbnb.com/")], ["Craigslist", "sublets", CL("sub")]],
  parking:         [["Neighbor", "rent parking", FIX("https://www.neighbor.com/")], ["Google", "parking garages & lots", GG("parking garage")]],
  self_storage:    [["SpareFoot", "self storage", FIX("https://www.sparefoot.com/")], ["Google", "self storage", GG("self storage")]],
  parking_storage: [["Neighbor", "rent parking or storage", FIX("https://www.neighbor.com/")], ["SpareFoot", "self storage", FIX("https://www.sparefoot.com/")], ["Craigslist", "parking & storage", CL("prk")]],

  office:              [["Indeed", "office / admin", IND("office assistant")], ["Craigslist", "office / admin", CL("ofc")]],
  restaurant:          [["Indeed", "food & hospitality", IND("restaurant")], ["Craigslist", "food & hospitality", CL("fbh")]],
  it_dev:              [["Indeed", "software / IT", IND("software developer")], ["LinkedIn", "tech jobs", FIX("https://www.linkedin.com/jobs/search/?keywords=software%20developer")], ["Craigslist", "software jobs", CL("sof")]],
  sales:               [["Indeed", "sales", IND("sales")], ["Craigslist", "sales jobs", CL("sls")]],
  driving:             [["Indeed", "driving & delivery", IND("delivery driver")], ["Craigslist", "transportation jobs", CL("trp")]],
  construction:        [["Indeed", "construction", IND("construction")], ["Craigslist", "skilled trades", CL("trd")]],
  parttime:            [["Indeed", "part-time", IND("part time")], ["Craigslist", "part-time", CL("jjj", "part time")]],
  employment_agencies: [["Indeed", "staffing & employment agencies", IND("staffing agency")], ["Google", "employment agencies", GG("employment agency")]],
  jobs_etc:            [["Indeed", "all jobs", IND("")], ["Craigslist", "all jobs", CL("jjj")]],

  // ── everything under $10 ──
  u10_amazon:  [[AMZ_NOTE, "deals under $10", AMZ10("deals")], [AMZ_NOTE, "best sellers under $10", AMZ10("best sellers")], ["Five Below", "most items $5 and under", FIX("https://www.fivebelow.com/")], ["Dollar Tree", "dollar store, online", FIX("https://www.dollartree.com/")]],
  u10_kitchen: [[AMZ_NOTE, "kitchen gadgets under $10", AMZ10("kitchen gadgets")], [AMZ_NOTE, "home organization under $10", AMZ10("home organization")]],
  u10_beauty:  [[AMZ_NOTE, "skincare under $10", AMZ10("skincare")], [AMZ_NOTE, "makeup under $10", AMZ10("makeup")]],
  u10_tech:    [[AMZ_NOTE, "phone accessories under $10", AMZ10("phone accessories")], [AMZ_NOTE, "charging cables under $10", AMZ10("usb c cable")]],
  u10_gifts:   [[AMZ_NOTE, "gifts under $10", AMZ10("gifts")], [AMZ_NOTE, "stocking stuffers under $10", AMZ10("stocking stuffers")]],
  u10_local:   [["Craigslist", "for sale near you, $10 and under", CL10("sss")], ["Craigslist", "free stuff near you", CL("zip")]],
  u10_ebay:    [["eBay", "buy it now, $10 and under", EBAY10("deals")]],
  u10_free:    [["Craigslist", "free stuff", CL("zip")], ["Freecycle", "free stuff", FIX("https://www.freecycle.org/")], ["Buy Nothing", "local gift groups", FIX("https://buynothingproject.org/")]],
  // ── gadgets & value top 10 (fallback if a Top 10 list is missing) ──
  v10_food:    [["DietaryGuidelines.gov", "healthy eating basics", FIX("https://www.dietaryguidelines.gov/")]],
  v10_supp:    [["NIH Office of Dietary Supplements", "fact sheets on vitamins and supplements", FIX("https://ods.od.nih.gov/")]],
  v10_new:     [["Amazon", "Movers & Shakers", FIX("https://www.amazon.com/gp/movers-and-shakers?tag=sale4all0b20-20")]],
  v10_kitchen: [["Amazon", "kitchen best sellers", FIX("https://www.amazon.com/Best-Sellers-Home-Kitchen/zgbs/home-garden?tag=sale4all0b20-20")]],
  v10_beauty:  [["Amazon", "beauty best sellers", FIX("https://www.amazon.com/Best-Sellers-Beauty/zgbs/beauty?tag=sale4all0b20-20")]],
  v10_gadgets: [["Amazon", "smart home best sellers", AMZ("smart home")]],
  v10_desk:    [["Amazon", "computer accessories best sellers", AMZ("computer accessories")]],
  v10_tech:    [["Amazon", "electronics best sellers", FIX("https://www.amazon.com/Best-Sellers-Electronics/zgbs/electronics?tag=sale4all0b20-20")]],

  electronics:  [["OfferUp", "used electronics", OU("electronics")], ["Craigslist", "electronics", CL("ela")], [AMZ_NOTE, "new electronics", AMZ("electronics")], ["eBay", "electronics", EBAY("electronics")]],
  cell_phones:  [["Google", "cell phone stores", GG("cell phone store")], ["OfferUp", "phones", OU("iphone")]],
  furniture:    [["OfferUp", "used furniture", OU("furniture")], ["Craigslist", "furniture", CL("fua")], ["Facebook Marketplace", "furniture", FBM("furniture")], [AMZ_NOTE, "new furniture", AMZ("furniture")]],
  cars:         [["Cars.com", "cars", FIX("https://www.cars.com/")], ["CarGurus", "compare car prices", FIX("https://www.cargurus.com/")], ["Craigslist", "cars", CL("cta")]],
  car_dealers:  [["Cars.com", "car dealers", FIX("https://www.cars.com/")], ["CarGurus", "car dealers", FIX("https://www.cargurus.com/")]],
  used_cars:    [["CarGurus", "used cars", FIX("https://www.cargurus.com/")], ["Craigslist", "used cars", CL("cta")]],
  used_goods:   [["Craigslist", "used goods", CL("sss")], ["OfferUp", "used goods", FIX("https://offerup.com/")]],
  pawn_gold:    [["Yelp", "pawn shops", YELP("pawn shop")], ["Google", "pawn shops", GG("pawn shop")]],
  clothing:     [["Poshmark", "used clothing", FIX("https://poshmark.com/")], ["Craigslist", "clothing", CL("cla")], [AMZ_NOTE, "new clothing", AMZ("clothing")]],
  baby:         [["OfferUp", "used baby gear", OU("baby")], ["Craigslist", "baby & kids", CL("baa")], [AMZ_NOTE, "new baby gear", AMZ("baby essentials")]],
  sports:       [["OfferUp", "used sporting goods", OU("sports")], ["Craigslist", "sporting goods", CL("sga")], [AMZ_NOTE, "new sporting goods", AMZ("sports equipment")]],
  free_stuff:   [["Craigslist", "free stuff", CL("zip")], ["Freecycle", "free stuff", FIX("https://www.freecycle.org/")], ["Buy Nothing", "local gift groups", FIX("https://buynothingproject.org/")]],
  sale_etc:     [["Craigslist", "everything for sale", CL("sss")], ["OfferUp", "everything for sale", FIX("https://offerup.com/")], ["eBay", "everything for sale", FIX("https://www.ebay.com/")]],

  moving:           [["Yelp", "movers", YELP("movers")], ["Thumbtack", "moving quotes", FIX("https://www.thumbtack.com/")]],
  cleaning:         [["Yelp", "house cleaners", YELP("house cleaning")], ["Thumbtack", "cleaning quotes", FIX("https://www.thumbtack.com/")]],
  repair:           [["Yelp", "handyman", YELP("handyman")], ["Angi", "repair pros", FIX("https://www.angi.com/")]],
  appliance_repair: [["Yelp", "appliance repair", YELP("appliance repair")], ["Google", "appliance repair", GG("appliance repair")]],
  auto_repair:      [["Yelp", "auto repair", YELP("auto repair")], ["Google", "auto repair", GG("auto repair")]],
  tire_shops:       [["Yelp", "tire shops", YELP("tire shop")], ["Google", "tire shops", GG("tire shop")]],
  car_wash:         [["Yelp", "oil change & car wash", YELP("oil change car wash")], ["Google", "oil change & car wash", GG("oil change car wash")]],
  towing:           [["Google", "towing service", GG("towing")], ["Yelp", "towing", YELP("towing")]],
  lessons:          [["Yelp", "tutoring and lessons", YELP("tutoring")], ["Thumbtack", "find lessons", FIX("https://www.thumbtack.com/")]],
  legal_tax:        [["Yelp", "tax accountants", YELP("tax accountant")], ["Avvo", "find a lawyer", FIX("https://www.avvo.com/")], ["IRS Free File", "free tax filing (IRS)", FIX("https://www.irs.gov/filing/free-file-do-your-federal-taxes-for-free")]],
  beauty:           [["Yelp", "beauty & hair salons", YELP("beauty salon")], ["Google", "search beauty salons", GG("beauty salon")]],
  hair_salons:      [["Yelp", "hair salons", YELP("hair salon")], ["Google", "search hair salons", GG("hair salon")]],
  barber_shops:     [["Yelp", "barber shops", YELP("barber shop")], ["Google", "search barber shops", GG("barber shop")]],
  nail_salons:      [["Yelp", "nail salons", YELP("nail salon")], ["Google", "search nail salons", GG("nail salon")]],

  coin_info:   [["QEN coin", "about the coin", FIX("coin.html")]],
  coin_notice: [["QEN coin", "notices", FIX("coin.html")]],
  coin_faq:    [["QEN coin guide", "FAQ", FIX("id.html")]]
};

// links for a category, built for the chosen city
export function linksFor(cat, regionKey) {
  const r = REGION_INFO[regionKey] || REGION_INFO[DEFAULT_REGION];
  return (LINKS[cat] || [])
    .map(([name, note, make]) => ({ name, note, url: make(r) }))
    .filter(x => x.url);
}

export const isExternal = (url) => /^https?:\/\//.test(url);

export function getRegion() {
  try { return localStorage.getItem("qen_region") || DEFAULT_REGION; } catch (e) { return DEFAULT_REGION; }
}
export function setRegion(k) {
  try { if (REGION_INFO[k]) localStorage.setItem("qen_region", k); } catch (e) {}
}
