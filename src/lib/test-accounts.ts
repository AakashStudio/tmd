import { prisma } from "@/lib/db";
import { hashOtp } from "@/lib/auth-crypto";

export const TEST_PHONE_NUMBERS = ["9999999999", "9876543210"];
export const TEST_EMAILS = [
  "reviewer@thematchdate.com",
  "paytm@thematchdate.com",
  "test@tmd.dizitio.com",
];
export const TEST_MASTER_OTP = "123456";

export function isTestIdentifier(identifier: string): boolean {
  const clean = identifier.trim().toLowerCase();
  return TEST_PHONE_NUMBERS.includes(clean) || TEST_EMAILS.includes(clean);
}

/**
 * Ensures that test reviewer accounts have a pre-filled, fully approved
 * profile so payment gateway reviewers (Paytm, Razorpay, App Store) can
 * immediately access the discovery feed and /plan checkout without getting
 * blocked on onboarding forms.
 */
export async function ensureTestProfile(userId: string) {
  try {
    const existingProfile = await prisma.profile.findUnique({
      where: { userId },
      include: { photos: true },
    });

    if (!existingProfile) {
      await prisma.profile.create({
        data: {
          userId,
          name: "Paytm Reviewer",
          dob: new Date("1998-05-15"),
          age: 28,
          gender: "MALE",
          interestedIn: "EVERYONE",
          city: "Mumbai",
          state: "Maharashtra",
          country: "India",
          bio: "Official QA & Payment Gateway Review Account for TMD.",
          profession: "Quality Analyst",
          education: "Graduate",
          photos: {
            create: [
              {
                url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500&auto=format&fit=crop&q=80",
                storageKey: "test-reviewer-photo-1",
                order: 0,
                isPrimary: true,
                status: "APPROVED",
              },
            ],
          },
        },
      });

      // Also set default matching preference
      await prisma.preference.upsert({
        where: { userId },
        create: {
          userId,
          minAge: 18,
          maxAge: 45,
          maxDistanceKm: 100,
          preferredGenders: JSON.stringify(["MALE", "FEMALE"]),
        },
        update: {},
      });
    } else if (existingProfile.photos.length === 0) {
      // Ensure at least one photo exists so onboarding check passes
      await prisma.profilePhoto.create({
        data: {
          profileId: existingProfile.id,
          url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500&auto=format&fit=crop&q=80",
          storageKey: "test-reviewer-photo-1",
          order: 0,
          isPrimary: true,
          status: "APPROVED",
        },
      });
    }
  } catch (err) {
    console.error("Failed to ensure test profile:", err);
  }
}
