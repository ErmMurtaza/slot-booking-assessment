# Performance Optimization Strategy

## 1. Database Indexing

Important indexes:

- bookings(partner_id, slot_start) UNIQUE
- bookings(partner_id, status)
- partners(city, is_active)
- payments(gateway_event_id) UNIQUE

These reduce full table scans and speed up partner lookup.

---

## 2. Caching Strategy (Redis)

Cache partner availability:

Key:
partner_availability:{city}

TTL: 60 seconds

Benefits:
- reduces DB load
- faster assignment

---

## 3. Cache Invalidation

Invalidate when:

- new booking created
- booking cancelled
- partner status changes

Implementation:

DEL partner_availability:{city}

---

## 4. Connection Pooling

Using mysql2 pool:

- reduces connection overhead
- improves throughput

---

## 5. Horizontal Scaling

Future improvements:

- read replicas
- queue-based booking
- sharding by city