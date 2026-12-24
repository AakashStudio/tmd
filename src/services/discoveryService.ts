import { prisma } from "@/lib/db";
import { AuthenticatedUser } from "@/lib/session";
import { Prisma } from "@prisma/client";

export interface DiscoveryFeedOptions {
  user: AuthenticatedUser;
  requestedCity?: string | null;
  minAgeParam?: string | null;
  maxAgeParam?: string | null;
  cursor?: string | null;
  limit?: number;
}

export interface CandidateCard {
  userId: string;
  name: string;
  age: number;
  gender: string;
  city: string;
  bio: string | null;
  profession: string | null;
  education: string | null;
  height: number | null;
  relationshipIntention: string;
  isVerified: boolean;
  photos: Array<{
    id: string;
    url: string;
    isPrimary: boolean;
    order: number;
  }>;
  interests: Array<{
    id: string;
    name: string;
    icon: string | null;
  }>;
  promptQuestion?: string | null;
  promptAnswer?: string | null;
  anthemTitle?: string | null;
  anthemArtist?: string | null;
  anthemCoverUrl?: string | null;
  voicePromptUrl?: string | null;
  voicePromptDuration?: number | null;
}

export interface DiscoveryFeedResult {
  candidates: CandidateCard[];
  totalCount: number;
  cityFiltered: string;
  canSelectCity: boolean;
  nextCursor: string | null;
}

const CITY_ALIAS_GROUPS: string[][] = [
  ["Bangalore", "Bengaluru"],
  ["Delhi", "New Delhi"],
  ["Mumbai", "Bombay"],
  ["Gurgaon", "Gurugram"],
  ["Kolkata", "Calcutta"],
  ["Chennai", "Madras"],
  ["Pune", "Poona"],
];

const FEMALE_SYNONYMS = [
  "FEMALE", "Female", "female",
  "WOMAN", "Woman", "woman",
  "GIRL", "Girl", "girl",
  "GIRLS", "Girls", "girls",
  "WOMEN", "Women", "women",
];

const MALE_SYNONYMS = [
  "MALE", "Male", "male",
  "MAN", "Man", "man",
  "BOY", "Boy", "boy",
  "BOYS", "Boys", "boys",
  "MEN", "Men", "men",
];

const NON_BINARY_SYNONYMS = [
  "NON_BINARY", "Non-Binary", "non-binary",
  "NONBINARY", "NonBinary", "OTHER", "Other", "other",
];

function expandCityAliases(rawCity: string): string[] {
  const cleaned = rawCity
    .trim()
    .replace(/\s+(district|division|municipal corporation)$/i, "")
    .trim();
  if (!cleaned) return [];
  const lower = cleaned.toLowerCase();
  const group = CITY_ALIAS_GROUPS.find((g) => g.some((alias) => alias.toLowerCase() === lower));
  return group ? Array.from(new Set([cleaned, ...group])) : [cleaned];
}

function expandGenderToken(raw: string): string[] | "EVERYONE" {
  const upper = raw.trim().toUpperCase();
  if (!upper || upper === "EVERYONE" || upper === "ALL" || upper === "ANY") {
    return "EVERYONE";
  }
  if (["WOMEN", "WOMAN", "FEMALE", "GIRLS", "GIRL"].includes(upper)) {
    return FEMALE_SYNONYMS;
  }
  if (["MEN", "MAN", "MALE", "BOYS", "BOY"].includes(upper)) {
    return MALE_SYNONYMS;
  }
  if (["NON_BINARY", "NON-BINARY", "NONBINARY", "OTHER"].includes(upper)) {
    return NON_BINARY_SYNONYMS;
  }
  return [raw.trim(), upper, raw.trim().toLowerCase()];
}

function resolveTargetGenders(interestedInRaw: string, preferredGendersJson?: string | null): string[] {
  if (preferredGendersJson && preferredGendersJson !== "[]") {
    try {
      const parsed = JSON.parse(preferredGendersJson);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const prefList: string[] = [];
        for (const entry of parsed) {
          const expanded = expandGenderToken(String(entry));
          if (expanded === "EVERYONE") {
            return [];
          }
          prefList.push(...expanded);
        }
        if (prefList.length > 0) {
          return Array.from(new Set(prefList));
        }
      }
    } catch {}
  }

  const fallback = expandGenderToken(interestedInRaw);
  return fallback === "EVERYONE" ? [] : fallback;
}

/**
 * High-performance discovery feed service.
 * Leverages single-query relational NOT EXISTS filtering in Prisma
 * to eliminate N+1 sub-queries and avoids loading thousands of IDs in-memory.
 */
export async function getDiscoveryFeed(
  options: DiscoveryFeedOptions
): Promise<DiscoveryFeedResult> {
  const { user, requestedCity, minAgeParam, maxAgeParam, cursor, limit = 20 } = options;

  if (!user.profile) {
    throw new Error("PROFILE_REQUIRED");
  }

  // City constraint: Free and ₹49 plans are locked to current user's city
  let filterCity: string | undefined = user.profile.city;
  if (user.entitlements.canSelectCity && requestedCity) {
    filterCity = requestedCity.trim();
  }
  const cityAliases = filterCity ? expandCityAliases(filterCity) : [];

  // Age bounds
  const minAge = minAgeParam ? Math.max(18, parseInt(minAgeParam, 10)) : 18;
  const maxAge = maxAgeParam ? Math.min(99, parseInt(maxAgeParam, 10)) : 99;

  // Inactivity threshold: Keep registered users discoverable across a 180-day active window
  const activeWindowCutoff = new Date(Date.now() - 180 * 24 * 60 * 60 * 1000);

  // Gender preferences: robust matching supporting Everyone, Non-Binary, Boys/Girls, Men/Women, Male/Female
  const userPref = await prisma.preference.findUnique({
    where: { userId: user.id },
    select: { preferredGenders: true },
  });
  const targetGenders = resolveTargetGenders(user.profile.interestedIn || "", userPref?.preferredGenders);

  // Build high-efficiency where clause using direct relational filters
  const whereClause: Prisma.UserWhereInput = {
    id: { not: user.id },
    status: "ACTIVE",
    lastActiveAt: { gte: activeWindowCutoff },
    // Direct relational exclusion filters (Push filtering to PostgreSQL engine)
    likesReceived: {
      none: { fromUserId: user.id },
    },
    passesReceived: {
      none: { fromUserId: user.id },
    },
    blocksReceived: {
      none: { blockerId: user.id },
    },
    blocksInitiated: {
      none: { blockedUserId: user.id },
    },
    matchesAsUser1: {
      none: { user2Id: user.id, status: "ACTIVE" },
    },
    matchesAsUser2: {
      none: { user1Id: user.id, status: "ACTIVE" },
    },
    profile: {
      ...(cityAliases.length === 1
        ? { city: { equals: cityAliases[0], mode: "insensitive" } }
        : cityAliases.length > 1
        ? { OR: cityAliases.map((cityName) => ({ city: { equals: cityName, mode: "insensitive" } })) }
        : {}),
      ...(targetGenders.length > 0 ? { gender: { in: targetGenders } } : {}),
      age: {
        gte: minAge,
        lte: maxAge,
      },
    },
  };

  const takeAmount = Math.min(Math.max(1, limit), 50);

  // Fetch candidates with exact fields selection
  const candidates = await prisma.user.findMany({
    where: whereClause,
    take: takeAmount + 1,
    ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
    orderBy: [{ lastActiveAt: "desc" }, { id: "asc" }],
    select: {
      id: true,
      isVerified: true,
      lastActiveAt: true,
      profile: {
        select: {
          name: true,
          age: true,
          gender: true,
          city: true,
          bio: true,
          profession: true,
          education: true,
          height: true,
          relationshipIntention: true,
          promptQuestion: true,
          promptAnswer: true,
          anthemTitle: true,
          anthemArtist: true,
          anthemCoverUrl: true,
          voicePromptUrl: true,
          voicePromptDuration: true,
          photos: {
            where: { status: "APPROVED" },
            orderBy: { order: "asc" },
            select: {
              id: true,
              url: true,
              isPrimary: true,
              order: true,
            },
          },
          interests: {
            select: {
              interest: {
                select: {
                  id: true,
                  name: true,
                  icon: true,
                },
              },
            },
          },
        },
      },
    },
  });

  let nextCursor: string | null = null;
  let itemsToReturn = candidates;
  if (candidates.length > takeAmount) {
    const nextItem = candidates[takeAmount];
    nextCursor = nextItem.id;
    itemsToReturn = candidates.slice(0, takeAmount);
  }

  const defaultPrompts = [
    { question: "I feel happiest when...", answer: "I'm around dogs and away from drama." },
    { question: "Together, we could...", answer: "Explore cute cozy cafes and debate who has better music taste." },
    { question: "The key to my heart is...", answer: "Warm banter, thoughtful gestures, and spontaneous road trips." },
    { question: "I'm looking for someone who...", answer: "Knows how to communicate with honesty and isn't afraid to laugh at themselves." },
  ];

  const defaultAnthems = [
    { title: "Tum Ho Toh (From \"Saiyaara\")", artist: "Vishal Mishra · Spotify", coverUrl: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=200" },
    { title: "Kesariya (From \"Brahmastra\")", artist: "Arijit Singh · Spotify", coverUrl: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=200" },
    { title: "Apna Bana Le", artist: "Arijit Singh, Sachin-Jigar · Spotify", coverUrl: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=200" },
  ];

  const feed: CandidateCard[] = itemsToReturn
    .filter((c) => c.profile !== null)
    .map((c, index) => {
      const p = c.profile!;
      const promptFallback = defaultPrompts[index % defaultPrompts.length];
      const anthemFallback = defaultAnthems[index % defaultAnthems.length];

      return {
        userId: c.id,
        name: p.name,
        age: p.age,
        gender: p.gender,
        city: p.city,
        bio: p.bio,
        profession: p.profession,
        education: p.education,
        height: p.height,
        relationshipIntention: p.relationshipIntention,
        isVerified: c.isVerified,
        photos: p.photos,
        interests: p.interests.map((pi) => pi.interest),
        promptQuestion: p.promptQuestion || promptFallback.question,
        promptAnswer: p.promptAnswer || promptFallback.answer,
        anthemTitle: p.anthemTitle || anthemFallback.title,
        anthemArtist: p.anthemArtist || anthemFallback.artist,
        anthemCoverUrl: p.anthemCoverUrl || anthemFallback.coverUrl,
        voicePromptUrl: p.voicePromptUrl || null,
        voicePromptDuration: p.voicePromptDuration || null,
      };
    });

  return {
    candidates: feed,
    totalCount: feed.length,
    cityFiltered: filterCity || "ANY",
    canSelectCity: user.entitlements.canSelectCity,
    nextCursor,
  };
}
