/* ── ZONES ── */
export const ZONES = [
  {id:"downtown",label:"Downtown Atlanta",short:"Dwtn"},
  {id:"midtown",label:"Midtown",short:"Midtwn"},
  {id:"buckhead",label:"Buckhead",short:"Bkhd"},
  {id:"brookhaven",label:"Brookhaven",short:"Bkhvn"},
  {id:"druid-hills",label:"Druid Hills / VaHi",short:"DH/VaHi"},
  {id:"decatur",label:"Decatur",short:"Dectr"},
  {id:"east-atlanta",label:"East Atlanta / EAV",short:"EAtl"},
  {id:"grant-park",label:"Grant Park / Summerhill",short:"GrPk"},
  {id:"west-end",label:"West End / SWATS",short:"WEnd"},
  {id:"westside",label:"Westside / Bankhead",short:"Wside"},
  {id:"collier-hills",label:"Collier Hills / Howell Mill",short:"CllrH"},
  {id:"sandy-springs",label:"Sandy Springs / Dunwoody",short:"SS/Dun"},
  {id:"roswell",label:"Roswell",short:"Roswl"},
  {id:"alpharetta",label:"Alpharetta / Milton",short:"Alph"},
  {id:"johns-creek",label:"Johns Creek",short:"JCrk"},
  {id:"cumming",label:"Cumming / S. Forsyth",short:"Cum/SFor"},
  {id:"suwanee",label:"Suwanee / Sugar Hill",short:"Swnee"},
  {id:"buford",label:"Buford / Lake Lanier",short:"Buf/LL"},
  {id:"duluth",label:"Duluth",short:"Dlth"},
  {id:"norcross",label:"Norcross / Peachtree Corners",short:"Nrcrs"},
  {id:"chamblee",label:"Chamblee / Doraville",short:"Chmbl"},
  {id:"tucker",label:"Tucker",short:"Tckr"},
  {id:"marietta",label:"Marietta",short:"Mtta"},
  {id:"east-cobb",label:"East Cobb",short:"ECobb"},
  {id:"west-cobb",label:"West Cobb / Acworth",short:"WCobb"},
  {id:"kennesaw",label:"Kennesaw",short:"Knsaw"},
  {id:"woodstock",label:"Woodstock / Towne Lake",short:"Wdstk"},
  {id:"smyrna",label:"Smyrna / Vinings",short:"Smrna"},
  {id:"mableton",label:"Mableton / Austell",short:"Mbltn"},
  {id:"powder-springs",label:"Powder Springs",short:"PwdSp"},
  {id:"dallas",label:"Dallas / Hiram",short:"Dllas"},
  {id:"stone-mountain",label:"Stone Mountain",short:"StMtn"},
  {id:"lithonia",label:"Lithonia / Redan",short:"Lthn"},
  {id:"snellville",label:"Snellville",short:"Snlvl"},
  {id:"lawrenceville",label:"Lawrenceville",short:"Lwvl"},
  {id:"loganville",label:"Loganville / Grayson",short:"Lgnvl"},
  {id:"conyers",label:"Conyers / Covington",short:"Cnyrs"},
  {id:"clarkston",label:"Clarkston",short:"Clrkstn"},
  {id:"college-park",label:"College Park / East Point",short:"CoPk"},
  {id:"hapeville",label:"Hapeville / Airport",short:"Hpvl"},
  {id:"union-city",label:"Union City",short:"UnCty"},
  {id:"fairburn",label:"Fairburn / Palmetto",short:"Fbrn"},
  {id:"peachtree-city",label:"Peachtree City / Fayetteville",short:"PTC"},
  {id:"jonesboro",label:"Jonesboro / Riverdale",short:"Jnsbr"},
  {id:"stockbridge",label:"Stockbridge / McDonough",short:"Stkbr"},
  {id:"douglasville",label:"Douglasville",short:"Dglvl"},
  {id:"newnan",label:"Newnan",short:"Nwnan"},
  {id:"canton",label:"Canton / Holly Springs",short:"Cantn"},
  {id:"other",label:"Other",short:"Other"},
];

export const REGION_MAP: Record<string, string[]> = {
  itp: ["downtown","midtown","buckhead","brookhaven","druid-hills","decatur","east-atlanta","grant-park","west-end","westside","collier-hills"],
  north: ["sandy-springs","roswell","alpharetta","johns-creek","cumming","suwanee","buford","duluth","norcross","chamblee","tucker"],
  "nw-west": ["marietta","east-cobb","west-cobb","kennesaw","woodstock","smyrna","mableton","powder-springs","dallas"],
  east: ["stone-mountain","lithonia","snellville","lawrenceville","loganville","conyers","clarkston"],
  south: ["college-park","hapeville","union-city","fairburn","peachtree-city","jonesboro","stockbridge","douglasville","newnan","canton"],
};

export function getRegionForZone(zoneId: string): string {
  for (const [region, zones] of Object.entries(REGION_MAP)) {
    if (zones.includes(zoneId)) return region;
  }
  return "other";
}

export const ZONE_GROUPS = [
  { label: "ITP (Inside Perimeter)", ids: REGION_MAP.itp },
  { label: "North", ids: REGION_MAP.north },
  { label: "Northwest / West", ids: REGION_MAP["nw-west"] },
  { label: "East", ids: REGION_MAP.east },
  { label: "South", ids: REGION_MAP.south },
  { label: "—", ids: ["other"] },
];

export function getZoneShort(id: string): string {
  return ZONES.find((z) => z.id === id)?.short ?? "—";
}

export function getZoneFull(id: string): string {
  return ZONES.find((z) => z.id === id)?.label ?? "Other";
}

/* ── ORIENTATION ── */
export const ORIENTATION_STEPS = [
  { step: 1, label: "Application", desc: "Initial application submitted & background check" },
  { step: 2, label: "Orientation & Quiz", desc: "Company orientation session & knowledge quiz passed" },
  { step: 3, label: "Handbook Signed", desc: "Read & signed PTN contractor handbook" },
  { step: 4, label: "3-Week Training", desc: "Supervised training program (3 shadow shifts minimum)" },
  { step: 5, label: "Cleared", desc: "Fully cleared for deployment" },
];

/* ── JOB TYPES ── */
export const JOB_TYPES = [
  { value: "2-man", label: "2-Man ($175/hr + $85 T&T)", crew: 2 },
  { value: "3-man", label: "3-Man ($225/hr + $95 T&T)", crew: 3 },
  { value: "4-man", label: "4-Man ($275/hr + $115 T&T)", crew: 4 },
  { value: "assembly", label: "Assembly (Flat Rate)", crew: 1 },
  { value: "delivery", label: "Delivery", crew: 1 },
  { value: "pod-2", label: "Pod Load/Unload — 2-Man", crew: 2 },
  { value: "pod-3", label: "Pod Load/Unload — 3-Man", crew: 3 },
];

export function crewNeeded(type: string): number {
  return JOB_TYPES.find((j) => j.value === type)?.crew ?? 2;
}

export function jobTypeLabel(type: string): string {
  return JOB_TYPES.find((j) => j.value === type)?.label ?? type;
}

/* ── ARRIVAL WINDOWS ── */
export const ARRIVAL_WINDOWS = [
  { value: "7-8", label: "7:00 – 8:00 AM" },
  { value: "8-9", label: "8:00 – 9:00 AM" },
  { value: "9-10", label: "9:00 – 10:00 AM" },
  { value: "10-11", label: "10:00 – 11:00 AM" },
  { value: "11-12", label: "11:00 AM – 12:00 PM" },
  { value: "12-1", label: "12:00 – 1:00 PM" },
  { value: "1-2", label: "1:00 – 2:00 PM" },
  { value: "2-3", label: "2:00 – 3:00 PM" },
  { value: "3-4", label: "3:00 – 4:00 PM" },
  { value: "4-5", label: "4:00 – 5:00 PM" },
  { value: "5-6", label: "5:00 – 6:00 PM" },
];

export const DURATIONS = [
  { value: "2", label: "2 Hour Job" },
  { value: "3", label: "3 Hour Job" },
  { value: "4", label: "4 Hour Job" },
  { value: "5", label: "5 Hour Job" },
  { value: "6", label: "6 Hour Job" },
  { value: "7", label: "7 Hour Job" },
  { value: "8", label: "8 Hour Job (Full Day)" },
  { value: "10", label: "10 Hour Job" },
  { value: "12", label: "12 Hour Job" },
];

export const SPECIALTIES = [
  "heavy-lift", "piano", "assembly", "driving",
  "pod-loading", "antiques", "senior-move", "general",
];
