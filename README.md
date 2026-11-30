# Splitwise — Full-Stack Group Expense & Debt Simplification App

A production-structured **MERN** expense sharing application built with exact integer currency math, dynamic zero-sum balance calculation, $O(N \log N)$ debt simplification, Redis caching, BullMQ async email notifications, and Socket.io real-time updates.

---

## Architecture

```text
React + Vite + Tailwind (Browser)
   │  REST (Axios + httpOnly Cookie)          WebSocket (Socket.io)
   ▼                                                ▲
Express 5 API                                       │
   ├── Helmet + Rate Limiter                        │
   ├── requireAuth + requireGroupMember (BOLA guard)│
   ├── Zod Validation                               │
   └── Controllers ──► Services ────────────────────┘
                         ├── MongoDB (ACID Txns + Models + Indexes)
                         ├── Redis (Balance Cache-Aside + Invalidation)
                         └── BullMQ Queue ──► Worker ──► Nodemailer
```

---

## Key Engineering Highlights

1. **Zero Floating-Point Drift:** All money is validated and stored as integer **paise** (`₹100.50` → `10050`).
2. **Fair Splitting Strategies:**
   - **Equal:** Rotating remainder seed based on expense count so no person always pays the extra 1 paisa.
   - **Exact:** Strictly validates $\sum \text{shares} \equiv \text{totalPaise}$.
   - **Percent:** **Largest Remainder Method** (Hare-Niemeyer) in basis points.
3. **Computed Ledger Balances:** Net balances are never stored in MongoDB—they are computed dynamically from expenses & settlements and verified to sum to `0`.
4. **Debt Simplification ($O(N \log N)$):** Dual Max-Heap (`PriorityQueue`) greedy matching produces at most $N - 1$ transfers.
5. **Idempotent Settlements:** `Idempotency-Key` header + unique sparse MongoDB index prevent double-recorded payments on network retries.
6. **Fail-Open Redis Caching + BullMQ Worker:** Caches group balances & suggestions with automatic invalidation on write, and dispatches email notifications asynchronously—safely degrading to MongoDB if Redis is offline.
7. **Authenticated Real-Time Sync:** Socket.io verifies the `httpOnly` JWT cookie on handshake and checks MongoDB `Membership` before joining group rooms.

---

## Running Locally

### 1. Start the Backend
```bash
cd server
npm install
npm run dev
```
*(Optional) Start Redis locally with Docker for caching & BullMQ email jobs:*
```bash
docker run -d --name splitwise-redis -p 6379:6379 redis:7-alpine
```

### 2. Start the Frontend
```bash
cd client
npm install
npm run dev
```
Open `http://localhost:5173`.

### 3. Run Tests & Production Build
```bash
cd server && npm test
cd client && npm run build
```
