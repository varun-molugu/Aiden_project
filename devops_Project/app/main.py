from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import engine, Base
from app.routes import auth, tickets, dashboard

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="DevOps Incident Management System",
    description=(
        "MVP Backend for managing DevOps incidents and service requests. "
        "Supports Infrastructure and Application incident categories with "
        "JWT authentication, SLA tracking, approval workflows, and email notifications."
    ),
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(tickets.router)
app.include_router(dashboard.router)


@app.get("/", tags=["Health"])
def root():
    return {
        "message": "DevOps Incident Management System",
        "status": "running",
        "docs": "/docs",
        "version": "1.0.0",
    }
