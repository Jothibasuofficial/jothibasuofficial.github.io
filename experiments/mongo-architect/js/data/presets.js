/**
 * Sample collections (sizes and per-field selectivity) and the example queries.
 *
 * The planner is deterministic: a plan is a pure function of the query text,
 * these statistics and the enabled indexes. `sel[field]` is the fraction of the
 * collection that matches the predicate the examples put on that field; fields
 * not listed fall back to the defaults in core/planner.js.
 */
(function (JB) {
  'use strict';
  var api = JB.module('pg.mongoArchitect.presets', function () {
    const ID = [['_id', 1]];

    const COLLECTIONS = {
      users: {
        docs: 1200000, avgObjSize: 1100,
        sel: { _id: 1 / 1200000, email: 1 / 1200000, status: 0.7, age: 48200 / 1200000, createdAt: 0.25, name: 1 / 400000, legacyId: 1 / 1200000 },
        indexes: [{ name: '_id_', key: ID }],
      },
      orders: {
        docs: 420000, avgObjSize: 640,
        sel: { _id: 1 / 420000, status: 0.02, amount: 0.3, createdAt: 31000 / 420000, userId: 1 / 60000, customer: 1 / 60000 },
        indexes: [{ name: '_id_', key: ID }],
      },
      products: {
        docs: 52000, avgObjSize: 900,
        sel: { _id: 1 / 52000, category: 0.11, price: 0.6, rating: 0.25, sku: 1 / 52000 },
        indexes: [{ name: '_id_', key: ID }],
      },
    };

    /** Used for collections the visitor types that are not in COLLECTIONS. */
    const DEFAULT_COLLECTION = { docs: 100000, avgObjSize: 512, sel: {}, indexes: [{ name: '_id_', key: ID }] };

    const PRESETS = [
      {
        id: 'ixscan_basic', label: 'Index scan', blurb: 'Super fast query', tone: 'ixscan', icon: 'fa-bolt',
        query: 'db.users.find(\n  { email: "jb@example.com", status: "active" },\n  { _id: 0, name: 1, email: 1, createdAt: 1 }\n).limit(1)',
        indexes: { users: [{ name: 'email_1_status_1', key: [['email', 1], ['status', 1]] }] },
        lesson: 'An equality match on an indexed field: one key, one document, one result.',
      },
      {
        id: 'collscan_warn', label: 'Collection scan', blurb: 'Slow performance outage warning', tone: 'collscan', icon: 'fa-rotate',
        query: 'db.users.find(\n  { age: { $gte: 25, $lte: 35 } }\n).sort({ createdAt: -1 })',
        indexes: { users: [{ name: 'email_1_status_1', key: [['email', 1], ['status', 1]] }] },
        lesson: 'No index covers age or createdAt, so every document is read and then sorted in RAM.',
      },
      {
        id: 'sort_agg', label: 'Aggregation sort', blurb: 'High RAM usage stage', tone: 'sort', icon: 'fa-arrow-down-wide-short',
        query: 'db.orders.aggregate([\n  { $match: { status: "shipped" } },\n  { $sort:  { amount: -1 } },\n  { $limit: 50 },\n  { $project: { orderId: 1, amount: 1, customer: 1 } }\n])',
        indexes: { orders: [{ name: 'status_1', key: [['status', 1]] }] },
        lesson: 'The index finds the shipped orders, but not in amount order: 8,400 documents are sorted in memory to keep 50.',
      },
      {
        id: 'complex_lookup', label: '$lookup join', blurb: 'Connecting two collections together', tone: 'lookup', icon: 'fa-right-left',
        query: 'db.orders.aggregate([\n  { $match: { createdAt: { $gte: ISODate("2026-01-01") } } },\n  { $lookup: {\n      from: "users",\n      localField: "userId",\n      foreignField: "_id",\n      as: "userProfile"\n  }},\n  { $limit: 100 }\n])',
        indexes: { orders: [{ name: 'createdAt_1', key: [['createdAt', 1]] }] },
        lesson: 'Each order probes users._id (always indexed). Try changing foreignField to "legacyId" to see an unindexed join.',
      },
      {
        id: 'compound_index', label: 'Compound index', blurb: 'Advanced multi-field strategy (ESR)', tone: 'fetch', icon: 'fa-layer-group',
        query: 'db.products.find(\n  {\n    category: "electronics",\n    price: { $lte: 999 },\n    rating: { $gte: 4.0 }\n  }\n).sort({ rating: -1 }).limit(20)',
        indexes: { products: [{ name: 'category_1_price_1_rating_-1', key: [['category', 1], ['price', 1], ['rating', -1]] }] },
        lesson: 'Field order matters: the range on price sits before the sort field, so the index cannot deliver rating order.',
      },
      {
        id: 'covered_query', label: 'Covered query', blurb: 'Answered from the index alone', tone: 'projection', icon: 'fa-check-double',
        query: 'db.users.find(\n  { email: "jb@example.com" },\n  { _id: 0, email: 1, status: 1 }\n)',
        indexes: { users: [{ name: 'email_1_status_1', key: [['email', 1], ['status', 1]] }] },
        lesson: 'Every filtered and projected field is in the index and _id is excluded: zero documents fetched.',
      },
    ];

    const byId = (id) => PRESETS.find((p) => p.id === id) || null;

    return { COLLECTIONS, DEFAULT_COLLECTION, PRESETS, byId, DEFAULT_ID: 'ixscan_basic' };
  });
  JB.export(typeof module !== 'undefined' ? module : null, api);
})(globalThis.JB);
