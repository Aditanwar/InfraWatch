# InfraWatch

InfraWatch is a lightweight, real-time system telemetry monitoring and alerting engine. It collects, logs, and visualizes vital server statistics (CPU utilization, RAM consumption, Disk I/O, Network speeds, open TCP connections, and system latencies), offering instantaneous metrics streaming and automated Telegram alert dispatches when system thresholds are breached.

## System Architecture

```mermaid
graph TD
    Client[React/TS Frontend Dashboard] <-->|WebSockets / HTTP API| Backend[FastAPI Backend Engine]
    Backend -->|Saves Metric History| DB[(SQLite Database)]
    Backend -->|Pushes Alerts| TG[Telegram Bot API]
    Prometheus[Prometheus Server] --->|Scrapes /metrics| Backend
    MonitorLoop[System Monitor Background Thread] -->|Gathers Stats via psutil| Backend
    AlertLoop[Alert Engine Evaluator Thread] -->|Checks Config/DB Alerts| Backend
```

## Features

- **Real-Time Dashboards**: Smoothly rendered data charts visualizing metrics history using React, Recharts, and WebSockets.
- **Background Telemetry Collector**: Multi-threaded FastAPI background daemon collecting live stats using `psutil`.
- **Intelligent Alerting System**: Evaluates warning and critical system limits, logging alerts and notifying channels immediately.
- **Telegram Notification Gateway**: Built-in webhook notifier targeting specific operators/chats with instant critical notifications.
- **Prometheus Scrape Handler**: Exposes standard `/metrics` endpoint compliant with OpenTelemetry standards.
- **Docker-First Architecture**: Orchestrated multi-container stack for immediate local deployment and isolation.

---

## Tech Stack

*   **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Recharts (Data Visualization), Lucide React (Icons)
*   **Backend**: FastAPI (Python 3.11), SQLAlchemy ORM, SQLite (local state/metrics persistence), Pydantic v2 (Validation), psutil
*   **Telemetry**: Prometheus Client, Websockets (FastAPI Native)
*   **Infrastructure**: Docker, Docker Compose, Nginx (Frontend Reverse Proxy)

---

## Getting Started

### Prerequisites

Ensure you have the following installed on your machine:
*   [Docker & Docker Compose](https://www.docker.com/products/docker-desktop)
*   [Python 3.11+](https://www.python.org/downloads/) (if running bare-metal)
*   [Node.js 18+](https://nodejs.org/) (if running bare-metal)

### Quickstart (Docker Compose)

The easiest way to boot up the entire InfraWatch monitoring pipeline is via Docker Compose.

1.  Clone the repository:
    ```bash
    git clone https://github.com/Aditanwar/InfraWatch.git
    cd InfraWatch
    ```

2.  Copy `.env.example` to `.env` and fill out optional Telegram keys:
    ```bash
    cp .env.example .env
    ```

3.  Build and run the containers:
    ```bash
    docker-compose up --build
    ```

Once the stack is active:
*   **Frontend Dashboard**: `http://localhost:3000`
*   **FastAPI REST Backend & WebSockets**: `http://localhost:8000`
*   **Prometheus Console**: `http://localhost:9090`
*   **FastAPI Swagger Docs**: `http://localhost:8000/docs`

---

## Bare-Metal Local Development

If you wish to run/develop the applications outside of Docker:

### 1. Backend Setup

1.  Navigate to the backend directory:
    ```bash
    cd backend
    ```

2.  Create a virtual environment and activate it:
    ```bash
    # Windows
    python -m venv venv
    .\venv\Scripts\activate

    # macOS/Linux
    python3 -m venv venv
    source venv/bin/activate
    ```

3.  Install dependencies:
    ```bash
    pip install -r requirements.txt
    ```

4.  Run the application using Uvicorn:
    ```bash
    uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
    ```

### 2. Frontend Setup

1.  Navigate to the frontend directory:
    ```bash
    cd ../frontend
    ```

2.  Install NPM packages:
    ```bash
    npm install
    ```

3.  Launch the Vite development server:
    ```bash
    npm run dev
    ```
    The site will be running on `http://localhost:5173`. Make sure to configure API reverse-proxying or CORS to point to `http://localhost:8000`.

---

## Configuration & Thresholds

System settings can be updated directly from the **Settings** view in the UI or by editing the DB defaults.
Key settings include:
*   `Polling Interval`: Frequency (in seconds) of system resource scans.
*   `CPU/RAM/Disk Warning & Critical Thresholds`: Values (0-100%) above which alerts will trigger.
*   `Telegram Alerts Configuration`: Toggle notifications on/off, specify Bot Token, and Chat ID.

## License

This project is licensed under the MIT License - see the LICENSE file for details.
