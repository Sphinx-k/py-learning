from fastapi import FastAPI

from app.api.visualizations import router as visualizations_router


app = FastAPI(title="Python Learning Studio Backend")
app.include_router(visualizations_router)


@app.get("/health")
def health() -> dict[str, str]:
    return {
        "status": "ok",
        "service": "python-learning-studio-backend",
    }
