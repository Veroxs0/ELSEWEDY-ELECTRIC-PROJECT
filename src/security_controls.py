"""Shared security controls; independent of the AI providers."""
import hashlib
import json

from fastapi import HTTPException, UploadFile


def scoped_agent_session(user: dict, namespace: str, supplied_id: str | None,
                         *, resource_id: str | None = None) -> str:
    """Derive an internal conversation identifier from a trusted principal.

    The caller's label is never an authorization credential. Versioned,
    unambiguous encoding separates users, roles, workflows and project IDs.
    """
    label = (supplied_id or "default").strip()
    if not label or len(label) > 120 or any(ord(char) < 32 for char in label):
        raise HTTPException(400, "Invalid conversation label.")
    parts = [2, user["id"], user["role"], namespace, resource_id, label]
    fingerprint = hashlib.sha256(
        json.dumps(parts, ensure_ascii=True, separators=(",", ":")).encode("utf-8")
    ).hexdigest()
    return "conversation-v2-" + fingerprint


MAX_UPLOAD_BYTES = 10 * 1024 * 1024


async def read_limited_upload(file: UploadFile, *, max_bytes: int = MAX_UPLOAD_BYTES) -> bytes:
    """Limit bytes held by a route; deploy an ingress body cap as well."""
    if file.size is not None and file.size > max_bytes:
        raise HTTPException(413, "File exceeds the permitted size.")
    chunks: list[bytes] = []
    remaining = max_bytes
    while True:
        chunk = await file.read(min(65536, remaining + 1))
        if not chunk:
            break
        remaining -= len(chunk)
        if remaining < 0:
            raise HTTPException(413, "File exceeds the permitted size.")
        chunks.append(chunk)
    if not chunks:
        raise HTTPException(400, "Empty document.")
    return b"".join(chunks)


def safe_document_name(filename: str | None) -> str:
    name = (filename or "document").replace(chr(92), "/").rsplit("/", 1)[-1].strip()
    if not name or name in (".", "..") or len(name) > 255 or any(ord(c) < 32 for c in name):
        raise HTTPException(400, "Invalid document name.")
    return name
