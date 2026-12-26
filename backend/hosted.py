"""Serve the exported Next.js site and API from a single origin."""
from pathlib import Path
from uuid import UUID

from fastapi import FastAPI
from fastapi.responses import RedirectResponse
from fastapi.staticfiles import StaticFiles

from app.main import app as api

site = Path(__file__).resolve().parents[1] / "frontend" / "out"
app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
app.mount("/api", api)


@app.get("/halls/{hall_id}")
async def legacy_venue(hall_id: UUID):
    return RedirectResponse(f"/venue?id={hall_id}")


class ExportedSite(StaticFiles):
    async def get_response(self, path, scope):
        # Map extensionless page requests, leaving Next assets and RSC payloads intact.
        if path != "." and not Path(path).suffix:
            path += ".html"
        return await super().get_response(path, scope)


app.mount("/", ExportedSite(directory=site, html=True))
