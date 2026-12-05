package com.tmd.thematchdate.data.model

import kotlinx.serialization.Serializable

// --- Common Error ---
@Serializable
data class ApiErrorResponse(
    val error: String? = null,
    val code: String? = null,
    val limitReached: Boolean? = null,
    val resetAt: String? = null,
    val secondsUntilReset: Long? = null,
    val retryAfterSeconds: Int? = null,
)

// --- Auth ---
@Serializable
data class SendOtpRequest(
    val provider: String, // "PHONE_OTP" or "EMAIL_OTP"
    val identifier: String,
)

@Serializable
data class SendOtpResponse(
    val success: Boolean = false,
    val message: String? = null,
    val devOtp: String? = null,
    val error: String? = null,
)

@Serializable
data class VerifyOtpRequest(
    val provider: String,
    val identifier: String,
    val otp: String,
)

@Serializable
data class AuthUserBasic(
    val id: String = "",
    val phone: String? = null,
    val email: String? = null,
    val role: String = "USER",
    val status: String = "ACTIVE",
)

@Serializable
data class VerifyOtpResponse(
    val success: Boolean = false,
    val message: String? = null,
    val user: AuthUserBasic? = null,
    val hasProfile: Boolean = false,
    val error: String? = null,
)

@Serializable
data class AuthMeResponse(
    val user: AuthenticatedUserDto? = null,
    val hasProfile: Boolean = false,
    val error: String? = null,
)

@Serializable
data class AuthenticatedUserDto(
    val id: String = "",
    val phone: String? = null,
    val email: String? = null,
    val role: String = "USER",
    val status: String = "ACTIVE",
    val isVerified: Boolean = false,
    val profile: UserProfileDto? = null,
    val activeSubscription: ActiveSubscriptionDto? = null,
    val entitlements: UserEntitlementsDto? = null,
)

@Serializable
data class UserProfileDto(
    val id: String = "",
    val name: String = "",
    val age: Int = 18,
    val gender: String = "",
    val interestedIn: String = "",
    val city: String = "",
    val bio: String? = null,
    val profession: String? = null,
    val education: String? = null,
    val height: Int? = null,
    val relationshipIntention: String = "NOT_SURE_YET",
    val isNameLocked: Boolean = true,
    val photos: List<ProfilePhotoDto> = emptyList(),
)

@Serializable
data class ProfilePhotoDto(
    val id: String = "",
    val url: String = "",
    val order: Int = 0,
    val isPrimary: Boolean = false,
    val status: String = "APPROVED",
)

@Serializable
data class ActiveSubscriptionDto(
    val id: String = "",
    val planId: String = "",
    val status: String = "ACTIVE",
    val startDate: String = "",
    val endDate: String = "",
    val plan: PlanSummaryDto? = null,
)

@Serializable
data class PlanSummaryDto(
    val code: String = "FREE",
    val name: String = "Free",
    val priceInPaise: Int = 0,
    val durationDays: Int = 365,
    val isPro: Boolean = false,
)

@Serializable
data class UserEntitlementsDto(
    val swipesLimitPerWindow: Int? = 25,
    val canRewind: Boolean = false,
    val canSelectCity: Boolean = false,
    val canChangeName: Boolean = false,
    val canHostEvents: Boolean = false,
    val hasAds: Boolean = true,
)

// --- Discovery ---
@Serializable
data class CandidateInterestDto(
    val id: String = "",
    val name: String = "",
    val icon: String? = null,
)

@Serializable
data class CandidateCardDto(
    val userId: String = "",
    val name: String = "",
    val age: Int = 18,
    val gender: String = "",
    val city: String = "",
    val bio: String? = null,
    val profession: String? = null,
    val education: String? = null,
    val height: Int? = null,
    val relationshipIntention: String = "NOT_SURE_YET",
    val isVerified: Boolean = false,
    val photos: List<ProfilePhotoDto> = emptyList(),
    val interests: List<CandidateInterestDto> = emptyList(),
    val promptQuestion: String? = null,
    val promptAnswer: String? = null,
    val anthemTitle: String? = null,
    val anthemArtist: String? = null,
    val anthemCoverUrl: String? = null,
    val voicePromptUrl: String? = null,
    val voicePromptDuration: Int? = null,
)

@Serializable
data class DiscoveryFeedResponse(
    val candidates: List<CandidateCardDto> = emptyList(),
    val totalCount: Int = 0,
    val cityFiltered: String = "",
    val canSelectCity: Boolean = false,
    val nextCursor: String? = null,
    val swipeCount: Int = 0,
    val swipesRemaining: Int? = null,
    val totalLimit: Int? = null,
)

@Serializable
data class SwipeRequest(
    val targetUserId: String,
    val action: String, // "LIKE" or "PASS"
    val comment: String? = null,
    val replyType: String? = null,
    val replyContext: String? = null,
)

@Serializable
data class MatchedUserDto(
    val id: String = "",
    val name: String = "",
    val photoUrl: String? = null,
)

@Serializable
data class MatchPopupDto(
    val id: String = "",
    val conversationId: String = "",
    val matchedUser: MatchedUserDto? = null,
)

@Serializable
data class SwipeResponse(
    val success: Boolean = false,
    val action: String = "",
    val isMatch: Boolean = false,
    val match: MatchPopupDto? = null,
    val swipeCount: Int = 0,
    val swipesRemaining: Int? = null,
    val totalLimit: Int? = null,
    val error: String? = null,
    val limitReached: Boolean? = null,
    val secondsUntilReset: Long? = null,
)

@Serializable
data class RewindResponse(
    val success: Boolean = false,
    val rewoundUserId: String? = null,
    val candidate: CandidateCardDto? = null,
    val error: String? = null,
    val code: String? = null,
)

// --- Matches & Chat ---
@Serializable
data class MatchPartnerDto(
    val userId: String = "",
    val name: String = "",
    val age: Int = 21,
    val city: String = "",
    val photoUrl: String? = null,
    val isVerified: Boolean = false,
)

@Serializable
data class LastMessageDto(
    val id: String = "",
    val content: String = "",
    val senderId: String = "",
    val createdAt: String = "",
    val isFromMe: Boolean = false,
    val status: String = "SENT",
)

@Serializable
data class MatchItemDto(
    val matchId: String = "",
    val conversationId: String = "",
    val matchedAt: String = "",
    val partner: MatchPartnerDto = MatchPartnerDto(),
    val lastMessage: LastMessageDto? = null,
)

@Serializable
data class MatchesResponse(
    val matches: List<MatchItemDto> = emptyList(),
    val count: Int = 0,
)

@Serializable
data class ChatMediaDto(
    val id: String = "",
    val isViewOnce: Boolean = true,
    val isOpened: Boolean = false,
    val isExpired: Boolean = false,
    val canOpen: Boolean = false,
    val openedAt: String? = null,
)

@Serializable
data class ChatMessageDto(
    val id: String = "",
    val conversationId: String = "",
    val senderId: String = "",
    val isFromMe: Boolean = false,
    val content: String = "",
    val type: String = "TEXT", // "TEXT" or "VIEW_ONCE_PHOTO"
    val status: String = "SENT",
    val createdAt: String = "",
    val media: ChatMediaDto? = null,
)

@Serializable
data class ChatPartnerHeaderDto(
    val userId: String = "",
    val name: String = "",
    val photoUrl: String? = null,
    val isVerified: Boolean = false,
    val lastActiveAt: String = "",
)

@Serializable
data class ChatMessagesResponse(
    val messages: List<ChatMessageDto> = emptyList(),
    val partner: ChatPartnerHeaderDto? = null,
    val nextCursor: String? = null,
    val prevCursor: String? = null,
    val hasMore: Boolean = false,
)

@Serializable
data class SendMessageRequest(
    val type: String = "TEXT",
    val content: String,
    val mediaBase64: String? = null,
)

@Serializable
data class SendMessageResponse(
    val success: Boolean = false,
    val message: ChatMessageDto? = null,
    val error: String? = null,
)

@Serializable
data class ViewOnceOpenResponse(
    val success: Boolean = false,
    val streamToken: String? = null,
    val expiresInSeconds: Int = 60,
    val error: String? = null,
    val code: String? = null,
)

// --- Events ---
@Serializable
data class EventOrganizerDto(
    val id: String = "",
    val name: String = "Organizer",
    val photoUrl: String? = null,
    val isVerified: Boolean = false,
)

@Serializable
data class EventSampleAttendeeDto(
    val userId: String = "",
    val name: String = "Attendee",
    val photoUrl: String? = null,
)

@Serializable
data class EventDto(
    val id: String = "",
    val title: String = "",
    val category: String = "",
    val description: String? = null,
    val coverPhotoUrl: String? = null,
    val startDateTime: String = "",
    val endDateTime: String = "",
    val venue: String? = null,
    val address: String? = null,
    val googleMapsUrl: String? = null,
    val malePassPrice: Int? = null,
    val femalePassPrice: Int? = null,
    val couplePassPrice: Int? = null,
    val generalPassPrice: Int? = null,
    val capacity: Int? = null,
    val seatsLeft: Int? = null,
    val attendeeCount: Int = 0,
    val isPaid: Boolean = false,
    val myAttendanceStatus: String? = null,
    val isOrganizer: Boolean = false,
    val isFeatured: Boolean = false,
    val organizer: EventOrganizerDto? = null,
    val sampleAttendees: List<EventSampleAttendeeDto> = emptyList(),
)

@Serializable
data class EventsResponse(
    val events: List<EventDto> = emptyList(),
    val count: Int = 0,
)

// --- Discovery History (Liked / Passed) & Incoming Requests ---
@Serializable
data class HistoryItemDto(
    val id: String = "",
    val userId: String = "",
    val name: String = "",
    val age: Int = 18,
    val gender: String = "",
    val city: String = "",
    val profession: String? = null,
    val relationshipIntention: String? = null,
    val photoUrl: String? = null,
    val isVerified: Boolean = false,
    val comment: String? = null,
    val status: String = "",
    val statusLabel: String = "",
    val createdAt: String = "",
)

@Serializable
data class DiscoveryHistoryResponse(
    val success: Boolean = false,
    val type: String = "liked",
    val items: List<HistoryItemDto> = emptyList(),
    val totalCount: Int = 0,
)

@Serializable
data class IncomingRequestSenderDto(
    val id: String = "",
    val name: String = "",
    val age: Int = 18,
    val city: String = "",
    val bio: String? = null,
    val profession: String? = null,
    val isVerified: Boolean = false,
    val photoUrl: String? = null,
)

@Serializable
data class IncomingRequestDto(
    val id: String = "",
    val createdAt: String = "",
    val comment: String? = null,
    val replyType: String = "GENERAL",
    val sender: IncomingRequestSenderDto = IncomingRequestSenderDto(),
)

@Serializable
data class ChatRequestsResponse(
    val requests: List<IncomingRequestDto> = emptyList(),
    val isPaid: Boolean = false,
    val totalCount: Int = 0,
)

@Serializable
data class RequestActionRequest(
    val likeId: String,
)

@Serializable
data class RequestActionResponse(
    val success: Boolean = false,
    val message: String? = null,
    val conversationId: String? = null,
    val error: String? = null,
)

// --- Plans ---
@Serializable
data class PlanItemDto(
    val id: String = "",
    val code: String = "",
    val name: String = "",
    val priceInPaise: Int = 0,
    val priceInRupees: Int = 0,
    val durationDays: Int = 0,
    val isPro: Boolean = false,
    val features: List<String> = emptyList(),
    val isActive: Boolean = false,
)

@Serializable
data class PlansResponse(
    val plans: List<PlanItemDto> = emptyList(),
    val activePlanCode: String = "FREE",
)
