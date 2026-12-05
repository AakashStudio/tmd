package com.tmd.thematchdate

import com.tmd.thematchdate.data.model.DiscoveryFeedResponse
import com.tmd.thematchdate.data.model.SwipeResponse
import kotlinx.serialization.json.Json
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class TmdModelsTest {
    private val json = Json {
        ignoreUnknownKeys = true
        coerceInputValues = true
    }

    @Test
    fun discoveryFeedResponse_parsesCorrectly() {
        val raw = """
            {
              "candidates": [
                {
                  "userId": "u1",
                  "name": "Aarohi",
                  "age": 24,
                  "gender": "FEMALE",
                  "city": "Indore",
                  "isVerified": true,
                  "photos": [{"id": "p1", "url": "/uploads/photos/a.jpg", "isPrimary": true, "order": 0}],
                  "interests": [{"id": "i1", "name": "Coffee", "icon": "☕"}]
                }
              ],
              "totalCount": 1,
              "cityFiltered": "Indore",
              "swipesRemaining": 25
            }
        """.trimIndent()

        val parsed = json.decodeFromString<DiscoveryFeedResponse>(raw)
        assertEquals(1, parsed.candidates.size)
        assertEquals("Aarohi", parsed.candidates.first().name)
        assertEquals(25, parsed.swipesRemaining)
    }

    @Test
    fun swipeResponse_matchParsesCorrectly() {
        val raw = """
            {
              "success": true,
              "action": "LIKE",
              "isMatch": true,
              "match": {
                "id": "m1",
                "conversationId": "c1",
                "matchedUser": {"id": "u1", "name": "Aarohi", "photoUrl": "/a.jpg"}
              }
            }
        """.trimIndent()

        val parsed = json.decodeFromString<SwipeResponse>(raw)
        assertTrue(parsed.isMatch)
        assertEquals("c1", parsed.match?.conversationId)
    }
}
