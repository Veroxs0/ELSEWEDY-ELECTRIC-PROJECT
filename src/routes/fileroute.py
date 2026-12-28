"""Legacy text-splitting route. Binary document parsing is not supported here."""
from fastapi import APIRouter, Depends, HTTPException, UploadFile
from langchain_text_splitters import RecursiveCharacterTextSplitter

from src.auth_deps import get_current_user
from src.security_controls import read_limited_upload

accept_files = APIRouter(prefix="/file", dependencies=[Depends(get_current_user)])


@accept_files.post("/upload")
async def file_processing(file: UploadFile):
    allowed_types = {
        "application/pdf",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    }
    if file.content_type not in allowed_types:
        raise HTTPException(415, "Only PDF and DOCX are supported.")
    data = await read_limited_upload(file)
    try:
        text = data.decode("utf-8")
    except UnicodeDecodeError as exc:
        # This legacy handler is only a text splitter, not a PDF/DOCX parser.
        raise HTTPException(415, "Document extraction is not supported by this handler.") from exc
    splitter = RecursiveCharacterTextSplitter(chunk_size=100, chunk_overlap=50)
    return splitter.split_text(text)
