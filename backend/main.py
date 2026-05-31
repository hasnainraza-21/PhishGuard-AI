"""
main.py — PhishGuard AI FastAPI Backend
=========================================
Run:
    cd backend
    uvicorn main:app --host 0.0.0.0 --port 8000 --reload

Endpoints:
    GET  /           → welcome message (fixes blank page issue)
    GET  /health     → model status
    POST /analyze    → main prediction endpoint
    GET  /features/schema → feature list for frontend
"""

import time
import traceback
from typing import Any, Dict

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, validator

from .feature_extractor import extract_features, features_to_ordered_dict, FEATURE_ORDER
from .inference import predict, health_check

# ── App ───────────────────────────────────────────────────────────────────────
app = FastAPI(
    title="PhishGuard AI API",
    description="DistilBERT + Feature-based phishing URL detection",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],       # restrict to your Vercel domain in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Schemas ───────────────────────────────────────────────────────────────────
class AnalyzeRequest(BaseModel):
    url: str

    @validator("url")
    def validate_url(cls, v):
        v = v.strip()
        if not v:
            raise ValueError("URL cannot be empty")
        if len(v) > 2048:
            raise ValueError("URL too long")
        if not v.startswith(("http://", "https://")):
            v = "https://" + v
        return v


# ── Feature categories (for /features/schema) ────────────────────────────────
FEATURE_CATEGORIES = {
    "URLLength": "URL Structure",      "DomainLength": "URL Structure",
    "IsDomainIP": "URL Structure",     "TLD": "URL Structure",
    "TLDLength": "URL Structure",      "NoOfSubDomain": "URL Structure",
    "URLSimilarityIndex": "URL Analysis", "CharContinuationRate": "URL Analysis",
    "TLDLegitimateProb": "URL Analysis",  "URLCharProb": "URL Analysis",
    "HasObfuscation": "Obfuscation",   "NoOfObfuscatedChar": "Obfuscation",
    "ObfuscationRatio": "Obfuscation",
    "NoOfLettersInURL": "Char Stats",  "LetterRatioInURL": "Char Stats",
    "NoOfDegitsInURL": "Char Stats",   "DegitRatioInURL": "Char Stats",
    "NoOfEqualsInURL": "Special Chars","NoOfQMarkInURL": "Special Chars",
    "NoOfAmpersandInURL": "Special Chars",
    "NoOfOtherSpecialCharsInURL": "Special Chars",
    "SpacialCharRatioInURL": "Special Chars",
    "IsHTTPS": "Security",             "HasFavicon": "Security",
    "Robots": "Security",              "HasExternalFormSubmit": "Security",
    "HasHiddenFields": "Security",     "HasPasswordField": "Security",
    "LineOfCode": "Page Content",      "LargestLineLength": "Page Content",
    "HasTitle": "Page Content",        "DomainTitleMatchScore": "Page Content",
    "URLTitleMatchScore": "Page Content", "IsResponsive": "Page Content",
    "HasDescription": "Page Content",  "HasCopyrightInfo": "Page Content",
    "NoOfImage": "Page Content",       "NoOfCSS": "Page Content",
    "NoOfJS": "Page Content",
    "NoOfURLRedirect": "Behavior",     "NoOfSelfRedirect": "Behavior",
    "NoOfPopup": "Behavior",           "NoOfiFrame": "Behavior",
    "HasSocialNet": "Behavior",        "HasSubmitButton": "Behavior",
    "Bank": "Keywords",                "Pay": "Keywords",
    "Crypto": "Keywords",
    "NoOfSelfRef": "Links",            "NoOfEmptyRef": "Links",
    "NoOfExternalRef": "Links",
}

# ── Routes ────────────────────────────────────────────────────────────────────

@app.get("/")
async def root():
    """Root route — fixes the blank page when visiting http://127.0.0.1:8000"""
    return {
        "name":    "PhishGuard AI API",
        "version": "1.0.0",
        "status":  "running",
        "docs":    "http://127.0.0.1:8000/docs",
        "usage":   "POST /analyze  with  {\"url\": \"https://example.com\"}",
    }


@app.get("/health")
async def health():
    """Model and system health check."""
    status = health_check()
    return {
        "status":         "healthy" if status["model_loaded"] else "degraded",
        "active_model":   status["active_model"],
        "bert_available": status["bert_available"],
        "feature_count":  status["feature_count"],
        "version":        "1.0.0",
    }


@app.post("/analyze")
async def analyze(request: AnalyzeRequest):
    """
    Main endpoint. Accepts a URL, extracts features, runs the model.

    Returns prediction, confidence, extracted features, and which model was used.
    """
    start = time.time()
    url   = request.url

    try:
        # Step 1 — extract features from the URL
        raw_features     = extract_features(url)
        ordered_features = features_to_ordered_dict(raw_features)

        # Step 2 — run model inference (DistilBERT if available, else LR)
        result = predict(url=url, features=raw_features)

        elapsed_ms = int((time.time() - start) * 1000)

        return {
            "url":                url,
            "prediction":         result["prediction"],
            "confidence":         result["confidence"],
            "probabilities":      result["probabilities"],
            "label":              result["label"],
            "model_used":         result["model_used"],
            "features":           ordered_features,
            "feature_count":      len(ordered_features),
            "processing_time_ms": elapsed_ms,
        }

    except FileNotFoundError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")


@app.get("/features/schema")
async def features_schema():
    """Returns the full feature list with categories (used by frontend)."""
    return {
        "features": [
            {
                "name":     f,
                "category": FEATURE_CATEGORIES.get(f, "Other"),
                "index":    i,
            }
            for i, f in enumerate(FEATURE_ORDER)
        ],
        "total": len(FEATURE_ORDER),
    }


# ── Entry point (for running directly) ───────────────────────────────────────
if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
