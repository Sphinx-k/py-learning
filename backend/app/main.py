from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.visualizations import router as visualizations_router


app = FastAPI(title="Python Learning Studio Backend")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5173",
        "http://localhost:5173",
    ],
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["content-type"],
)
app.include_router(visualizations_router)


@app.get("/health")
def health() -> dict[str, str]:
    return {
        "status": "ok",
        "service": "python-learning-studio-backend",
    }
