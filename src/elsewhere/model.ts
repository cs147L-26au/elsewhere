/** Demo data, copy and state transitions ported from your original prototype.
 * These are seeded fixtures, NOT live friend availability, authentication or venues.
 * Keeping the model separate makes the original three tasks independently testable.
 */
export type PlaceId = "matcha" | "gallery" | "bookstore" | "cattown" | "golf";
export type PersonId =
  | "tom"
  | "jake"
  | "sarah"
  | "lynn"
  | "maya"
  | "jess"
  | "alex"
  | "sophie";
export type Frequency = "daily" | "weekly" | "monthly";
export type Category = "food" | "act" | "other";
export type Price = "Free" | "$" | "$$";
export type Screen =
  | "login"
  | "interests"
  | "onFriends"
  | "home"
  | "discover"
  | "explore"
  | "hangout"
  | "hangCircles"
  | "match"
  | "noMatch"
  | "meetup"
  | "confirmed"
  | "budget"
  | "editBudget"
  | "budgetDone"
  | "friends"
  | "circles"
  | "editCircle"
  | "circlesDone"
  | "profile"
  | "editInterests";
export type CircleId = "close" | "friends" | "acq";
export type Tab = "home" | "discover" | "circles" | "budget" | "profile";
export interface Place {
  name: string;
  mins: number;
  price: Price;
  thumb: string;
  card?: string;
  big: string;
  tag: string;
  cat: Category;
  dur: string;
}
export const PLACES: Record<PlaceId, Place> = {
  matcha: {
    name: "Matcha Café",
    mins: 6,
    price: "$",
    thumb: "bdf2a1",
    big: "bdf2a1",
    tag: "A quiet corner and a good matcha latte.",
    cat: "food",
    dur: "About 30 min",
  },
  gallery: {
    name: "Art Gallery",
    mins: 12,
    price: "Free",
    thumb: "8546f5",
    big: "8546f5",
    tag: "Ten minutes with something new on the walls.",
    cat: "act",
    dur: "About 40 min",
  },
  bookstore: {
    name: "Bookstore",
    mins: 9,
    price: "$$",
    thumb: "2be906",
    card: "2fb29e",
    big: "2fb29e",
    tag: "Browse the shelves, leave with a paperback.",
    cat: "other",
    dur: "About 30 min",
  },
  cattown: {
    name: "Mini Cat Town",
    mins: 10,
    price: "$",
    thumb: "3fc8af",
    card: "3fc8af",
    big: "084f83",
    tag: "Coffee and a room full of cats.",
    cat: "act",
    dur: "About 45 min",
  },
  golf: {
    name: "Mini Golf Tour",
    mins: 10,
    price: "$",
    thumb: "87c57b",
    card: "87c57b",
    big: "87c57b",
    tag: "A fun break from your routine.",
    cat: "act",
    dur: "About 45 min",
  },
};
export const PLACE_IDS = Object.keys(PLACES) as PlaceId[];
export const TAGS: Record<PlaceId, string[]> = {
  matcha: ["Cafés", "Food"],
  gallery: ["Art", "Events"],
  bookstore: ["Cafés", "Art"],
  cattown: ["Cafés", "Wellness"],
  golf: ["Outdoors", "Events"],
};
export const WANTS: Record<PersonId, PlaceId[]> = {
  jake: ["golf", "cattown"],
  lynn: ["gallery", "matcha"],
  tom: ["bookstore", "golf"],
  sarah: ["matcha", "cattown"],
  maya: ["cattown", "gallery"],
  jess: ["matcha", "bookstore"],
  alex: ["golf"],
  sophie: ["bookstore", "gallery"],
};
export const COST: Record<Price, number> = { $: 8, $$: 15, Free: 0 };
export const PEOPLE: Record<PersonId, { name: string; img: string }> = {
  tom: { name: "Tom", img: "9a1b2b" },
  jake: { name: "Jake", img: "1cc666" },
  sarah: { name: "Sarah", img: "910a5e" },
  lynn: { name: "Lynn", img: "44f362" },
  maya: { name: "Maya", img: "c8b87f" },
  jess: { name: "Jess", img: "334bcc" },
  alex: { name: "Alex", img: "bb7ce7" },
  sophie: { name: "Sophie", img: "9d3b38" },
};
export const INTERESTS = [
  ["Cafés", "coffee"],
  ["Art", "palette"],
  ["Music", "music"],
  ["Outdoors", "trees"],
  ["Food", "utensils-crossed"],
  ["Events", "calendar"],
  ["Wellness", "heart"],
  ["Surprise me", "sparkles"],
] as const;
export const FREQ = {
  daily: { label: "Daily", period: "today", per: "per day", title: "Today" },
  weekly: {
    label: "Weekly",
    period: "this week",
    per: "per week",
    title: "This Week",
  },
  monthly: {
    label: "Monthly",
    period: "this month",
    per: "per month",
    title: "This Month",
  },
};
export const FREQUENCIES = Object.keys(FREQ) as Frequency[];
export const TAB_OF: Partial<Record<Screen, Tab>> = {
  noMatch: "discover",
  home: "home",
  discover: "discover",
  explore: "discover",
  confirmed: "discover",
  budget: "budget",
  editBudget: "budget",
  budgetDone: "budget",
  friends: "circles",
  circles: "circles",
  editCircle: "circles",
  circlesDone: "circles",
  hangout: "discover",
  hangCircles: "discover",
  match: "discover",
  meetup: "discover",
  profile: "profile",
  editInterests: "profile",
};
export interface Circle {
  id: CircleId;
  name: string;
  members: PersonId[];
  bg: string;
}
export interface Visit {
  p: PlaceId;
  d: string;
  w?: PersonId;
}
export interface Plan {
  p: PlaceId;
  when: string;
  cal: boolean;
  startAt: string;
  endAt: string;
  placeName: string;
  description: string;
  w?: PersonId;
}
export interface State {
  screen: Screen;
  hist: Screen[];
  email: string;
  pw: string;
  showPw: boolean;
  loginErr: string;
  interests: string[];
  intErr: boolean;
  onboardFriends: PersonId[];
  friendQ: string;
  addMode: boolean;
  contactsSynced: boolean;
  contactPromptOpen: boolean;
  friends: PersonId[];
  circles: Circle[];
  place: PlaceId;
  mapQ: string;
  filter: { price: Price[]; walk: number };
  sheet: null | "filters" | "forgot";
  resetEmail: string;
  resetError: boolean;
  mode: "friends" | "solo";
  hangCircle: CircleId;
  matchWith: PersonId | null;
  matching: boolean;
  budget: {
    freq: Frequency;
    amt: Record<Frequency, number>;
    spent: Record<Frequency, Record<Category, number>>;
  };
  draft: number | null;
  customOpen: boolean;
  customText: string;
  budErr: boolean;
  lastSave: number | null;
  editCircle: CircleId;
  circleDraft: PersonId[];
  circleQ: string;
  lastVisit: string | null;
  visits: Visit[];
  plans: Plan[];
  notif: boolean;
  intDraft: string[];
  mapView: "map" | "list";
  toast: string;
  toastSerial: number;
}
export function fresh(): State {
  return {
    screen: "login",
    hist: [],
    email: "",
    pw: "",
    showPw: false,
    loginErr: "",
    interests: [],
    intErr: false,
    onboardFriends: [],
    friendQ: "",
    addMode: false,
    contactsSynced: false,
    contactPromptOpen: false,
    friends: ["tom", "jake", "sarah", "lynn"],
    circles: [
      {
        id: "close",
        name: "Close Friends",
        members: ["jake", "lynn"],
        bg: "#ede0e8",
      },
      {
        id: "friends",
        name: "Friends",
        members: ["tom", "sarah"],
        bg: "#f2ecdf",
      },
      { id: "acq", name: "Acquaintances", members: [], bg: "#e7eddf" },
    ],
    place: "golf",
    mapQ: "",
    filter: { price: [], walk: 15 },
    sheet: null,
    resetEmail: "",
    resetError: false,
    mode: "friends",
    hangCircle: "close",
    matchWith: null,
    matching: false,
    budget: {
      freq: "weekly",
      amt: { daily: 10, weekly: 50, monthly: 200 },
      spent: {
        daily: { food: 5, act: 0, other: 0 },
        weekly: { food: 15, act: 5, other: 5 },
        monthly: { food: 60, act: 25, other: 15 },
      },
    },
    draft: null,
    customOpen: false,
    customText: "",
    budErr: false,
    lastSave: null,
    editCircle: "close",
    circleDraft: [],
    circleQ: "",
    lastVisit: null,
    visits: [
      { p: "matcha", d: "Oct 3" },
      { p: "bookstore", d: "Oct 8" },
      { p: "matcha", d: "Oct 12", w: "jess" },
      { p: "gallery", d: "Oct 17" },
      { p: "bookstore", d: "Oct 21", w: "lynn" },
      { p: "matcha", d: "Oct 24" },
    ],
    plans: [],
    notif: true,
    intDraft: [],
    mapView: "map",
    toast: "",
    toastSerial: 0,
  };
}
export const money = (n: number) =>
  "$" + (Math.round(n * 100) / 100).toString();
export const circle = (s: State, id: CircleId) =>
  s.circles.find((c) => c.id === id)!;
export const circleOf = (s: State, k: PersonId) =>
  s.circles.find((c) => c.members.includes(k))?.name || "Friend";
export const displayName = (s: State) => {
  const n = s.email.split("@")[0].split(/[._\d+-]/)[0];
  return n ? n[0].toUpperCase() + n.slice(1) : "You";
};
export function visitStats(s: State) {
  const c: Partial<Record<PlaceId, number>> = {};
  s.visits.forEach((v) => (c[v.p] = (c[v.p] || 0) + 1));
  const ids = Object.keys(c) as PlaceId[];
  const top = [...ids].sort((a, b) => (c[b] || 0) - (c[a] || 0))[0] || "matcha";
  return {
    c,
    places: ids.length,
    top,
    mins: s.visits.reduce(
      (a, v) => a + parseInt(PLACES[v.p].dur.replace(/\D/g, "")),
      0,
    ),
    withF: s.visits.filter((v) => v.w).length,
  };
}
export const why = (s: State, k: PlaceId) =>
  TAGS[k].filter((t) => s.interests.includes(t));
export function ranked(s: State) {
  const vc = visitStats(s).c,
    sur = s.interests.includes("Surprise me");
  const pool = PLACE_IDS.map((k) => ({
    k,
    s: why(s, k).length * 2 + (sur && !vc[k] ? 1 : 0),
  })).sort((a, b) => b.s - a.s || PLACES[a.k].mins - PLACES[b.k].mins);
  const out: PlaceId[] = [],
    seen = new Set<string>();
  while (pool.length) {
    let i = pool.findIndex(
      (x) => x.s > 0 && why(s, x.k).some((t) => !seen.has(t)),
    );
    if (i < 0) i = 0;
    const [x] = pool.splice(i, 1);
    why(s, x.k).forEach((t) => seen.add(t));
    out.push(x.k);
  }
  return out;
}
export function reason(s: State, k: PlaceId) {
  const w = why(s, k);
  return w.length
    ? "Because you like " + w.join(" and ")
    : s.interests.includes("Surprise me") && !visitStats(s).c[k]
      ? "Something new for you"
      : "Popular nearby";
}
export function budgetCalc(s: State) {
  const b = s.budget,
    f = b.freq,
    sp = b.spent[f],
    spent = sp.food + sp.act + sp.other;
  return { f, amt: b.amt[f], sp, spent, rem: b.amt[f] - spent };
}
export function visiblePlaces(s: State) {
  const q = s.mapQ.trim().toLowerCase(),
    f = s.filter,
    r = ranked(s);
  return PLACE_IDS.filter((k) => {
    const p = PLACES[k];
    return (
      (!q || p.name.toLowerCase().includes(q)) &&
      (!f.price.length || f.price.includes(p.price)) &&
      p.mins <= f.walk
    );
  }).sort((a, b) => r.indexOf(a) - r.indexOf(b));
}
export function activeTab(s: State): Tab | undefined {
  if (s.screen === "explore") {
    const prev = s.hist[s.hist.length - 1];
    if (prev && TAB_OF[prev]) return TAB_OF[prev];
  }
  return TAB_OF[s.screen];
}
export type InputField =
  | "email"
  | "pw"
  | "friendQ"
  | "mapQ"
  | "circleQ"
  | "resetEmail"
  | "customText";
export type SimpleAction =
  | "back"
  | "home"
  | "togglePw"
  | "login"
  | "signup"
  | "forgot"
  | "sendReset"
  | "toFriends"
  | "toMap"
  | "editInterests"
  | "saveInterests"
  | "friendsAdd"
  | "filters"
  | "closeSheet"
  | "clearFilters"
  | "plan"
  | "hangContinue"
  | "findMatch"
  | "finishMatch"
  | "goSolo"
  | "otherCircle"
  | "notifyMe"
  | "confirmMeetup"
  | "budget"
  | "editBudget"
  | "custom"
  | "saveBudget"
  | "circles"
  | "friendsTab"
  | "saveCircle"
  | "logout"
  | "clearToast"
  | "requestContactSync"
  | "allowContactSync"
  | "cancelContactSync";
export type Action =
  | { type: SimpleAction }
  | { type: "input"; field: InputField; value: string }
  | { type: "go"; screen: Screen }
  | { type: "tab"; screen: Tab }
  | { type: "place"; id: PlaceId }
  | { type: "interest" | "draftInterest"; value: string }
  | { type: "onboardFriend" | "circleMember"; id: PersonId }
  | { type: "finishOnboard"; skip?: boolean }
  | { type: "mode"; value: "solo" | "friends" }
  | { type: "hangCircle" | "editCircle"; id: CircleId }
  | { type: "frequency"; value: Frequency }
  | { type: "preset" | "step" | "walk"; value: number }
  | { type: "calendarAdded"; value: number }
  | { type: "price"; value: Price }
  | { type: "mapView"; value: "map" | "list" }
  | { type: "toggle"; field: "notif" }
  | { type: "toast"; message: string };
const flip = <T>(a: T[], v: T): T[] =>
  a.includes(v) ? a.filter((x) => x !== v) : [...a, v];
function enter(s: State, screen: Screen, replace = false) {
  if (!replace && s.screen !== screen) s.hist.push(s.screen);
  s.screen = screen;
  s.sheet = null;
  s.toast = "";
  if (screen !== "match") s.matching = false;
}
function root(s: State, screen: Screen) {
  s.hist = [];
  enter(s, screen, true);
}
function notify(s: State, text: string) {
  s.toast = text;
  s.toastSerial++;
}
function formatTime(date: Date) {
  const hour = date.getHours() % 12 || 12,
    minute = String(date.getMinutes()).padStart(2, "0");
  return `${hour}:${minute}${date.getHours() < 12 ? "am" : "pm"}`;
}
function makePlan(placeId: PlaceId, friend?: PersonId): Plan {
  const place = PLACES[placeId],
    start = new Date();
  start.setHours(15, friend ? 30 : 0, 0, 0);
  if (start <= new Date()) start.setDate(start.getDate() + 1);
  const end = new Date(start);
  end.setHours(end.getHours() + 1);
  const today = new Date();
  const day =
    start.toDateString() === today.toDateString()
      ? "Today"
      : start.toDateString() ===
          new Date(
            today.getFullYear(),
            today.getMonth(),
            today.getDate() + 1,
          ).toDateString()
        ? "Tomorrow"
        : start.toLocaleDateString(undefined, {
            weekday: "short",
            month: "short",
            day: "numeric",
          });
  return {
    p: placeId,
    when: `${day} · ${formatTime(start)}–${formatTime(end)}`,
    cal: false,
    startAt: start.toISOString(),
    endAt: end.toISOString(),
    placeName: place.name,
    description: place.tag,
    ...(friend ? { w: friend } : {}),
  };
}
function confirm(s: State, friend?: PersonId) {
  const p = PLACES[s.place],
    amt = COST[p.price];
  FREQUENCIES.forEach((f) => (s.budget.spent[f][p.cat] += amt));
  s.visits.push({ p: s.place, d: "Today", ...(friend ? { w: friend } : {}) });
  const plan = makePlan(s.place, friend);
  s.plans.unshift(plan);
  s.lastVisit =
    p.name +
    (friend
      ? " with " +
        PEOPLE[friend].name +
        " · " +
        formatTime(new Date(plan.startAt))
      : " · " +
        dayLabel(plan.startAt) +
        " " +
        formatTime(new Date(plan.startAt)));
  enter(s, friend ? "meetup" : "confirmed");
}
function dayLabel(value: string) {
  const date = new Date(value),
    today = new Date();
  return date.toDateString() === today.toDateString()
    ? "Today"
    : date.toDateString() ===
        new Date(
          today.getFullYear(),
          today.getMonth(),
          today.getDate() + 1,
        ).toDateString()
      ? "Tomorrow"
      : date.toLocaleDateString(undefined, {
          weekday: "short",
          month: "short",
          day: "numeric",
        });
}
export function reduce(state: State, a: Action): State {
  const s: State = JSON.parse(JSON.stringify(state));
  switch (a.type) {
    case "input":
      s[a.field] = a.value;
      if (a.field === "email" || a.field === "pw") s.loginErr = "";
      if (a.field === "resetEmail") s.resetError = false;
      if (a.field === "customText") {
        const v = Number(a.value.trim());
        s.draft =
          a.value.trim() !== "" && Number.isFinite(v)
            ? Math.round(v * 100) / 100
            : null;
        s.budErr = false;
      }
      break;
    case "go":
      enter(s, a.screen);
      break;
    case "tab":
      root(s, a.screen);
      break;
    case "back":
      if (s.sheet) {
        s.sheet = null;
        break;
      }
      s.screen = s.hist.pop() || "home";
      s.sheet = null;
      s.matching = false;
      break;
    case "home":
      root(s, "home");
      break;
    case "togglePw":
      s.showPw = !s.showPw;
      break;
    case "login":
      if (!/^\S+@\S+\.\S+$/.test(s.email.trim())) {
        s.loginErr = "Enter a valid email address.";
        break;
      }
      if (!s.pw) {
        s.loginErr = "Enter your password.";
        break;
      }
      s.email = s.email.trim();
      s.pw = "";
      s.loginErr = "";
      s.hist = [];
      enter(s, "interests");
      break;
    case "signup":
      s.pw = "";
      s.loginErr = "";
      enter(s, "interests");
      break;
    case "forgot":
      s.sheet = "forgot";
      s.resetEmail = s.email;
      s.resetError = false;
      break;
    case "sendReset":
      if (!/^\S+@\S+\.\S+$/.test(s.resetEmail.trim())) {
        s.resetError = true;
        break;
      }
      s.email = s.resetEmail.trim();
      s.sheet = null;
      notify(s, "Prototype only · no reset email is sent.");
      break;
    case "interest":
      s.interests = flip(s.interests, a.value);
      s.intErr = false;
      break;
    case "draftInterest":
      s.intDraft = flip(s.intDraft, a.value);
      s.intErr = false;
      break;
    case "toFriends":
      if (!s.interests.length) {
        s.intErr = true;
        break;
      }
      s.intErr = false;
      s.addMode = false;
      enter(s, "onFriends");
      break;
    case "onboardFriend":
      s.onboardFriends = flip(s.onboardFriends, a.id);
      break;
    case "requestContactSync":
      s.contactPromptOpen = true;
      break;
    case "allowContactSync":
      s.contactPromptOpen = false;
      s.contactsSynced = true;
      notify(s, "Demo contacts connected · 4 suggested friends found.");
      break;
    case "cancelContactSync":
      s.contactPromptOpen = false;
      break;
    case "finishOnboard": {
      const wasAdd = s.addMode;
      if (!a.skip)
        s.friends = [...new Set([...s.friends, ...s.onboardFriends])];
      s.addMode = false;
      root(s, wasAdd ? "friends" : "home");
      if (!a.skip && s.onboardFriends.length)
        notify(
          s,
          `${s.onboardFriends.length} friend${s.onboardFriends.length > 1 ? "s" : ""} added`,
        );
      break;
    }
    case "toMap":
      enter(s, "discover");
      break;
    case "place":
      s.place = a.id;
      enter(s, "explore");
      break;
    case "editInterests":
      s.intDraft = [...s.interests];
      s.intErr = false;
      enter(s, "editInterests");
      break;
    case "saveInterests":
      if (!s.intDraft.length) {
        s.intErr = true;
        break;
      }
      s.interests = [...s.intDraft];
      s.intErr = false;
      s.screen = s.hist.pop() || "profile";
      notify(s, "Interests updated");
      break;
    case "friendsAdd":
      s.onboardFriends = [];
      s.friendQ = "";
      s.addMode = true;
      enter(s, "onFriends");
      break;
    case "filters":
      s.sheet = "filters";
      break;
    case "closeSheet":
      s.sheet = null;
      break;
    case "clearFilters":
      s.filter = { price: [], walk: 15 };
      s.mapQ = "";
      break;
    case "price":
      s.filter.price = flip(s.filter.price, a.value);
      break;
    case "walk":
      s.filter.walk = a.value;
      break;
    case "plan":
      s.mode = "friends";
      enter(s, "hangout");
      break;
    case "mode":
      s.mode = a.value;
      break;
    case "hangContinue":
      if (s.screen !== "hangout") break;
      if (s.mode === "solo") confirm(s);
      else enter(s, "hangCircles");
      break;
    case "hangCircle":
      s.hangCircle = a.id;
      break;
    case "findMatch":
      if (s.screen !== "hangCircles") break;
      s.matchWith = null;
      s.matching = true;
      enter(s, "match");
      break;
    case "finishMatch":
      if (s.screen !== "match" || !s.matching) break;
      s.matching = false;
      s.matchWith =
        circle(s, s.hangCircle).members.find((k) =>
          WANTS[k].includes(s.place),
        ) || null;
      if (!s.matchWith) enter(s, "noMatch", true);
      break;
    case "goSolo":
      if (s.screen === "noMatch" || s.screen === "hangout") confirm(s);
      break;
    case "otherCircle":
      enter(s, "hangCircles", true);
      break;
    case "notifyMe":
      notify(s, "Demo preference saved · no real notifications are sent.");
      break;
    case "confirmMeetup":
      if (s.screen === "match" && !s.matching && s.matchWith)
        confirm(s, s.matchWith);
      break;
    case "calendarAdded":
      if (s.plans[a.value]) {
        s.plans[a.value].cal = true;
        notify(s, "Added to Google Calendar.");
      }
      break;
    case "budget":
      root(s, "budget");
      break;
    case "editBudget":
      s.draft = null;
      s.customOpen = false;
      s.customText = "";
      s.budErr = false;
      enter(s, "editBudget");
      break;
    case "frequency":
      s.budget.freq = a.value;
      if (s.screen === "editBudget") {
        s.draft = null;
        s.customOpen = false;
        s.customText = "";
        s.budErr = false;
      }
      break;
    case "preset":
      s.draft = a.value;
      s.customOpen = false;
      s.budErr = false;
      break;
    case "step":
      s.draft = Math.max(
        5,
        Math.round(((s.draft ?? s.budget.amt[s.budget.freq]) + a.value) / 5) *
          5,
      );
      s.customText = String(s.draft);
      s.budErr = false;
      break;
    case "custom":
      s.customOpen = true;
      s.draft = null;
      s.customText = "";
      s.budErr = false;
      break;
    case "saveBudget":
      if (s.draft === null || !Number.isFinite(s.draft) || s.draft <= 0) {
        s.budErr = true;
        break;
      }
      s.lastSave = s.budget.amt[s.budget.freq];
      s.budget.amt[s.budget.freq] = s.draft;
      s.budErr = false;
      enter(s, "budgetDone", true);
      break;
    case "circles":
      root(s, "circles");
      break;
    case "friendsTab":
      root(s, "friends");
      break;
    case "editCircle":
      s.editCircle = a.id;
      s.circleDraft = [...circle(s, a.id).members];
      s.circleQ = "";
      enter(s, "editCircle");
      break;
    case "circleMember":
      s.circleDraft = flip(s.circleDraft, a.id);
      break;
    case "saveCircle": {
      const c = circle(s, s.editCircle),
        d = s.circleDraft;
      for (const other of s.circles)
        if (other !== c)
          other.members = other.members.filter((k) => !d.includes(k));
      c.members = [...d];
      s.circleDraft = [];
      s.circleQ = "";
      enter(s, "circlesDone", true);
      break;
    }
    case "mapView":
      s.mapView = a.value;
      break;
    case "toggle":
      s.notif = !s.notif;
      notify(s, "Prototype nudge preference updated.");
      break;
    case "logout":
      return fresh();
    case "toast":
      notify(s, a.message);
      break;
    case "clearToast":
      s.toast = "";
      break;
  }
  return s;
}
