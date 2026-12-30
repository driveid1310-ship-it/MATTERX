from fastapi import APIRouter

from app.api.v1 import (
    auth,
    categories,
    dashboard,
    engineering,
    health,
    materials,
    processes,
    research,
    routes,
    scanner,
    sources,
)

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(materials.router)
api_router.include_router(categories.router)
api_router.include_router(processes.router)
api_router.include_router(routes.router)
api_router.include_router(research.router)
api_router.include_router(scanner.router)
api_router.include_router(sources.router)
api_router.include_router(dashboard.router)
api_router.include_router(engineering.router)
