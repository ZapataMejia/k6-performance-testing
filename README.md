# k6 Performance Testing Suite

[![k6](https://img.shields.io/badge/k6-7D64FF?logo=k6&logoColor=white)](https://k6.io/)
[![Grafana](https://img.shields.io/badge/Grafana-F46800?logo=grafana&logoColor=white)](https://grafana.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Performance Tests](https://img.shields.io/badge/tests-smoke%20%7C%20load%20%7C%20stress%20%7C%20spike%20%7C%20soak-brightgreen)]()

A comprehensive performance testing suite built with [k6](https://k6.io/), featuring smoke, load, stress, spike, and soak tests. Includes Docker-based local visualization with InfluxDB + Grafana and CI/CD integration via GitHub Actions.

---

## Test Types

### Smoke Test

Quick sanity check to verify the system works under minimal load.

```
VUs │
  1 ┤ ──────────────────────────────
    │
    └──────────────────────────────── time
    0s                            30s
```

- **VUs:** 1
- **Duration:** 30 seconds
- **Purpose:** Verify scripts work, endpoints respond, no errors under zero load

### Load Test

Evaluates system performance under expected normal and peak conditions.

```
VUs │
 50 ┤          ┌────────────────┐
    │         ╱                  ╲
 25 ┤        ╱                    ╲
    │       ╱                      ╲
  0 ┤ ─────╱                        ╲─────
    └──────────────────────────────────── time
    0    1m        2m        4m      5m
```

- **VUs:** Ramp to 50
- **Duration:** 5 minutes
- **Purpose:** Validate response times and error rates under typical traffic

### Stress Test

Pushes the system beyond normal load to find the breaking point.

```
VUs │
200 ┤                              ┌───┐
    │                         ╱───╱     ╲
150 ┤                    ┌───╱           ╲
    │               ╱───╱                 ╲
100 ┤          ┌───╱                       ╲
    │     ╱───╱                             ╲
 50 ┤ ┌──╱                                   ╲
    │╱                                         ╲
  0 ┤                                           ───
    └──────────────────────────────────────────── time
    0   1m  3m  4m  6m  7m  9m  10m 12m     14m
```

- **VUs:** Ramp to 200 in stages
- **Duration:** ~14 minutes
- **Purpose:** Identify maximum capacity, degradation patterns, and recovery behavior

### Spike Test

Tests the system's ability to handle sudden traffic surges.

```
VUs │
150 ┤           ╱╲
    │          ╱  ──────────────╲
    │         ╱                  ╲
    │        ╱                    ╲
 10 ┤ ──────╱                      ╲──────
    │                                      ╲
  0 ┤                                       ──
    └──────────────────────────────────────── time
    0  30s  1.5m              3.5m  4.5m  5.5m
```

- **VUs:** 10 → 150 sudden jump
- **Duration:** ~5.5 minutes
- **Purpose:** Validate autoscaling, circuit breakers, and graceful degradation

### Soak Test

Long-duration test to uncover memory leaks, resource exhaustion, and degradation over time.

```
VUs │
 30 ┤    ┌──────────────────────────────────┐
    │   ╱                                    ╲
    │  ╱                                      ╲
    │ ╱                                        ╲
  0 ┤╱                                          ╲
    └──────────────────────────────────────────── time
    0  2m                  28m                30m
```

- **VUs:** 30 sustained
- **Duration:** 30 minutes
- **Purpose:** Detect slow memory leaks, connection pool exhaustion, log file growth

### API CRUD Test

Full lifecycle performance test exercising Create, Read, Update, and Delete operations.

- **VUs:** Ramp to 50
- **Duration:** ~4.5 minutes
- **Operations:** POST → GET → PUT → PATCH → DELETE per iteration

---

## Quick Start

### Prerequisites

- [k6](https://k6.io/docs/get-started/installation/) installed locally
- [Docker](https://docs.docker.com/get-docker/) & Docker Compose (for Grafana dashboard)

### Run Tests Locally

```bash
# Copy environment config
cp .env.example .env

# Smoke test — quick health check
npm run smoke

# Load test — standard load profile
npm run load

# Stress test — find the breaking point
npm run stress

# Spike test — sudden traffic surge
npm run spike

# Soak test — endurance run (30 min)
npm run soak

# API CRUD — full lifecycle test
npm run crud
```

### Run with Custom Base URL

```bash
k6 run -e BASE_URL=https://your-api.com scripts/load.js
```

### Export Results to JSON

```bash
mkdir -p results
npm run report
```

---

## Reading k6 Results

After a test run, k6 outputs a summary like this:

```
     ✓ GET /posts - status is 200
     ✓ GET /posts - response time < 2s

     checks.....................: 100.00% ✓ 240  ✗ 0
     http_req_duration..........: avg=120ms  min=80ms  max=350ms  p(90)=200ms  p(95)=250ms
     http_req_failed............: 0.00%   ✓ 0    ✗ 480
     http_reqs..................: 480     16/s
     vus........................: 50      min=1  max=50
```

**Key metrics to watch:**

| Metric | What it means | Healthy |
|---|---|---|
| `http_req_duration p(95)` | 95th percentile response time | < 500ms |
| `http_req_failed` | Percentage of failed requests | < 1% |
| `http_reqs` | Total requests & rate per second | Depends on test |
| `checks` | Assertion pass rate | 100% |
| `vus` | Concurrent virtual users | As configured |

---

## Grafana Dashboard

Visualize test results in real-time with the included Grafana + InfluxDB stack.

### Setup

```bash
# Start InfluxDB and Grafana
npm run docker:up

# Run a test that sends data to InfluxDB
npm run report:influxdb

# Or use Docker for everything
npm run docker:run:load
```

### Access Grafana

1. Open [http://localhost:3000](http://localhost:3000)
2. Go to **Connections** → **Data Sources** → **Add data source**
3. Select **InfluxDB**
4. Set URL to `http://influxdb:8086`
5. Set Database to `k6`
6. Click **Save & Test**
7. Import the dashboard from `dashboards/grafana-dashboard.json`

### Dashboard Panels

The included dashboard provides:

- **Avg Response Time** — Mean duration across all requests
- **P95 Response Time** — 95th percentile latency
- **Error Rate** — Percentage of failed HTTP requests
- **Requests/sec** — Throughput over time
- **Response Time Percentiles** — p90, p95, p99 over time
- **Request Timing Breakdown** — Blocked, connecting, TLS, sending, waiting, receiving
- **Virtual Users** — Active VUs over time
- **Check Pass/Fail** — Assertion results
- **Response Time by Endpoint** — Per-endpoint breakdown

### Tear Down

```bash
npm run docker:down
```

---

## Project Structure

```
k6-performance-testing/
├── scripts/
│   ├── smoke.js            # Quick health check (1 VU, 30s)
│   ├── load.js             # Standard load (50 VUs, 5 min)
│   ├── stress.js           # Stress test (ramp to 200 VUs)
│   ├── spike.js            # Spike test (10 → 150 VUs)
│   ├── soak.js             # Endurance test (30 VUs, 30 min)
│   └── api-crud.js         # CRUD lifecycle test
├── lib/
│   ├── config.js           # Base URL, endpoints, thresholds
│   └── helpers.js          # Data generators, check utilities
├── dashboards/
│   └── grafana-dashboard.json
├── .github/
│   └── workflows/
│       └── performance.yml # CI/CD pipeline
├── docker-compose.yml      # k6 + InfluxDB + Grafana
├── package.json
├── .env.example
├── .gitignore
└── README.md
```

---

## CI/CD

The GitHub Actions workflow runs automatically:

| Trigger | Test | Purpose |
|---|---|---|
| Pull Request → `main` | Smoke test | Catch regressions before merge |
| Push to `main` | Load test | Validate performance post-merge |

Results are uploaded as artifacts and retained for 7–30 days.

---

## Customization

### Change Target API

Edit `.env` or pass at runtime:

```bash
k6 run -e BASE_URL=https://api.staging.example.com scripts/load.js
```

### Adjust Thresholds

Edit `lib/config.js` to tune thresholds per test type:

```javascript
export const THRESHOLDS = {
  load: {
    http_req_duration: ['p(95)<300'],  // stricter
    http_req_failed: ['rate<0.005'],   // less than 0.5%
  },
};
```

### Add New Endpoints

Extend `ENDPOINTS` in `lib/config.js`:

```javascript
export const ENDPOINTS = {
  // ...existing
  albums: `${BASE_URL}/albums`,
  photos: `${BASE_URL}/photos`,
};
```

---

## License

MIT
