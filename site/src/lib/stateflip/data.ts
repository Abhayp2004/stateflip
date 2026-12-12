export type User = {
  id: string;
  name: string;
  role: string;
  city: string;
  initials: string;
  hue: number;
};

export type FeedItem = {
  id: string;
  actor: string;
  action: string;
  target: string;
  time: string;
};

export const USERS: User[] = [
  {
    id: "u1",
    name: "Maya Chen",
    role: "Design systems",
    city: "San Francisco",
    initials: "MC",
    hue: 72,
  },
  {
    id: "u2",
    name: "Jonas Lindqvist",
    role: "Platform",
    city: "Stockholm",
    initials: "JL",
    hue: 200,
  },
  {
    id: "u3",
    name: "Priya Nair",
    role: "Data",
    city: "Bengaluru",
    initials: "PN",
    hue: 28,
  },
  {
    id: "u4",
    name: "Sam Ortega",
    role: "Infrastructure",
    city: "New York",
    initials: "SO",
    hue: 140,
  },
];

export const FEED: FeedItem[] = [
  {
    id: "f1",
    actor: "Maya Chen",
    action: "reviewed",
    target: "invite-flow.diff",
    time: "2m",
  },
  {
    id: "f2",
    actor: "Priya Nair",
    action: "shipped",
    target: "cohorts v3",
    time: "18m",
  },
  {
    id: "f3",
    actor: "Sam Ortega",
    action: "paged",
    target: "us-east ingest",
    time: "1h",
  },
  {
    id: "f4",
    actor: "Jonas Lindqvist",
    action: "merged",
    target: "auth session fix",
    time: "3h",
  },
];
