import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { createEventSchema, formatZodError } from "@/lib/validation";
import { sendEventCreatedEmail } from "@/lib/email";
import { sendPushNotificationToUser } from "@/lib/push-notifications";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category");
    const scope = searchParams.get("scope");

    const whereClause =
      scope === "my"
        ? {
            status: "ACTIVE" as const,
            OR: [
              { organizerId: user.id },
              { attendees: { some: { userId: user.id } } },
              { tickets: { some: { userId: user.id, paymentStatus: "PAID" as const } } },
            ],
          }
        : {
            status: "ACTIVE" as const,
            OR: [
              // Events active within the last 24 hours or upcoming
              { endDateTime: { gt: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
              // OR if current user created the event, they always see it
              { organizerId: user.id },
            ],
            ...(category && category !== "ALL" ? { category } : {}),
          };

    const events = await prisma.event.findMany({
      where: whereClause,
      include: {
        organizer: {
          include: {
            profile: {
              include: {
                photos: {
                  where: { isPrimary: true },
                  take: 1,
                },
              },
            },
          },
        },
        attendees: {
          where: { status: "APPROVED" },
          select: {
            id: true,
            userId: true,
            status: true,
            user: {
              select: {
                id: true,
                profile: {
                  select: {
                    name: true,
                    photos: {
                      where: { isPrimary: true },
                      take: 1,
                    },
                  },
                },
              },
            },
          },
        },
      },
      orderBy: { startDateTime: "asc" },
    });

    // BATCH ATTENDANCE & TICKETS QUERY: Eliminate N+1 queries
    const eventIds = events.map((e) => e.id);
    const [userAttendances, userTickets] = await Promise.all([
      prisma.eventAttendee.findMany({
        where: {
          userId: user.id,
          eventId: { in: eventIds },
        },
      }),
      prisma.eventTicket.findMany({
        where: {
          userId: user.id,
          eventId: { in: eventIds },
          paymentStatus: "PAID",
        },
      }),
    ]);

    const attendanceMap = new Map<string, string>(
      userAttendances.map((a) => [a.eventId, a.status])
    );
    const ticketMap = new Map<string, any>(
      userTickets.map((t) => [t.eventId, t])
    );

    // Format events & apply residential masking
    const formattedEvents = events.map((event) => {
      const myAttendanceStatus = attendanceMap.get(event.id) || null;
      const myTicket = ticketMap.get(event.id) || null;
      const isOrganizer = event.organizerId === user.id;
      const isApproved = myAttendanceStatus === "APPROVED" || Boolean(myTicket);

      // Residential Privacy Masking: Hide exact address and coordinates if residential and not approved
      let displayAddress = event.address;
      let displayLatitude = event.latitude;
      let displayLongitude = event.longitude;

      if (event.isResidential && !isOrganizer && !isApproved) {
        displayAddress = "Residential Area (Exact address revealed upon ticket booking)";
        displayLatitude = null;
        displayLongitude = null;
      }

      return {
        id: event.id,
        title: event.title,
        category: event.category,
        description: event.description,
        coverPhotoUrl: event.coverPhotoUrl,
        startDateTime: event.startDateTime,
        endDateTime: event.endDateTime,
        venue: event.venue,
        address: displayAddress,
        googleMapsUrl: event.googleMapsUrl || null,
        latitude: displayLatitude,
        longitude: displayLongitude,
        isResidential: event.isResidential,
        minAge: event.minAge,
        capacity: event.capacity,
        seatsLeft: event.seatsLeft,
        feeInPaise: event.feeInPaise,
        feeInRupees: event.entryFee || event.feeInPaise / 100,
        isPaid: event.isPaid || event.entryFee > 0 || event.feeInPaise > 0,
        entryFee: event.entryFee || Math.round(event.feeInPaise / 100),

        // BookMyShow Pricing & Marketplace:
        malePassPrice: event.malePassPrice || 499,
        femalePassPrice: event.femalePassPrice || 199,
        couplePassPrice: event.couplePassPrice || 799,
        generalPassPrice: event.generalPassPrice || 399,
        fnbCoverIncluded: event.fnbCoverIncluded || null,
        convenienceFee: event.convenienceFee || 39,
        isFeatured: event.isFeatured || false,
        myTicket: myTicket
          ? {
              id: myTicket.id,
              ticketCode: myTicket.ticketCode,
              ticketType: myTicket.ticketType,
              quantity: myTicket.quantity,
              totalAmountInRupees: Math.round(myTicket.totalAmountInPaise / 100),
              checkedIn: myTicket.checkedIn,
            }
          : null,

        requireLinkedin: event.requireLinkedin,
        isLinkedinMandatory: event.isLinkedinMandatory,
        organizerLinkedin: event.organizerLinkedin,
        attendanceMode: event.attendanceMode,
        organizer: {
          id: event.organizer.id,
          name: event.organizer.profile?.name || "Organizer",
          photoUrl: event.organizer.profile?.photos[0]?.url || null,
          isVerified: event.organizer.isVerified,
        },
        attendeeCount: event.attendees.length,
        sampleAttendees: event.attendees.slice(0, 3).map((a) => ({
          userId: a.userId,
          name: a.user.profile?.name || "Attendee",
          photoUrl: a.user.profile?.photos[0]?.url || null,
        })),
        myAttendanceStatus,
        isOrganizer,
      };
    });

    return NextResponse.json({
      events: formattedEvents,
      count: formattedEvents.length,
    });
  } catch (error: any) {
    console.error("Events GET error:", error);
    return NextResponse.json(
      { error: "Internal server error fetching events." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Host krne kliye you need to have 99 plan
    if (!user.entitlements.canCreateEvents) {
      return NextResponse.json(
        { error: "Hosting events requires an active ₹99 VIP PRO plan. Please upgrade to host an event." },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const parseResult = createEventSchema.safeParse(body);
    if (!parseResult.success) {
      return NextResponse.json(
        { error: formatZodError(parseResult.error) },
        { status: 400 }
      );
    }

    const data = parseResult.data;

    // Ensure Organizer record exists and record explicit agreement acceptance timestamp
    await prisma.organizer.upsert({
      where: { userId: user.id },
      update: {
        agreementAcceptedAt: new Date(),
      },
      create: {
        userId: user.id,
        verificationStatus: "VERIFIED",
        agreementAcceptedAt: new Date(),
      },
    });

    // Create Event & Auto-Approve Organizer as attendee
    const event = await prisma.event.create({
      data: {
        organizerId: user.id,
        title: data.title,
        category: data.category,
        description: data.description,
        coverPhotoUrl:
          data.coverPhotoUrl ||
          "https://images.unsplash.com/photo-1511632765486-a01980e01a18?w=800",
        startDateTime: data.startDateTime,
        endDateTime: data.endDateTime,
        venue: data.venue,
        address: data.address,
        googleMapsUrl: data.googleMapsUrl || body.googleMapsUrl || null,
        latitude: data.latitude || 23.2599, // default Bhopal coordinates if none
        longitude: data.longitude || 77.4126,
        isResidential: data.isResidential,
        minAge: data.minAge,
        capacity: data.capacity,
        seatsLeft: Math.max(0, data.capacity - 1),
        feeInPaise: (data.entryFee || 0) * 100 || data.feeInPaise,
        isPaid: data.isPaid || data.entryFee > 0,
        entryFee: data.entryFee || Math.round(data.feeInPaise / 100),

        // BookMyShow Marketplace Fields:
        malePassPrice: body.malePassPrice ? Number(body.malePassPrice) : 499,
        femalePassPrice: body.femalePassPrice ? Number(body.femalePassPrice) : 199,
        couplePassPrice: body.couplePassPrice ? Number(body.couplePassPrice) : 799,
        generalPassPrice: body.generalPassPrice ? Number(body.generalPassPrice) : (data.entryFee || 399),
        fnbCoverIncluded: body.fnbCoverIncluded || null,
        tmdCommissionPercent: 0.07,
        convenienceFee: 39,
        hostUpiId: body.hostUpiId || null,
        hostPhone: body.hostPhone || user.phone || null,

        requireLinkedin: data.requireLinkedin || data.isLinkedinMandatory,
        isLinkedinMandatory: data.isLinkedinMandatory,
        organizerLinkedin: data.organizerLinkedin || null,
        attendanceMode: "REQUEST_APPROVAL",
        status: "ACTIVE",
        attendees: {
          create: {
            userId: user.id,
            status: "APPROVED",
          },
        },
      },
    });

    // Send email confirmation if user has an email or logged in via Gmail
    const userEmail =
      user.email ||
      (await prisma.authIdentity
        .findFirst({
          where: { userId: user.id, provider: "EMAIL_OTP" },
          select: { identifier: true },
        })
        .then((id) => id?.identifier)) ||
      null;

    const organizerName = user.profile?.name || "Host";

    if (userEmail) {
      sendEventCreatedEmail(userEmail, organizerName, {
        title: event.title,
        category: event.category,
        venue: event.venue,
        googleMapsUrl: event.googleMapsUrl,
        startDateTime: event.startDateTime,
        isPaid: event.isPaid,
        malePassPrice: event.malePassPrice,
        femalePassPrice: event.femalePassPrice,
        couplePassPrice: event.couplePassPrice,
        generalPassPrice: event.generalPassPrice,
      }).catch((err) => {
        console.error("Failed to send event created email:", err);
      });
    }

    // Send push notification to user
    sendPushNotificationToUser(user.id, {
      title: "🎉 Event Published!",
      body: `Your event "${event.title}" is live on the TMD Map!`,
      url: "/map",
      tag: `event-${event.id}`,
    }).catch(() => {});

    return NextResponse.json({
      success: true,
      message: "Event created successfully!",
      event: {
        id: event.id,
        title: event.title,
        category: event.category,
        startDateTime: event.startDateTime,
        endDateTime: event.endDateTime,
        venue: event.venue,
        seatsLeft: event.seatsLeft,
      },
    });
  } catch (error: any) {
    console.error("Create event error:", error);
    return NextResponse.json(
      { error: "Internal server error creating event." },
      { status: 500 }
    );
  }
}
