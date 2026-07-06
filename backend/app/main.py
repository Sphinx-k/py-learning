from fastapi import FastAPI


app = FastAPI(title="Python Learning Studio Backend")


@app.get("/health")
def health() -> dict[str, str]:
    return {
        "status": "ok",
        "service": "python-learning-studio-backend",
    }
