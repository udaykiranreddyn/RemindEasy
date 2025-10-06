from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timezone
import json
from enum import Enum

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI(title="RemindEasy API")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Enums
class TaskStatus(str, Enum):
    pending = "pending"
    completed = "completed"
    overdue = "overdue"

class ReminderStatus(str, Enum):
    scheduled = "scheduled"
    sent = "sent"
    responded = "responded"
    ignored = "ignored"

# Pydantic Models
class TaskCreate(BaseModel):
    title: str
    description: Optional[str] = None
    deadline: datetime
    priority: Optional[str] = "medium"  # high, medium, low

class Task(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    description: Optional[str] = None
    deadline: datetime
    priority: str = "medium"
    status: TaskStatus = TaskStatus.pending
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    completed_at: Optional[datetime] = None

class ReminderCreate(BaseModel):
    task_id: str
    reminder_time: datetime
    message: Optional[str] = None

class Reminder(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    task_id: str
    reminder_time: datetime
    message: Optional[str] = None
    status: ReminderStatus = ReminderStatus.scheduled
    sent_at: Optional[datetime] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserResponseCreate(BaseModel):
    reminder_id: str
    response_time_ms: int  # Time taken to respond in milliseconds
    action: str  # "clicked", "dismissed", "ignored"

class UserResponse(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    reminder_id: str
    response_time_ms: int
    action: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class OptimalTime(BaseModel):
    hour: int  # 0-23
    day_of_week: int  # 0-6 (Monday=0)
    confidence_score: float  # 0-1

# Helper functions for MongoDB serialization
def prepare_for_mongo(data):
    if isinstance(data, dict):
        for key, value in data.items():
            if isinstance(value, datetime):
                data[key] = value.isoformat()
    return data

def parse_from_mongo(item):
    if isinstance(item, dict):
        for key, value in item.items():
            if isinstance(value, str) and 'T' in value:
                try:
                    item[key] = datetime.fromisoformat(value.replace('Z', '+00:00'))
                except ValueError:
                    pass
    return item

# Task Management Routes
@api_router.post("/tasks", response_model=Task)
async def create_task(task_data: TaskCreate):
    task = Task(**task_data.dict())
    task_dict = prepare_for_mongo(task.dict())
    await db.tasks.insert_one(task_dict)
    return task

@api_router.get("/tasks", response_model=List[Task])
async def get_tasks():
    tasks = await db.tasks.find().to_list(length=None)
    return [Task(**parse_from_mongo(task)) for task in tasks]

@api_router.get("/tasks/{task_id}", response_model=Task)
async def get_task(task_id: str):
    task = await db.tasks.find_one({"id": task_id})
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return Task(**parse_from_mongo(task))

@api_router.put("/tasks/{task_id}", response_model=Task)
async def update_task(task_id: str, task_data: TaskCreate):
    task = await db.tasks.find_one({"id": task_id})
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    updated_data = task_data.dict()
    updated_data["id"] = task_id
    updated_data = prepare_for_mongo(updated_data)
    
    await db.tasks.replace_one({"id": task_id}, updated_data)
    return Task(**parse_from_mongo(updated_data))

@api_router.delete("/tasks/{task_id}")
async def delete_task(task_id: str):
    result = await db.tasks.delete_one({"id": task_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Task not found")
    return {"message": "Task deleted successfully"}

@api_router.patch("/tasks/{task_id}/complete")
async def complete_task(task_id: str):
    task = await db.tasks.find_one({"id": task_id})
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    update_data = {
        "status": TaskStatus.completed,
        "completed_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.tasks.update_one({"id": task_id}, {"$set": update_data})
    
    updated_task = await db.tasks.find_one({"id": task_id})
    return Task(**parse_from_mongo(updated_task))

# Reminder Management Routes
@api_router.post("/reminders", response_model=Reminder)
async def create_reminder(reminder_data: ReminderCreate):
    # Check if task exists
    task = await db.tasks.find_one({"id": reminder_data.task_id})
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    reminder = Reminder(**reminder_data.dict())
    reminder_dict = prepare_for_mongo(reminder.dict())
    await db.reminders.insert_one(reminder_dict)
    return reminder

@api_router.get("/reminders", response_model=List[Reminder])
async def get_reminders():
    reminders = await db.reminders.find().to_list(length=None)
    return [Reminder(**parse_from_mongo(reminder)) for reminder in reminders]

@api_router.get("/tasks/{task_id}/reminders", response_model=List[Reminder])
async def get_task_reminders(task_id: str):
    reminders = await db.reminders.find({"task_id": task_id}).to_list(length=None)
    return [Reminder(**parse_from_mongo(reminder)) for reminder in reminders]

# User Response Tracking
@api_router.post("/responses", response_model=UserResponse)
async def log_user_response(response_data: UserResponseCreate):
    # Check if reminder exists
    reminder = await db.reminders.find_one({"id": response_data.reminder_id})
    if not reminder:
        raise HTTPException(status_code=404, detail="Reminder not found")
    
    response = UserResponse(**response_data.dict())
    response_dict = prepare_for_mongo(response.dict())
    await db.user_responses.insert_one(response_dict)
    
    # Update reminder status
    await db.reminders.update_one(
        {"id": response_data.reminder_id},
        {"$set": {"status": ReminderStatus.responded}}
    )
    
    return response

@api_router.get("/responses", response_model=List[UserResponse])
async def get_user_responses():
    responses = await db.user_responses.find().to_list(length=None)
    return [UserResponse(**parse_from_mongo(response)) for response in responses]

# Analytics Routes
@api_router.get("/analytics/response-times")
async def get_response_time_analytics():
    responses = await db.user_responses.find().to_list(length=None)
    
    if not responses:
        return {"average_response_time": 0, "total_responses": 0, "response_distribution": {}}
    
    total_time = sum(r["response_time_ms"] for r in responses)
    average_time = total_time / len(responses)
    
    # Group by action type
    action_distribution = {}
    for response in responses:
        action = response["action"]
        if action not in action_distribution:
            action_distribution[action] = []
        action_distribution[action].append(response["response_time_ms"])
    
    # Calculate averages for each action
    action_averages = {}
    for action, times in action_distribution.items():
        action_averages[action] = sum(times) / len(times)
    
    return {
        "average_response_time": average_time,
        "total_responses": len(responses),
        "response_distribution": action_averages,
        "fastest_response": min(r["response_time_ms"] for r in responses),
        "slowest_response": max(r["response_time_ms"] for r in responses)
    }

# ML Prediction Routes (Simple pattern-based)
@api_router.get("/ml/optimal-times", response_model=List[OptimalTime])
async def get_optimal_reminder_times():
    responses = await db.user_responses.find({"action": "clicked"}).to_list(length=None)
    
    if not responses:
        # Default optimal times if no data
        return [
            OptimalTime(hour=9, day_of_week=1, confidence_score=0.5),
            OptimalTime(hour=14, day_of_week=1, confidence_score=0.5),
            OptimalTime(hour=17, day_of_week=1, confidence_score=0.5)
        ]
    
    # Simple analysis: find hours and days with fastest response times
    hour_performance = {}
    day_performance = {}
    
    for response in responses:
        reminder = await db.reminders.find_one({"id": response["reminder_id"]})
        if reminder:
            reminder_time = datetime.fromisoformat(reminder["reminder_time"])
            hour = reminder_time.hour
            day = reminder_time.weekday()
            
            if hour not in hour_performance:
                hour_performance[hour] = []
            hour_performance[hour].append(response["response_time_ms"])
            
            if day not in day_performance:
                day_performance[day] = []
            day_performance[day].append(response["response_time_ms"])
    
    # Find best performing times
    optimal_times = []
    for hour, times in hour_performance.items():
        avg_time = sum(times) / len(times)
        confidence = min(len(times) / 10.0, 1.0)  # More data = higher confidence
        
        for day in day_performance.keys():
            optimal_times.append(OptimalTime(
                hour=hour,
                day_of_week=day,
                confidence_score=confidence
            ))
    
    # Sort by confidence and return top 5
    optimal_times.sort(key=lambda x: x.confidence_score, reverse=True)
    return optimal_times[:5]

@api_router.get("/dashboard/stats")
async def get_dashboard_stats():
    # Get counts
    total_tasks = await db.tasks.count_documents({})
    completed_tasks = await db.tasks.count_documents({"status": "completed"})
    pending_tasks = await db.tasks.count_documents({"status": "pending"})
    total_reminders = await db.reminders.count_documents({})
    total_responses = await db.user_responses.count_documents({})
    
    # Get recent tasks
    recent_tasks = await db.tasks.find().sort("created_at", -1).limit(5).to_list(length=None)
    
    return {
        "total_tasks": total_tasks,
        "completed_tasks": completed_tasks,
        "pending_tasks": pending_tasks,
        "total_reminders": total_reminders,
        "total_responses": total_responses,
        "completion_rate": completed_tasks / max(total_tasks, 1) * 100,
        "recent_tasks": [Task(**parse_from_mongo(task)) for task in recent_tasks]
    }

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
