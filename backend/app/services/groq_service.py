"""
Groq LLM Service
─────────────────
Interfaces with the Groq API (FREE tier) running Llama 3.1 models.
Uses httpx directly with proper Bearer token auth.

- Large model (70B) for complex analysis: classification, structured extraction, summaries
- Small model (8B) for fast tasks: simple Q&A formatting
"""

import json
import logging
import re
import time

import httpx

from app.config import settings

logger = logging.getLogger(__name__)

GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"

# Free tier limits are tight — wait between calls to avoid rate limits
RATE_LIMIT_DELAY = 15  # seconds between API calls
MAX_RETRIES = 3


class GroqService:
    """Wraps Groq API calls for insurance policy analysis."""

    def __init__(self):
        self.api_key = settings.GROQ_API_KEY
        self.model_large = settings.GROQ_MODEL_LARGE
        self.model_small = settings.GROQ_MODEL_SMALL
        self._last_call_time = 0.0
        logger.info("GroqService initialized (key starts with: %s...)", self.api_key[:8])

    # ── Core API call ─────────────────────────────────────────

    def _call(self, messages: list[dict], model: str | None = None,
              temperature: float = 0.3, max_tokens: int = 2048) -> str:
        """
        Make a chat completion call to Groq using httpx with Bearer auth.
        Includes rate-limit awareness and retry logic for free tier.
        """
        model = model or self.model_large
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }
        payload = {
            "model": model,
            "messages": messages,
            "temperature": temperature,
            "max_tokens": max_tokens,
        }

        for attempt in range(1, MAX_RETRIES + 1):
            # Respect rate limits: wait between calls
            elapsed = time.time() - self._last_call_time
            if elapsed < RATE_LIMIT_DELAY:
                wait = RATE_LIMIT_DELAY - elapsed
                logger.info("Rate limit: waiting %.1fs before next API call...", wait)
                time.sleep(wait)

            try:
                with httpx.Client(timeout=120.0) as client:
                    self._last_call_time = time.time()
                    response = client.post(GROQ_API_URL, headers=headers, json=payload)
                    response.raise_for_status()
                    data = response.json()
                    return data["choices"][0]["message"]["content"].strip()
            except httpx.HTTPStatusError as e:
                status = e.response.status_code
                # Rate limit or payload too large — wait and retry with back-off
                if status in (413, 429) and attempt < MAX_RETRIES:
                    wait = RATE_LIMIT_DELAY * attempt * 2
                    logger.warning(
                        "Groq rate limit (HTTP %s), retry %d/%d in %ds...",
                        status, attempt, MAX_RETRIES, wait,
                    )
                    time.sleep(wait)
                    continue
                logger.error("Groq API HTTP error %s: %s", status, e.response.text)
                raise RuntimeError(
                    f"LLM service error (HTTP {status}): {e.response.text}"
                ) from e
            except Exception as e:
                logger.error("Groq API call failed: %s", e)
                raise RuntimeError(f"LLM service error: {e}") from e

        raise RuntimeError("Groq API: max retries exceeded")

    # ── Policy Classification ─────────────────────────────────

    def classify_policy(self, text_excerpt: str) -> str:
        """
        Determine the type of insurance policy from its text.
        Uses first ~2000 words to stay within token limits.
        """
        excerpt = " ".join(text_excerpt.split()[:800])
        messages = [
            {
                "role": "system",
                "content": (
                    "You are an insurance document classifier. "
                    "Given the text of an insurance policy, identify the type. "
                    "Respond with ONLY one of: Health, Auto, Home, Life, Dental, Vision, "
                    "Disability, Travel, Pet, Renters, Umbrella, Business, Other. "
                    "One word only."
                ),
            },
            {"role": "user", "content": f"Classify this insurance policy:\n\n{excerpt}"},
        ]
        result = self._call(messages, temperature=0.1, max_tokens=20)
        classification = result.split()[0].strip(".,;:!\"'")
        logger.info("Policy classified as: %s", classification)
        return classification

    # ── Structured Data Extraction ────────────────────────────

    def extract_structured_data(self, text: str, policy_type: str) -> dict:
        """
        Extract key structured fields from the policy text as JSON.
        Uses low temperature for accuracy.
        """
        excerpt = " ".join(text.split()[:1500])
        messages = [
            {
                "role": "system",
                "content": (
                    "You are an expert insurance policy analyst. "
                    "Extract structured information from the policy text and return valid JSON. "
                    "Include these fields (use null if not found):\n"
                    "{\n"
                    '  "policy_type": "string",\n'
                    '  "policy_holder": "string or null",\n'
                    '  "insurance_company": "string or null",\n'
                    '  "policy_number": "string or null",\n'
                    '  "effective_date": "string or null",\n'
                    '  "expiration_date": "string or null",\n'
                    '  "coverage_sections": [{"name": "string", "description": "string", "limit": "string or null"}],\n'
                    '  "exclusions": ["string"],\n'
                    '  "deductibles": [{"type": "string", "amount": "string"}],\n'
                    '  "copays": [{"service": "string", "amount": "string"}],\n'
                    '  "out_of_pocket_maximum": "string or null",\n'
                    '  "premium": "string or null",\n'
                    '  "key_benefits": ["string"],\n'
                    '  "important_phone_numbers": [{"name": "string", "number": "string"}]\n'
                    "}\n"
                    "Return ONLY valid JSON, no other text."
                ),
            },
            {
                "role": "user",
                "content": f"Extract structured data from this {policy_type} insurance policy:\n\n{excerpt}",
            },
        ]
        raw = self._call(messages, temperature=0.1, max_tokens=4096)
        return self._parse_json_response(raw)

    # ── Plain English Summary ─────────────────────────────────

    def generate_summary(self, text: str, policy_type: str, structured_data: dict) -> str:
        """
        Generate a plain-English summary that a non-expert can understand.
        Organized into clear sections for readability.
        """
        excerpt = " ".join(text.split()[:1200])
        structured_str = json.dumps(structured_data, indent=2) if structured_data else "Not available"

        messages = [
            {
                "role": "system",
                "content": (
                    "You are a friendly insurance advisor explaining a policy to someone "
                    "who has never read an insurance document before. "
                    "Write in clear, simple English. Avoid jargon. "
                    "Use the following sections with markdown headers:\n\n"
                    "## What This Policy Is\n"
                    "Brief overview of what kind of insurance this is and who provides it.\n\n"
                    "## Your Costs\n"
                    "Premiums, deductibles, copays, out-of-pocket maximums.\n\n"
                    "## What's Covered\n"
                    "Main coverage areas explained simply.\n\n"
                    "## What's NOT Covered\n"
                    "Key exclusions people should know about.\n\n"
                    "## Key Numbers to Remember\n"
                    "Important dollar amounts, dates, phone numbers.\n\n"
                    "## Tips & Things to Watch Out For\n"
                    "Practical advice based on this specific policy.\n\n"
                    "Keep it concise but thorough. Use bullet points where helpful."
                ),
            },
            {
                "role": "user",
                "content": (
                    f"Summarize this {policy_type} insurance policy in plain English.\n\n"
                    f"Structured data:\n{structured_str}\n\n"
                    f"Policy text:\n{excerpt}"
                ),
            },
        ]
        return self._call(messages, temperature=0.7, max_tokens=4096)

    # ── RAG-based Q&A ─────────────────────────────────────────

    def answer_question(self, question: str, context_chunks: list[str],
                        policy_type: str | None = None) -> str:
        """
        Answer a user's question about their policy using retrieved context chunks.
        This is the 'Generation' step of RAG.
        """
        context = "\n\n---\n\n".join(context_chunks)
        policy_label = f" ({policy_type} policy)" if policy_type else ""

        messages = [
            {
                "role": "system",
                "content": (
                    "You are a helpful insurance advisor. Answer the user's question "
                    f"about their insurance policy{policy_label} using ONLY the provided context. "
                    "If the answer is not in the context, say so honestly. "
                    "Explain in plain, simple English. Be specific about dollar amounts, "
                    "dates, and coverage details when available. "
                    "If the question is ambiguous, address the most likely interpretation."
                ),
            },
            {
                "role": "user",
                "content": (
                    f"Context from the policy document:\n\n{context}\n\n"
                    f"Question: {question}"
                ),
            },
        ]
        return self._call(messages, temperature=0.3, max_tokens=2048)

    # ── Helpers ───────────────────────────────────────────────

    @staticmethod
    def _parse_json_response(raw: str) -> dict:
        """
        Parse JSON from an LLM response, handling common issues
        like markdown code blocks wrapping the JSON.
        """
        cleaned = re.sub(r"^```(?:json)?\s*\n?", "", raw, flags=re.MULTILINE)
        cleaned = re.sub(r"\n?```\s*$", "", cleaned, flags=re.MULTILINE)
        cleaned = cleaned.strip()

        try:
            return json.loads(cleaned)
        except json.JSONDecodeError:
            match = re.search(r"\{[\s\S]*\}", cleaned)
            if match:
                try:
                    return json.loads(match.group())
                except json.JSONDecodeError:
                    pass
            logger.warning("Failed to parse JSON from LLM response, returning raw text")
            return {"raw_response": raw, "parse_error": True}
