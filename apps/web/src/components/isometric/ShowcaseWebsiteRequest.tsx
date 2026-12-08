'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronDown, ChevronRight, Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';
import { ALL_LEVELS, ALL_MODULES } from '@api-universe/curriculum';
import { executeApiRequest, type ExecutedResponse } from '@/lib/api';
import { useLearner } from '@/components/LearnerProvider';
import { IsometricScene, type IsoSceneEdge, type IsoSceneNode, type IsoTransferAnimation } from './IsometricScene';
import { resolveExistingCollisions } from './DiagramLayoutEngine';

type StepCategory = 'PROBLEM' | 'MECHANISM' | 'REQUEST' | 'PROCESSING' | 'RESPONSE' | 'OPTIMIZATION' | 'BOTTLENECK' | 'NETWORK' | 'RECAP';

interface ShowcaseStep {
  id: string;
  shortLabel: string;
  category: StepCategory;
  title: string;
  explanation: string;
  keyIdea: string;
  codeLine: string;
  nodes: IsoSceneNode[];
  edges: IsoSceneEdge[];
  activeNodeIds: string[];
  processingNodeIds?: string[];
  failedNodeIds?: string[];
  activeEdgeIds: string[];
  completedEdgeIds: string[];
  transfers: IsoTransferAnimation[];
  durationMs?: number;
  metrics: Array<{ label: string; value: string; highlight?: boolean }>;
  whatChanged: string[];
  completedObjectives: number[];
  recapSummary?: { workMs: number; networkMs: number; totalMs: number };
}

const LESSON_1_OBJECTIVES = [
  'What DNS does and why it is cached',
  'Why TCP + TLS handshakes cost round trips',
  'How Browser → Server → Database → Response flows',
  'Why a slow SQL query (400 ms) dominates total time (540 ms)',
  'How network distance & HTTP/2 multiplexing affect latency',
];

const LESSON_2_OBJECTIVES = [
  'Distinguish Latency (per-request time) from Throughput (req/s)',
  'See how concurrency saturates a single server and creates queueing',
  'Observe how p99 tail latency diverges from p50 under load',
  'Compare horizontal scaling, fan-out, and request batching',
];

export function ShowcaseWebsiteRequest({ initialLesson = 'request-travels' }: { initialLesson?: 'request-travels' | 'latency-throughput' }) {
  const { state, markModuleComplete } = useLearner();
  const [activeLesson, setActiveLesson] = useState<'request-travels' | 'latency-throughput'>(initialLesson);
  const [courseDrawerOpen, setCourseDrawerOpen] = useState(false);
  const [expandedLevel, setExpandedLevel] = useState<number>(1);
  const [lesson1Done, setLesson1Done] = useState(false);

  // Lesson 1 scenario toggles (single source of truth)
  const [dnsCached, setDnsCached] = useState(false);
  const [connReused, setConnReused] = useState(false);
  const [cacheHit, setCacheHit] = useState(false);

  // Lesson 2 interactive experiment sliders
  const [concurrentUsers, setConcurrentUsers] = useState(1);
  const [serverCount, setServerCount] = useState(1);
  const [procTimeMs, setProcTimeMs] = useState(50);

  // Live backend check inside inspector
  const [liveResult, setLiveResult] = useState<ExecutedResponse | null>(null);
  const [liveLoading, setLiveLoading] = useState(false);

  const [stepIdx, setStepIdx] = useState(0);
  const [autoplay, setAutoplay] = useState(false);
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [replayKey, setReplayKey] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Lesson 1: Complete 10-state sequence matching the reference timing table
  const lesson1Steps: ShowcaseStep[] = useMemo(() => {
    const dnsCost = dnsCached ? 0 : 20;
    const connCost = connReused ? 0 : 60;
    const dbQueryCost = cacheHit ? 0 : 15;
    const reqServerNormal = 30 + 10 + dbQueryCost; // 55 ms baseline (40 ms on cache hit)
    const totalNormal = dnsCost + connCost + reqServerNormal + 20; // 155 ms baseline
    const totalMoreFiles = dnsCost + connCost + reqServerNormal + 140; // 275 ms baseline
    const reqServerSlow = 30 + 10 + 400; // 440 ms
    const totalSlow = dnsCost + connCost + reqServerSlow + 20; // 540 ms baseline
    const connFar = connReused ? 0 : 400;
    const reqServerFar = 200 + 10 + dbQueryCost; // 225 ms
    const totalFar = dnsCost + connFar + reqServerFar + 60; // 705 ms baseline

    const laptopBase = (wx: number, wy: number, topPill = 'https://shop.example', topPillTone: 'neutral' | 'success' | 'warning' = 'neutral', personPill = 'you'): IsoSceneNode => ({
      id: 'laptop',
      kind: 'laptop',
      wx,
      wy,
      label: 'Browser Laptop',
      topPill,
      topPillTone,
      personPill,
    });

    const dnsNode = (wx: number, wy: number, sublabel = '203.0.113.7'): IsoSceneNode => ({
      id: 'dns',
      kind: 'dns',
      wx,
      wy,
      label: 'DNS Resolver',
      sublabel,
    });

    const serverNode = (wx: number, wy: number, util: number, sublabel = ':443 API'): IsoSceneNode => ({
      id: 'server',
      kind: 'server',
      wx,
      wy,
      label: 'Web Server',
      sublabel,
      utilizationPct: util,
    });

    const dbNode = (wx: number, wy: number, sublabel = 'SELECT * FROM products'): IsoSceneNode => ({
      id: 'db',
      kind: 'database',
      wx,
      wy,
      label: 'Database',
      sublabel,
    });

    const elbowStd = { x: -0.85, y: 2.85, z: 0.06 };
    const elbow3 = { x: -0.7, y: 2.6, z: 0.06 };
    const elbowFar = { x: -1.45, y: 3.3, z: 0.06 };

    return [
      {
        id: 'hit-enter',
        shortLabel: 'Hit Enter',
        category: 'PROBLEM',
        title: 'Users say the shop feels slow',
        explanation: 'You type https://shop.example and press Enter. To understand why a request takes time, we trace every hop from this computer to the backend and back.',
        keyIdea: 'Every web request is a sequence of network round trips and machine work. Each step adds measurable milliseconds.',
        codeLine: 'window.location = "https://shop.example/products";',
        nodes: [laptopBase(0, 0)],
        edges: [],
        activeNodeIds: ['laptop'],
        activeEdgeIds: [],
        completedEdgeIds: [],
        transfers: [],
        metrics: [
          { label: 'DNS Lookup', value: '—' },
          { label: 'Connect', value: '—' },
          { label: 'Req + Server', value: '—' },
          { label: 'Download', value: '—' },
          { label: 'Total', value: '—' },
        ],
        whatChanged: ['Browser Laptop ready', 'Target: https://shop.example'],
        completedObjectives: [],
      },
      {
        id: 'find-address',
        shortLabel: 'Find address',
        category: 'MECHANISM',
        title: dnsCached ? 'DNS Cache HIT (0 ms)' : 'Find the address (DNS)',
        explanation: dnsCached
          ? 'The browser already holds 203.0.113.7 in its local DNS cache (TTL 300s), skipping the resolver lookup completely.'
          : 'Networks route by IP address, not domain name. The laptop asks the amber DNS resolver for shop.example and receives 203.0.113.7 back.',
        keyIdea: 'DNS answers are cached for a Time-To-Live (TTL). Repeat visits skip this 20 ms lookup.',
        codeLine: 'DNS A? shop.example -> 203.0.113.7 (TTL 300s)',
        nodes: dnsCached
          ? [laptopBase(0, 0, '203.0.113.7 (cached)', 'success')]
          : [laptopBase(-1.6, 0.9), dnsNode(-0.2, -1.4, '203.0.113.7')],
        edges: dnsCached
          ? []
          : [
              {
                id: 'e-dns',
                fromId: 'laptop',
                toId: 'dns',
                fromSide: 'topRight',
                toSide: 'bottomLeft',
                direction: 'bidirectional',
                caption: 'shop.example → 203.0.113.7',
              },
            ],
        activeNodeIds: dnsCached ? ['laptop'] : ['laptop', 'dns'],
        activeEdgeIds: dnsCached ? [] : ['e-dns'],
        completedEdgeIds: dnsCached ? [] : ['e-dns'],
        transfers: dnsCached
          ? []
          : [
              { edgeId: 'e-dns', direction: 'forward', markerKind: 'request', label: 'DNS A?', startAt: 0, endAt: 0.48 },
              { edgeId: 'e-dns', direction: 'reverse', markerKind: 'response', label: '203.0.113.7', startAt: 0.5, endAt: 1 },
            ],
        metrics: [
          { label: 'DNS Lookup', value: `${dnsCost} ms`, highlight: true },
          { label: 'Connect', value: '—' },
          { label: 'Req + Server', value: '—' },
          { label: 'Download', value: '—' },
          { label: 'Total', value: `${dnsCost} ms`, highlight: true },
        ],
        whatChanged: dnsCached ? ['DNS Cache: HIT (0 ms)'] : ['+ DNS Resolver revealed', `+ DNS Lookup: ${dnsCost} ms`],
        completedObjectives: [0],
      },
      {
        id: 'connect',
        shortLabel: 'Connect',
        category: 'MECHANISM',
        title: connReused ? 'Warm Connection Reused (0 ms)' : 'Establish TCP + TLS Connection',
        explanation: connReused
          ? 'HTTP Keep-Alive reuses an existing TCP + TLS socket to the Web Server, saving 60 ms of round-trip handshakes.'
          : 'The DNS link dims into its 5-minute cached state. Two 30 ms round trips between laptop and Web Server establish TCP and TLS 1.3.',
        keyIdea: 'Connection reuse (Keep-Alive / pooling) eliminates repeated TCP + TLS handshakes.',
        codeLine: 'TCP SYN/SYN-ACK/ACK + TLS 1.3 Handshake (2 × 30 ms RT)',
        nodes: [
          laptopBase(-2.2, 1.1),
          dnsNode(-0.4, -1.6, dnsCached ? 'Cached · TTL 300s' : 'Cached · 5 min'),
          serverNode(0.9, 1.1, connReused ? 8 : 18),
        ],
        edges: [
          { id: 'e-dns', fromId: 'laptop', toId: 'dns', fromSide: 'topRight', toSide: 'bottomLeft', direction: 'bidirectional' },
          {
            id: 'e-http',
            fromId: 'laptop',
            toId: 'server',
            fromSide: 'frontRight',
            toSide: 'bottomLeft',
            elbowWorld: elbow3,
            direction: 'bidirectional',
            caption: connReused ? 'Keep-Alive Socket (0 ms)' : 'TCP + TLS (2 × 30 ms)',
          },
        ],
        activeNodeIds: ['laptop', 'server'],
        activeEdgeIds: connReused ? [] : ['e-http'],
        completedEdgeIds: ['e-dns'],
        transfers: connReused
          ? []
          : [
              { edgeId: 'e-http', direction: 'forward', markerKind: 'handshake', label: 'SYN / Hello', startAt: 0, endAt: 0.48 },
              { edgeId: 'e-http', direction: 'reverse', markerKind: 'handshake', label: 'SYN-ACK / Cert', startAt: 0.5, endAt: 1 },
            ],
        metrics: [
          { label: 'DNS Lookup', value: `${dnsCost} ms` },
          { label: 'Connect', value: `${connCost} ms`, highlight: true },
          { label: 'Req + Server', value: '—' },
          { label: 'Download', value: '—' },
          { label: 'Total', value: `${dnsCost + connCost} ms`, highlight: true },
        ],
        whatChanged: ['+ Web Server (:443) revealed', `+ Connect: ${connCost} ms`],
        completedObjectives: [0, 1],
      },
      {
        id: 'request',
        shortLabel: 'Request',
        category: 'REQUEST',
        title: 'Send HTTP GET /products',
        explanation: 'The laptop sends GET /products around the foreground bend to the Web Server. This leg adds one 30 ms trip plus 10 ms of initial server parsing.',
        keyIdea: 'The request travels over the already-established TLS tunnel—no new handshake needed.',
        codeLine: 'GET /products HTTP/2\nHost: shop.example',
        nodes: [
          laptopBase(-2.2, 1.1),
          dnsNode(-0.4, -1.6, 'Cached · 5 min'),
          serverNode(0.9, 1.1, 38),
        ],
        edges: [
          { id: 'e-dns', fromId: 'laptop', toId: 'dns', fromSide: 'topRight', toSide: 'bottomLeft', direction: 'forward' },
          {
            id: 'e-http',
            fromId: 'laptop',
            toId: 'server',
            fromSide: 'frontRight',
            toSide: 'bottomLeft',
            elbowWorld: elbow3,
            direction: 'forward',
            caption: 'GET /products (30 ms + 10 ms)',
          },
        ],
        activeNodeIds: ['laptop', 'server'],
        activeEdgeIds: ['e-http'],
        completedEdgeIds: ['e-dns'],
        transfers: [{ edgeId: 'e-http', direction: 'forward', markerKind: 'request', label: 'GET /products' }],
        metrics: [
          { label: 'DNS Lookup', value: `${dnsCost} ms` },
          { label: 'Connect', value: `${connCost} ms` },
          { label: 'Req + Server', value: '40 ms', highlight: true },
          { label: 'Download', value: '—' },
          { label: 'Total', value: `${dnsCost + connCost + 40} ms`, highlight: true },
        ],
        whatChanged: ['+ GET /products sent to Web Server', '+ Req + Server: 40 ms'],
        completedObjectives: [0, 1],
      },
      {
        id: 'fetch-data',
        shortLabel: 'Fetch data',
        category: 'PROCESSING',
        title: cacheHit ? 'Cache HIT: Skip Database (0 ms)' : 'Query the Database (15 ms)',
        explanation: cacheHit
          ? 'An in-memory cache hit satisfies GET /products directly at the server—the database is never queried.'
          : 'The lilac Database joins up and to the right. The server runs a 15 ms SQL query and receives matching product rows back.',
        keyIdea: 'Indexed SQL queries are fast (15 ms), bringing Req + Server to 55 ms.',
        codeLine: cacheHit ? 'CACHE HIT: products:page1 (0 ms DB)' : 'SELECT id, name, price FROM products LIMIT 24; -- 15 ms',
        nodes: cacheHit
          ? [laptopBase(-2.6, 1.2), dnsNode(-0.9, -2.55, 'Cached · 5 min'), serverNode(1.15, 1.45, 26, ':443 (Cache HIT)')]
          : [
              laptopBase(-2.6, 1.2),
              dnsNode(-0.9, -2.55, 'Cached · 5 min'),
              serverNode(1.15, 1.45, 52),
              dbNode(3.5, -1.9, 'SELECT * FROM products (15 ms)'),
            ],
        edges: [
          { id: 'e-dns', fromId: 'laptop', toId: 'dns', fromSide: 'topRight', toSide: 'bottomLeft', direction: 'forward' },
          { id: 'e-http', fromId: 'laptop', toId: 'server', fromSide: 'frontRight', toSide: 'bottomLeft', elbowWorld: elbowStd, direction: 'forward' },
          ...(cacheHit
            ? []
            : [
                {
                  id: 'e-db',
                  fromId: 'server',
                  toId: 'db',
                  fromSide: 'topRight' as const,
                  toSide: 'bottomLeft' as const,
                  direction: 'bidirectional' as const,
                  caption: 'SQL Query ↔ Rows (15 ms)',
                },
              ]),
        ],
        activeNodeIds: cacheHit ? ['server'] : ['server', 'db'],
        activeEdgeIds: cacheHit ? [] : ['e-db'],
        completedEdgeIds: ['e-dns', 'e-http'],
        transfers: cacheHit
          ? []
          : [
              { edgeId: 'e-db', direction: 'forward', markerKind: 'request', label: 'SQL Query', startAt: 0, endAt: 0.45 },
              { edgeId: 'e-db', direction: 'reverse', markerKind: 'response', label: 'Rows', startAt: 0.55, endAt: 1 },
            ],
        metrics: [
          { label: 'DNS Lookup', value: `${dnsCost} ms` },
          { label: 'Connect', value: `${connCost} ms` },
          { label: 'Req + Server', value: `${reqServerNormal} ms`, highlight: true },
          { label: 'Download', value: '—' },
          { label: 'Total', value: `${dnsCost + connCost + reqServerNormal} ms`, highlight: true },
        ],
        whatChanged: cacheHit ? ['Database skipped via Cache HIT'] : ['+ Database introduced', `+ SQL query: ${dbQueryCost} ms (Req+Server: ${reqServerNormal} ms)`],
        completedObjectives: [0, 1, 2],
      },
      {
        id: 'response',
        shortLabel: 'Response',
        category: 'RESPONSE',
        title: `Deliver HTML, 120 KB (${totalNormal} ms total)`,
        explanation: `The Web Server streams the 120 KB HTML response from its lower-left port around the foreground elbow back into the laptop in 20 ms, bringing the current total to ${totalNormal} ms (DNS: ${dnsCost} ms, Connect: ${connCost} ms).`,
        keyIdea: 'Watch the green response dot travel in reverse along the same curve—and notice the directional arrow points back toward the laptop.',
        codeLine: `HTTP/2 200 OK\nContent-Type: text/html; charset=utf-8\nContent-Length: 122880 // Total: ${totalNormal} ms`,
        nodes: [
          laptopBase(-2.6, 1.2, `✓ Page ready · ${totalNormal} ms`, 'success'),
          dnsNode(-0.9, -2.55, dnsCached ? 'Cached · 0 ms' : 'Cached · 5 min'),
          serverNode(1.15, 1.45, 34),
          ...(cacheHit ? [] : [dbNode(3.5, -1.9, '24 rows returned')]),
        ],
        edges: [
          { id: 'e-dns', fromId: 'laptop', toId: 'dns', fromSide: 'topRight', toSide: 'bottomLeft', direction: 'forward' },
          {
            id: 'e-http',
            fromId: 'laptop',
            toId: 'server',
            fromSide: 'frontRight',
            toSide: 'bottomLeft',
            elbowWorld: elbowStd,
            direction: 'reverse',
            caption: 'HTML · 120 KB (20 ms)',
            captionTone: 'success',
          },
          ...(cacheHit ? [] : [{ id: 'e-db', fromId: 'server', toId: 'db', fromSide: 'topRight' as const, toSide: 'bottomLeft' as const, direction: 'reverse' as const }]),
        ],
        activeNodeIds: ['laptop', 'server'],
        activeEdgeIds: ['e-http'],
        completedEdgeIds: ['e-dns', ...(cacheHit ? [] : ['e-db'])],
        transfers: [{ edgeId: 'e-http', direction: 'reverse', markerKind: 'response', label: 'HTML 120 KB' }],
        durationMs: 2800,
        metrics: [
          { label: 'DNS Lookup', value: `${dnsCost} ms` },
          { label: 'Connect', value: `${connCost} ms` },
          { label: 'Req + Server', value: `${reqServerNormal} ms` },
          { label: 'Download', value: '20 ms', highlight: true },
          { label: 'Total', value: `${totalNormal} ms`, highlight: true },
        ],
        whatChanged: ['+ Response delivered: HTML, 120 KB (20 ms)', `Current Total: ${totalNormal} ms`],
        completedObjectives: [0, 1, 2],
      },
      {
        id: 'more-files',
        shortLabel: 'More files',
        category: 'OPTIMIZATION',
        title: `40 More Files over 1 Connection (${totalMoreFiles} ms)`,
        explanation: 'The browser parses the HTML and discovers 40 CSS, JS, and image assets. HTTP/2 multiplexes concurrent streams on the single open connection, adding 120 ms to Download.',
        keyIdea: 'HTTP/2 multiplexing avoids opening 40 separate TCP/TLS connections, keeping overhead to +120 ms.',
        codeLine: 'HTTP/2 Multiplexing: 40 streams · 1 TCP+TLS connection (+120 ms)',
        nodes: [
          laptopBase(-2.6, 1.2, '40 files · 1 conn', 'neutral'),
          dnsNode(-0.4, -1.7, 'Cached · 5 min'),
          serverNode(1.0, 1.2, 62),
          ...(cacheHit ? [] : [dbNode(3.3, -1.4, 'Static + API assets')]),
        ],
        edges: [
          { id: 'e-dns', fromId: 'laptop', toId: 'dns', fromSide: 'topRight', toSide: 'bottomLeft', direction: 'forward' },
          {
            id: 'e-http',
            fromId: 'laptop',
            toId: 'server',
            fromSide: 'frontRight',
            toSide: 'bottomLeft',
            elbowWorld: elbowStd,
            direction: 'bidirectional',
            caption: '40 streams · 1 conn (+120 ms)',
            captionTone: 'success',
          },
          ...(cacheHit ? [] : [{ id: 'e-db', fromId: 'server', toId: 'db', fromSide: 'topRight' as const, toSide: 'bottomLeft' as const, direction: 'forward' as const }]),
        ],
        activeNodeIds: ['laptop', 'server'],
        activeEdgeIds: ['e-http'],
        completedEdgeIds: ['e-dns'],
        transfers: [
          { edgeId: 'e-http', direction: 'forward', markerKind: 'request', label: 'GET assets', dotCount: 4, startAt: 0, endAt: 0.55 },
          { edgeId: 'e-http', direction: 'reverse', markerKind: 'response', label: '40 responses', dotCount: 5, startAt: 0.35, endAt: 1 },
        ],
        durationMs: 3200,
        metrics: [
          { label: 'DNS Lookup', value: `${dnsCost} ms` },
          { label: 'Connect', value: `${connCost} ms` },
          { label: 'Req + Server', value: `${reqServerNormal} ms` },
          { label: 'Download', value: '140 ms', highlight: true },
          { label: 'Total', value: `${totalMoreFiles} ms`, highlight: true },
        ],
        whatChanged: ['+ 40 assets multiplexed on 1 connection', `+ Download: 20 ms → 140 ms (Total: ${totalMoreFiles} ms)`],
        completedObjectives: [0, 1, 2, 4],
      },
      {
        id: 'slow-query',
        shortLabel: 'Slow query',
        category: 'BOTTLENECK',
        title: `Slow Query Bottleneck: DB Takes 400 ms (+385 ms)`,
        explanation: `Restoring the single-page request: an unindexed SQL scan slows the database from 15 ms to 400 ms (+385 ms). Network speed is unchanged, yet Total jumps to ${totalSlow} ms.`,
        keyIdea: 'One unindexed SQL query can dominate total latency even when DNS and networking are fast.',
        codeLine: '-- Missing index! Full table scan: 400 ms\nSELECT * FROM products WHERE description LIKE "%shoe%";',
        nodes: [
          laptopBase(-2.6, 1.2, `Slow response · ${totalSlow} ms`, 'warning'),
          dnsNode(-0.4, -1.7, 'Cached · 5 min'),
          serverNode(1.0, 1.2, 86),
          dbNode(3.3, -1.4, '400 ms full scan'),
        ],
        edges: [
          { id: 'e-dns', fromId: 'laptop', toId: 'dns', fromSide: 'topRight', toSide: 'bottomLeft', direction: 'forward' },
          { id: 'e-http', fromId: 'laptop', toId: 'server', fromSide: 'frontRight', toSide: 'bottomLeft', elbowWorld: elbowStd, direction: 'bidirectional' },
          {
            id: 'e-db',
            fromId: 'server',
            toId: 'db',
            fromSide: 'topRight',
            toSide: 'bottomLeft',
            direction: 'bidirectional',
            caption: 'SLOW SQL · 400 ms (+385 ms)',
            captionTone: 'warning',
          },
        ],
        activeNodeIds: ['server', 'db'],
        processingNodeIds: ['db'],
        failedNodeIds: ['db'],
        activeEdgeIds: ['e-db'],
        completedEdgeIds: ['e-dns', 'e-http'],
        transfers: [
          { edgeId: 'e-db', direction: 'forward', markerKind: 'error', label: 'Slow Scan', startAt: 0, endAt: 0.35 },
          { edgeId: 'e-db', direction: 'reverse', markerKind: 'response', label: 'Rows', startAt: 0.72, endAt: 1 },
        ],
        durationMs: 3600,
        metrics: [
          { label: 'DNS Lookup', value: `${dnsCost} ms` },
          { label: 'Connect', value: `${connCost} ms` },
          { label: 'Req + Server', value: '440 ms', highlight: true },
          { label: 'Download', value: '20 ms' },
          { label: 'Total', value: `${totalSlow} ms`, highlight: true },
        ],
        whatChanged: ['DB query: 15 ms → 400 ms (+385 ms)', `Total: ${totalNormal} ms → ${totalSlow} ms`],
        completedObjectives: [0, 1, 2, 3, 4],
      },
      {
        id: 'far-away',
        shortLabel: 'Far away',
        category: 'NETWORK',
        title: `Far Away: Sydney to Virginia (~200 ms RT, ${totalFar} ms)`,
        explanation: `With the fast query restored, moving the user to Sydney widens the distance to Virginia. Every round trip now costs ~200 ms, pushing Connect to ${connFar} ms and Total to ${totalFar} ms.`,
        keyIdea: 'Speed of light in fiber limits distant round trips—CDNs and edge regions shorten the physical path.',
        codeLine: 'RTT Sydney ↔ us-east-1 ≈ 200 ms (Connect: 400 ms, Req: 200 ms)',
        nodes: [
          laptopBase(-4.2, 1.6, 'https://shop.example', 'warning', 'you (Sydney)'),
          dnsNode(-0.4, -1.7, 'Cached · 5 min'),
          serverNode(1.4, 1.2, 38, 'Virginia :443'),
          dbNode(3.6, -1.4, '15 ms query'),
        ],
        edges: [
          { id: 'e-dns', fromId: 'laptop', toId: 'dns', fromSide: 'topRight', toSide: 'bottomLeft', direction: 'forward' },
          {
            id: 'e-http',
            fromId: 'laptop',
            toId: 'server',
            fromSide: 'frontRight',
            toSide: 'bottomLeft',
            elbowWorld: elbowFar,
            direction: 'bidirectional',
            caption: '~200 ms per round trip',
            captionTone: 'warning',
          },
          { id: 'e-db', fromId: 'server', toId: 'db', fromSide: 'topRight', toSide: 'bottomLeft', direction: 'forward' },
        ],
        activeNodeIds: ['laptop', 'server'],
        activeEdgeIds: ['e-http'],
        completedEdgeIds: ['e-dns', 'e-db'],
        transfers: [
          { edgeId: 'e-http', direction: 'forward', markerKind: 'request', label: 'Long RTT', startAt: 0, endAt: 0.48 },
          { edgeId: 'e-http', direction: 'reverse', markerKind: 'response', label: 'Response', startAt: 0.52, endAt: 1 },
        ],
        durationMs: 3600,
        metrics: [
          { label: 'DNS Lookup', value: `${dnsCost} ms` },
          { label: 'Connect', value: `${connFar} ms`, highlight: true },
          { label: 'Req + Server', value: `${reqServerFar} ms`, highlight: true },
          { label: 'Download', value: '60 ms', highlight: true },
          { label: 'Total', value: `${totalFar} ms`, highlight: true },
        ],
        whatChanged: ['User moved to Sydney (200 ms RTT)', `Total jumps to ${totalFar} ms`],
        completedObjectives: [0, 1, 2, 3, 4],
      },
      {
        id: 'recap',
        shortLabel: 'Recap',
        category: 'RECAP',
        title: `Recap: ${totalNormal} ms = 25 ms Work + ${totalNormal - 25} ms Waiting`,
        explanation: `Back at the local baseline (${totalNormal} ms): only 25 ms is actual CPU + SQL work (10 ms server + 15 ms DB). The remaining ${totalNormal - 25} ms is network waiting.`,
        keyIdea: 'Reduce round trips (DNS cache, Keep-Alive, edge servers) and keep SQL indexed before micro-optimizing CPU.',
        codeLine: `Breakdown: 25 ms work + ${totalNormal - 25} ms network waiting = ${totalNormal} ms`,
        nodes: [
          laptopBase(-2.6, 1.2, `✓ Complete · ${totalNormal} ms`, 'success'),
          dnsNode(-0.4, -1.7, 'Cached · 5 min'),
          serverNode(1.0, 1.2, 24),
          dbNode(3.3, -1.4, '15 ms indexed'),
        ],
        edges: [
          { id: 'e-dns', fromId: 'laptop', toId: 'dns', fromSide: 'topRight', toSide: 'bottomLeft', direction: 'forward' },
          { id: 'e-http', fromId: 'laptop', toId: 'server', fromSide: 'frontRight', toSide: 'bottomLeft', elbowWorld: elbowStd, direction: 'bidirectional' },
          { id: 'e-db', fromId: 'server', toId: 'db', fromSide: 'topRight', toSide: 'bottomLeft', direction: 'bidirectional' },
        ],
        activeNodeIds: ['laptop', 'dns', 'server', 'db'],
        activeEdgeIds: ['e-http', 'e-db'],
        completedEdgeIds: ['e-dns'],
        transfers: [
          { edgeId: 'e-http', direction: 'forward', markerKind: 'request', label: 'Req', startAt: 0, endAt: 0.3 },
          { edgeId: 'e-db', direction: 'forward', markerKind: 'request', label: 'SQL', startAt: 0.3, endAt: 0.55 },
          { edgeId: 'e-http', direction: 'reverse', markerKind: 'response', label: '200 OK', startAt: 0.6, endAt: 1 },
        ],
        metrics: [
          { label: 'DNS Lookup', value: `${dnsCost} ms` },
          { label: 'Connect', value: `${connCost} ms` },
          { label: 'Req + Server', value: `${reqServerNormal} ms` },
          { label: 'Download', value: '20 ms' },
          { label: 'Total', value: `${totalNormal} ms`, highlight: true },
        ],
        whatChanged: ['All 5 learning objectives complete', 'Next Lesson: Latency & Throughput'],
        completedObjectives: [0, 1, 2, 3, 4],
        recapSummary: { workMs: cacheHit ? 10 : 25, networkMs: totalNormal - (cacheHit ? 10 : 25), totalMs: totalNormal },
      },
    ];
  }, [dnsCached, connReused, cacheHit]);

  // Lesson 2: 10-beat Latency & Throughput sequence (opening matches 1,000 users + App Server + 4 metrics)
  const lesson2Steps: ShowcaseStep[] = useMemo(() => {
    const expCap = serverCount * (1000 / procTimeMs);
    const expUtil = Math.min(99, Math.round((concurrentUsers / Math.max(1, serverCount * 10)) * 100));
    const usersNode = (label = '1,000 users'): IsoSceneNode => ({ id: 'users', kind: 'users', wx: -2.2, wy: 0.8, label });
    const appServer = (wx: number, wy: number, util: number, label = 'App Server', id = 'app'): IsoSceneNode => ({ id, kind: 'server', wx, wy, label, utilizationPct: util });

    const beats: Array<{
      id: string;
      shortLabel: string;
      category: StepCategory;
      title: string;
      explanation: string;
      keyIdea: string;
      p50: string;
      p99: string;
      tput: string;
      util: number;
      caption: string;
      slow?: boolean;
      extraNodes?: IsoSceneNode[];
      extraEdges?: IsoSceneEdge[];
      dots?: number;
    }> = [
      {
        id: 'l2-1',
        shortLabel: 'Baseline',
        category: 'NETWORK',
        title: '1,000 Users Facing an App Server',
        explanation: 'A single request takes ~120 ms round trip from users to the App Server and back. At 50 req/s, utilization sits comfortably at 10%.',
        keyIdea: 'Latency is the time one request takes; throughput is how many requests complete per second.',
        p50: '120 ms',
        p99: '180 ms',
        tput: '50 req/s',
        util: 10,
        caption: '~120 ms round trip',
      },
      {
        id: 'l2-2',
        shortLabel: 'Lat vs Tput',
        category: 'MECHANISM',
        title: 'Distinguish Latency from Throughput',
        explanation: 'Even if you widen the highway (higher throughput), one car still takes the same travel time (latency) unless distance or work shrinks.',
        keyIdea: 'Latency = duration per request. Throughput = completed requests per second.',
        p50: '120 ms',
        p99: '185 ms',
        tput: '120 req/s',
        util: 24,
        caption: 'Parallel requests, same 120 ms RTT',
        dots: 3,
      },
      {
        id: 'l2-3',
        shortLabel: 'More traffic',
        category: 'REQUEST',
        title: 'Increase Traffic Toward Capacity',
        explanation: 'As arrival rate climbs to 380 req/s, worker threads stay busy 76% of the time. New arrivals begin waiting briefly for an open worker.',
        keyIdea: 'Before a server hits 100%, queueing delay already starts creeping upward.',
        p50: '155 ms',
        p99: '290 ms',
        tput: '380 req/s',
        util: 76,
        caption: '76% utilization · short queues',
        dots: 4,
      },
      {
        id: 'l2-4',
        shortLabel: 'Queue curve',
        category: 'BOTTLENECK',
        title: 'The Queueing Curve Near Saturation',
        explanation: 'At 95% utilization, arrival bursts cause exponential queueing. Average latency triples even though the server code did not change.',
        keyIdea: 'Queueing delay grows non-linearly as utilization approaches 100%.',
        p50: '340 ms',
        p99: '920 ms',
        tput: '475 req/s',
        util: 95,
        caption: 'Queue saturation (95%)',
        slow: true,
        dots: 5,
      },
      {
        id: 'l2-5',
        shortLabel: 'Tail p99',
        category: 'BOTTLENECK',
        title: 'The Tail Hidden by Averages (p99)',
        explanation: 'Median (p50) looks acceptable at 210 ms, but the slowest 1% of users (p99) wait 1,450 ms behind GC pauses or lock contention.',
        keyIdea: 'Always monitor p95/p99 tail latency—averages hide the worst user experience.',
        p50: '210 ms',
        p99: '1,450 ms',
        tput: '440 req/s',
        util: 88,
        caption: 'p99 tail spike: 1,450 ms',
        slow: true,
        dots: 4,
      },
      {
        id: 'l2-6',
        shortLabel: 'Add capacity',
        category: 'OPTIMIZATION',
        title: 'Horizontal Scaling: Add App Servers',
        explanation: 'Adding a second and third App Server behind a load balancer splits the queue. Utilization drops to 32% and p99 recovers.',
        keyIdea: 'Horizontal scaling restores throughput headroom and collapses queueing delay.',
        p50: '122 ms',
        p99: '190 ms',
        tput: '900 req/s',
        util: 32,
        caption: '3× App Servers · 32% util',
        extraNodes: [appServer(1.2, -1.3, 30, 'App Server #2', 'app2')],
        extraEdges: [{ id: 'e-app2', fromId: 'users', toId: 'app', fromSide: 'frontRight', toSide: 'bottomLeft', direction: 'bidirectional' }],
      },
      {
        id: 'l2-7',
        shortLabel: 'Distance',
        category: 'NETWORK',
        title: 'Isolate Network Distance from Capacity',
        explanation: 'Scaling servers fixes queueing, not speed-of-light RTT. Distant users still pay 240 ms per round trip regardless of server count.',
        keyIdea: 'CPU scaling cannot eliminate physical network propagation delay.',
        p50: '240 ms',
        p99: '310 ms',
        tput: '900 req/s',
        util: 32,
        caption: '240 ms RTT · 32% util',
      },
      {
        id: 'l2-8',
        shortLabel: 'In flight',
        category: 'MECHANISM',
        title: 'Requests in Flight (Little’s Law)',
        explanation: 'Concurrency = Throughput × Latency. Higher latency means more requests remain in flight simultaneously at the same arrival rate.',
        keyIdea: 'Little’s Law: L = λ × W links concurrency, throughput, and latency.',
        p50: '180 ms',
        p99: '260 ms',
        tput: '500 req/s',
        util: 55,
        caption: '90 concurrent requests in flight',
        dots: 5,
      },
      {
        id: 'l2-9',
        shortLabel: 'Fan-out',
        category: 'PROCESSING',
        title: 'Service Fan-out Amplifies Tail Latency',
        explanation: 'If one API request fans out to 4 downstream calls, the slowest single call dictates the user’s p99 latency.',
        keyIdea: 'Tail-at-scale: fan-out multiplies the odds of hitting one slow downstream node.',
        p50: '165 ms',
        p99: '680 ms',
        tput: '410 req/s',
        util: 64,
        caption: 'Fan-out to downstream DB',
        extraNodes: [{ id: 'db2', kind: 'database', wx: 3.1, wy: -1.3, label: 'Downstream DB', sublabel: 'Fan-out tail' }],
        extraEdges: [{ id: 'e-fan', fromId: 'app', toId: 'db2', fromSide: 'topRight', toSide: 'bottomLeft', direction: 'bidirectional' }],
      },
      {
        id: 'l2-10',
        shortLabel: 'Recap',
        category: 'RECAP',
        title: 'Batching & Lesson Recap',
        explanation: `Batching 10 items into 1 request cuts round-trip overhead and keeps throughput high. Experiment baseline: ${expCap.toFixed(0)} req/s capacity at ${expUtil}% slider load.`,
        keyIdea: 'Combine caching, batching, horizontal scaling, and tail-latency tracking to scale reliably.',
        p50: '125 ms',
        p99: '195 ms',
        tput: '1,100 req/s',
        util: 28,
        caption: 'Batched payloads · healthy p99',
      },
    ];

    return beats.map((b, i) => ({
      id: b.id,
      shortLabel: b.shortLabel,
      category: b.category,
      title: b.title,
      explanation: b.explanation,
      keyIdea: b.keyIdea,
      codeLine: `p50=${b.p50} | p99=${b.p99} | throughput=${b.tput} | utilization=${b.util}%`,
      nodes: [usersNode(), appServer(2.1, 0.8, b.util), ...(b.extraNodes ?? [])],
      edges: [
        {
          id: 'e-l2',
          fromId: 'users',
          toId: 'app',
          fromSide: 'frontRight',
          toSide: 'bottomLeft',
          direction: 'bidirectional',
          caption: b.caption,
          captionTone: b.slow ? 'warning' : 'neutral',
        },
        ...(b.extraEdges ?? []),
      ],
      activeNodeIds: ['users', 'app', ...(b.extraNodes?.map((n) => n.id) ?? [])],
      failedNodeIds: b.slow ? ['app'] : [],
      activeEdgeIds: ['e-l2', ...(b.extraEdges?.map((e) => e.id) ?? [])],
      completedEdgeIds: [],
      transfers: [
        { edgeId: 'e-l2', direction: 'forward', markerKind: b.slow ? 'error' : 'request', label: 'Req', dotCount: b.dots ?? 1, startAt: 0, endAt: 0.48 },
        { edgeId: 'e-l2', direction: 'reverse', markerKind: b.slow ? 'error' : 'response', label: 'Resp', dotCount: b.dots ?? 1, startAt: 0.52, endAt: 1 },
      ],
      metrics: [
        { label: 'p50', value: b.p50, highlight: i > 0 },
        { label: 'p99', value: b.p99, highlight: b.slow },
        { label: 'Throughput', value: b.tput, highlight: true },
        { label: 'Utilization', value: `${b.util}%`, highlight: b.util >= 75 },
      ],
      whatChanged: [b.caption, `p50: ${b.p50} · p99: ${b.p99}`],
      completedObjectives: i >= 8 ? [0, 1, 2, 3] : [0, 1],
    }));
  }, [concurrentUsers, serverCount, procTimeMs]);

  const activeSteps = activeLesson === 'request-travels' ? lesson1Steps : lesson2Steps;
  const currentStep = activeSteps[Math.min(stepIdx, activeSteps.length - 1)];

  // Autoplay timer
  useEffect(() => {
    if (!autoplay || paused) return;
    const t = setInterval(() => {
      setStepIdx((prev) => {
        if (prev >= activeSteps.length - 1) {
          setAutoplay(false);
          return prev;
        }
        return prev + 1;
      });
    }, Math.round(3000 / speed));
    return () => clearInterval(t);
  }, [autoplay, paused, speed, activeSteps.length]);

  // URL lesson & step restoration (direct entry + Back/Forward, fresh '/' starts at Step 1)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncFromUrl = () => {
      const sp = new URLSearchParams(window.location.search);
      const l = sp.get('lesson');
      const s = Number(sp.get('step'));
      if (l === 'request-travels' || l === 'latency-throughput') {
        setActiveLesson(l);
      }
      if (!Number.isNaN(s) && s >= 1 && s <= 10) {
        setStepIdx(s - 1);
      }
    };
    syncFromUrl();
    window.addEventListener('popstate', syncFromUrl);
    return () => window.removeEventListener('popstate', syncFromUrl);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sp = new URLSearchParams(window.location.search);
    const curL = sp.get('lesson');
    const curS = sp.get('step');
    const nextS = String(stepIdx + 1);
    if (curL === activeLesson && curS === nextS) return;
    if (activeLesson === 'request-travels' && stepIdx === 0 && !curL && !curS) return;
    sp.set('lesson', activeLesson);
    sp.set('step', nextS);
    const nextUrl = `${window.location.pathname}?${sp.toString()}`;
    window.history.pushState(null, '', nextUrl);
  }, [activeLesson, stepIdx]);

  // Mark lesson 1 done when reaching step 10
  useEffect(() => {
    if (activeLesson === 'request-travels' && stepIdx === lesson1Steps.length - 1) {
      setLesson1Done(true);
    }
  }, [activeLesson, stepIdx, lesson1Steps.length]);

  // Scoped keyboard shortcuts: suppressed while Directory popover is open; ArrowLeft/Right work even when timeline buttons have focus!
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.getElementById('platform-directory')) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setAutoplay(false);
        setPaused(false);
        setStepIdx((p) => Math.min(activeSteps.length - 1, p + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setAutoplay(false);
        setPaused(false);
        setStepIdx((p) => Math.max(0, p - 1));
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        setPaused(false);
        setReplayKey((k) => k + 1);
      } else if (e.key === ' ' && tag !== 'button' && tag !== 'a') {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeSteps.length]);

  const switchLesson = (target: 'request-travels' | 'latency-throughput') => {
    if (activeLesson === 'request-travels' && target === 'latency-throughput') {
      setLesson1Done(true);
    }
    setActiveLesson(target);
    setStepIdx(0);
    setAutoplay(false);
    setPaused(false);
    setReplayKey((k) => k + 1);
  };

  const runLiveHealthCheck = async () => {
    setLiveLoading(true);
    const res = await executeApiRequest({ method: 'GET', urlOrPath: '/api/health' });
    setLiveResult(res);
    setLiveLoading(false);
  };

  const progressPct = Math.round(((stepIdx + 1) / activeSteps.length) * 100);
  const nextStep = stepIdx < activeSteps.length - 1 ? activeSteps[stepIdx + 1] : null;
  const objectives = activeLesson === 'request-travels' ? LESSON_1_OBJECTIVES : LESSON_2_OBJECTIVES;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      {/* Mobile / Tablet Course Drawer Toggle */}
      <div className="course-mobile-bar">
        <button
          type="button"
          className="btn-secondary"
          style={{ minHeight: '36px', padding: '4px 12px', fontSize: 'var(--text-caption)' }}
          onClick={() => setCourseDrawerOpen((o) => !o)}
        >
          {courseDrawerOpen ? 'Hide Course Tree' : 'Course Tree & Scenarios'}
        </button>
        <span className="badge" style={{ background: 'var(--color-surface-database)' }}>
          {state.completedModules.length}/120 Modules
        </span>
      </div>

      {/* 3-Column Reference Workspace */}
      <div className="lesson-workspace-grid">
        {/* LEFT RAIL (~241px on desktop): Course Tree + Scenario Disclosure */}
        <aside className={`paper-card lesson-left-rail ${courseDrawerOpen ? 'is-open' : ''}`} aria-label="Course navigation">
          <div style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '10px', height: '100%' }}>
            <div style={{ fontSize: '10.5px', fontWeight: 700, letterSpacing: '0.06em', color: 'var(--color-text-secondary)', textTransform: 'uppercase' }}>
              01 · Foundations
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <button
                type="button"
                className="btn-secondary"
                style={{
                  justifyContent: 'space-between',
                  textAlign: 'left',
                  padding: '8px 10px',
                  minHeight: '38px',
                  fontSize: '11.5px',
                  background: activeLesson === 'request-travels' ? 'var(--color-surface-positive)' : undefined,
                  fontWeight: activeLesson === 'request-travels' ? 700 : 500,
                }}
                onClick={() => switchLesson('request-travels')}
              >
                <span>1. How an API Request Travels</span>
                {lesson1Done && <span aria-label="Completed">✓</span>}
              </button>

              <button
                type="button"
                className="btn-secondary"
                style={{
                  justifyContent: 'space-between',
                  textAlign: 'left',
                  padding: '8px 10px',
                  minHeight: '38px',
                  fontSize: '11.5px',
                  background: activeLesson === 'latency-throughput' ? 'var(--color-surface-positive)' : undefined,
                  fontWeight: activeLesson === 'latency-throughput' ? 700 : 500,
                }}
                onClick={() => switchLesson('latency-throughput')}
              >
                <span>2. Latency &amp; Throughput</span>
              </button>
            </div>

            {/* Scenario / Experiment Disclosure */}
            <details className="paper-panel" style={{ padding: '8px 10px' }}>
              <summary style={{ cursor: 'pointer', fontSize: '11px', fontWeight: 700 }}>
                {activeLesson === 'request-travels' ? 'Scenario Experiments' : 'Capacity Sliders'}
              </summary>
              {activeLesson === 'request-travels' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '8px' }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ justifyContent: 'space-between', minHeight: '32px', padding: '4px 8px', fontSize: '11px', background: dnsCached ? 'var(--color-surface-positive)' : undefined }}
                    onClick={() => setDnsCached((v) => !v)}
                  >
                    <span>DNS: {dnsCached ? 'Cached (0ms)' : 'Uncached (20ms)'}</span>
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ justifyContent: 'space-between', minHeight: '32px', padding: '4px 8px', fontSize: '11px', background: connReused ? 'var(--color-surface-positive)' : undefined }}
                    onClick={() => setConnReused((v) => !v)}
                  >
                    <span>Conn: {connReused ? 'Reused (0ms)' : 'Fresh (60ms)'}</span>
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ justifyContent: 'space-between', minHeight: '32px', padding: '4px 8px', fontSize: '11px', background: cacheHit ? 'var(--color-surface-positive)' : undefined }}
                    onClick={() => setCacheHit((v) => !v)}
                  >
                    <span>Cache: {cacheHit ? 'HIT (Skip DB)' : 'MISS (Query DB)'}</span>
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '8px', fontSize: '11px' }}>
                  <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                    <button type="button" className="btn-secondary" style={{ minHeight: '28px', padding: '2px 6px', fontSize: '10px' }} onClick={() => { setConcurrentUsers(1); setServerCount(1); }}>Single User</button>
                    <button type="button" className="btn-secondary" style={{ minHeight: '28px', padding: '2px 6px', fontSize: '10px' }} onClick={() => { setConcurrentUsers(24); setServerCount(1); }}>Spike</button>
                    <button type="button" className="btn-secondary" style={{ minHeight: '28px', padding: '2px 6px', fontSize: '10px' }} onClick={() => { setConcurrentUsers(24); setServerCount(4); }}>Scale Out</button>
                  </div>
                  <label>
                    Users: <strong>{concurrentUsers}</strong>
                    <input type="range" min={1} max={32} value={concurrentUsers} onChange={(e) => setConcurrentUsers(Number(e.target.value))} style={{ width: '100%' }} />
                  </label>
                  <label>
                    Servers: <strong>{serverCount}</strong>
                    <input type="range" min={1} max={6} value={serverCount} onChange={(e) => setServerCount(Number(e.target.value))} style={{ width: '100%' }} />
                  </label>
                  <label>
                    Work: <strong>{procTimeMs} ms</strong>
                    <input type="range" min={10} max={200} step={10} value={procTimeMs} onChange={(e) => setProcTimeMs(Number(e.target.value))} style={{ width: '100%' }} />
                  </label>
                </div>
              )}
            </details>

            {/* 12-Level Curriculum Tree */}
            <div style={{ borderTop: '1px solid var(--color-border-subtle)', paddingTop: '8px', flex: 1, overflowY: 'auto' }}>
              <div style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--color-text-secondary)', marginBottom: '6px' }}>
                CURRICULUM (120 MODULES)
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                {ALL_LEVELS.map((lvl) => {
                  const isOpen = expandedLevel === lvl.level;
                  const doneCount = lvl.moduleIds.filter((id) => state.completedModules.includes(id)).length;
                  const levelModules = ALL_MODULES.filter((m) => m.level === lvl.level);
                  return (
                    <div key={lvl.level}>
                      <button
                        type="button"
                        onClick={() => setExpandedLevel(isOpen ? 0 : lvl.level)}
                        style={{
                          width: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          background: 'none',
                          border: 'none',
                          padding: '4px 2px',
                          cursor: 'pointer',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '11px',
                          fontWeight: isOpen ? 700 : 500,
                          color: 'var(--color-text-primary)',
                          textAlign: 'left',
                        }}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          {isOpen ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                          L{lvl.level}: {lvl.title}
                        </span>
                        <span style={{ fontSize: '10px', color: 'var(--color-text-secondary)' }}>{doneCount}/{lvl.moduleIds.length}</span>
                      </button>
                      {isOpen && (
                        <div style={{ paddingLeft: '16px', display: 'flex', flexDirection: 'column', gap: '2px', marginBottom: '4px' }}>
                          {levelModules.slice(0, 5).map((m) => (
                            <Link
                              key={m.id}
                              href={`/modules/${m.slug}`}
                              style={{ fontSize: '10.5px', color: 'var(--color-text-secondary)', padding: '2px 0', textDecoration: 'none' }}
                            >
                              {m.id}. {m.title}
                            </Link>
                          ))}
                          <Link href={`/modules?level=${lvl.level}`} style={{ fontSize: '10px', textDecoration: 'underline', color: 'var(--color-text-primary)' }}>
                            All Level {lvl.level} modules →
                          </Link>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Overall Progress Foot */}
            <div style={{ borderTop: '1px solid var(--color-border-subtle)', paddingTop: '8px', display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--color-text-secondary)' }}>
              <span>Overall Progress</span>
              <strong>{state.completedModules.length}/120</strong>
            </div>
          </div>
        </aside>

        {/* CENTER STAGE + TIMELINE */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', minWidth: 0 }}>
          {/* Breadcrumb + Mono 30px Title + Metadata */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', padding: '0 2px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '8px', fontSize: '11px', color: 'var(--color-text-secondary)' }}>
              <span>01 · Foundations / {activeLesson === 'request-travels' ? 'How an API Request Travels' : 'Latency & Throughput'}</span>
              <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                <span className="badge" style={{ background: 'var(--color-surface-neutral)', padding: '2px 8px' }}>Beginner</span>
                <span className="badge" style={{ background: 'var(--color-surface-neutral)', padding: '2px 8px' }}>{activeSteps.length} steps</span>
              </div>
            </div>

            <h1
              className="mono"
              style={{
                margin: 0,
                fontFamily: 'var(--font-mono)',
                fontSize: 'clamp(1.35rem, 2.2vw, 1.875rem)',
                fontWeight: 700,
                lineHeight: 1.2,
                letterSpacing: '-0.02em',
              }}
            >
              {activeLesson === 'request-travels' ? 'How an API Request Travels' : 'Latency & Throughput'}
            </h1>
            <p style={{ margin: 0, fontSize: '12px', color: 'var(--color-text-secondary)' }}>
              {activeLesson === 'request-travels'
                ? 'Trace every millisecond from pressing Enter to DNS, TCP/TLS, server, DB, and back.'
                : 'Watch how concurrency, queueing, tail latency, and capacity shape responsiveness.'}
            </p>
          </div>

          {/* Framed Isometric Stage with Upper-Edge HUD + Replay/Pause */}
          <IsometricScene
            nodes={resolveExistingCollisions(currentStep.nodes, 30)}
            edges={currentStep.edges}
            activeNodeIds={currentStep.activeNodeIds}
            processingNodeIds={currentStep.processingNodeIds}
            failedNodeIds={currentStep.failedNodeIds}
            activeEdgeIds={currentStep.activeEdgeIds}
            completedEdgeIds={currentStep.completedEdgeIds}
            transfers={currentStep.transfers}
            reducedMotion={reducedMotion}
            paused={paused}
            replayKey={replayKey}
            durationMs={Math.round((currentStep.durationMs ?? 2400) / speed)}
            stageTitle={
              activeLesson === 'request-travels'
                ? `How an API Request Travels — Step ${stepIdx + 1}: ${currentStep.title}`
                : `Latency & Throughput — Step ${stepIdx + 1}: ${currentStep.title}`
            }
            stageDescription={currentStep.explanation}
            legendItems={
              activeLesson === 'request-travels'
                ? [
                    { kind: 'request', label: 'Request' },
                    { kind: 'response', label: 'Response' },
                    { kind: 'handshake', label: 'Handshake' },
                  ]
                : [
                    { kind: 'request', label: 'Request' },
                    { kind: 'response', label: 'Response' },
                    { kind: 'slow', label: 'Slow / Tail' },
                    { kind: 'queue', label: 'Queueing' },
                  ]
            }
            hudOverlay={
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', flex: 1 }}>
                  {currentStep.metrics.map((m) => (
                    <div
                      key={m.label}
                      style={{
                        padding: '3px 7px',
                        borderRadius: '6px',
                        border: `1px solid ${m.highlight ? '#2F8A43' : '#C8BEB0'}`,
                        background: m.highlight ? '#EAF5EA' : 'rgba(249,242,232,0.9)',
                        minWidth: '64px',
                      }}
                    >
                      <div style={{ fontSize: '9.5px', color: '#5F584F', lineHeight: 1.1 }}>{m.label}</div>
                      <div style={{ fontSize: '12px', fontWeight: 700, color: '#1D1B18', lineHeight: 1.3 }}>{m.value}</div>
                    </div>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ minHeight: '32px', padding: '4px 10px', fontSize: '11px' }}
                    onClick={() => {
                      setPaused(false);
                      setReplayKey((k) => k + 1);
                    }}
                  >
                    <RotateCcw size={13} /> Replay
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ minHeight: '32px', padding: '4px 10px', fontSize: '11px', background: paused ? 'var(--color-surface-warning)' : undefined }}
                    onClick={() => setPaused((p) => !p)}
                  >
                    {paused ? <Play size={13} /> : <Pause size={13} />}
                    {paused ? 'Resume' : 'Pause'}
                  </button>
                </div>
              </div>
            }
            bottomRightOverlay={
              currentStep.recapSummary ? (
                <div className="paper-panel" style={{ padding: '8px 10px', fontSize: '10.5px', background: 'rgba(249,242,232,0.96)' }}>
                  <div style={{ fontWeight: 700, marginBottom: '4px' }}>Phase Breakdown</div>
                  <div>Work (CPU + SQL): <strong>{currentStep.recapSummary.workMs} ms</strong></div>
                  <div>Network Waiting: <strong>{currentStep.recapSummary.networkMs} ms</strong></div>
                  <div style={{ borderTop: '1px solid var(--color-border-subtle)', marginTop: '3px', paddingTop: '3px' }}>
                    Total: <strong>{currentStep.recapSummary.totalMs} ms</strong>
                  </div>
                </div>
              ) : undefined
            }
          />

          {/* Shallow Timeline Card Immediately Below Stage */}
          <nav className="paper-card" aria-label="Lesson step timeline" style={{ padding: '8px 12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', fontSize: '11px' }}>
              <span style={{ fontWeight: 700 }}>
                Step {stepIdx + 1} of {activeSteps.length} · {progressPct}%
              </span>
              <details style={{ position: 'relative' }}>
                <summary style={{ cursor: 'pointer', fontWeight: 600, fontSize: '11px', listStyle: 'none' }}>
                  Playback ({speed}x{autoplay ? ' · Auto' : ''}{reducedMotion ? ' · Reduced' : ''})
                </summary>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ minHeight: '26px', padding: '2px 8px', fontSize: '10.5px' }}
                    onClick={() => {
                      setPaused(false);
                      setAutoplay((a) => !a);
                    }}
                  >
                    {autoplay ? 'Stop Autoplay' : 'Autoplay'}
                  </button>
                  <select
                    aria-label="Playback speed"
                    value={speed}
                    onChange={(e) => setSpeed(Number(e.target.value))}
                    style={{ padding: '2px 6px', fontSize: '10.5px', fontFamily: 'var(--font-mono)', border: '1px solid var(--color-border-default)', borderRadius: '4px', background: 'var(--color-background-secondary)' }}
                  >
                    <option value={0.75}>0.75x</option>
                    <option value={1}>1x</option>
                    <option value={1.5}>1.5x</option>
                  </select>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ minHeight: '26px', padding: '2px 8px', fontSize: '10.5px', background: reducedMotion ? 'var(--color-surface-positive)' : undefined }}
                    onClick={() => setReducedMotion((r) => !r)}
                  >
                    {reducedMotion ? 'Motion: Reduced' : 'Motion: On'}
                  </button>
                </div>
              </details>
            </div>

            {/* Single-row horizontal scrollable track with traversed fill */}
            <div style={{ position: 'relative', overflowX: 'auto', paddingBottom: '4px' }}>
              <div style={{ position: 'relative', display: 'grid', gridTemplateColumns: `repeat(${activeSteps.length}, minmax(60px, 1fr))`, gap: '2px', minWidth: '640px', alignItems: 'start' }}>
                {/* Track rail */}
                <div style={{ position: 'absolute', top: '13px', left: '24px', right: '24px', height: '2px', background: '#D8CFC2', zIndex: 0 }}>
                  <div
                    style={{
                      width: `${Math.round((stepIdx / Math.max(1, activeSteps.length - 1)) * 100)}%`,
                      height: '100%',
                      background: '#2F8A43',
                      transition: reducedMotion ? 'none' : 'width 240ms ease',
                    }}
                  />
                </div>

                {activeSteps.map((s, idx) => {
                  const isCurrent = idx === stepIdx;
                  const isDone = idx < stepIdx;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      aria-current={isCurrent ? 'step' : undefined}
                      aria-label={`Step ${idx + 1}: ${s.shortLabel}`}
                      onClick={() => {
                        setAutoplay(false);
                        setPaused(false);
                        setStepIdx(idx);
                        setReplayKey((k) => k + 1);
                      }}
                      style={{
                        position: 'relative',
                        zIndex: 1,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '4px',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        padding: '2px',
                        fontFamily: 'var(--font-mono)',
                      }}
                    >
                      <span
                        style={{
                          width: '24px',
                          height: '24px',
                          borderRadius: '50%',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '10.5px',
                          fontWeight: 700,
                          background: isCurrent ? '#2F8A43' : isDone ? '#DFF0DE' : '#F9F2E8',
                          color: isCurrent ? '#FFFFFF' : '#1D1B18',
                          border: isCurrent ? '2.5px solid #1D1B18' : isDone ? '1.5px solid #2F8A43' : '1.2px solid #8F877C',
                        }}
                      >
                        {idx + 1}
                      </span>
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: isCurrent ? 700 : 500,
                          color: isCurrent ? '#1D1B18' : '#5F584F',
                          textAlign: 'center',
                          lineHeight: 1.15,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {s.shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </nav>
        </div>

        {/* RIGHT RAIL: Guide Card + Objectives + Collapsible Inspector */}
        <aside style={{ display: 'flex', flexDirection: 'column', gap: '10px' }} aria-label="Step explanation and objectives">
          <div className="paper-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="badge" style={{ background: 'var(--color-surface-neutral)' }}>
                STEP {stepIdx + 1} / {activeSteps.length}
              </span>
              <span
                className="badge"
                style={{
                  background:
                    currentStep.category === 'BOTTLENECK'
                      ? 'var(--color-surface-warning)'
                      : currentStep.category === 'RESPONSE' || currentStep.category === 'RECAP'
                        ? 'var(--color-surface-positive)'
                        : 'var(--color-surface-processing)',
                }}
              >
                {currentStep.category}
              </span>
            </div>

            <div aria-live="polite">
              <h2 className="mono" style={{ margin: '0 0 6px', fontFamily: 'var(--font-mono)', fontSize: '19px', fontWeight: 700, lineHeight: 1.3 }}>
                {currentStep.title}
              </h2>
              <p style={{ margin: 0, fontSize: '13px', lineHeight: 1.55, color: 'var(--color-text-primary)' }}>
                {currentStep.explanation}
              </p>
            </div>

            <div className="paper-panel" style={{ padding: '10px', background: '#EDE6F5', borderColor: '#B5A8C9', fontSize: '12px' }}>
              <strong style={{ display: 'block', fontSize: '10px', letterSpacing: '0.06em', marginBottom: '3px' }}>KEY IDEA</strong>
              {currentStep.keyIdea}
            </div>

            <div style={{ fontSize: '11.5px', color: 'var(--color-text-secondary)' }}>
              <strong style={{ display: 'block', fontSize: '10px', letterSpacing: '0.06em', color: 'var(--color-text-primary)', marginBottom: '3px' }}>
                WHAT CHANGED
              </strong>
              <ul style={{ margin: 0, paddingLeft: '16px' }}>
                {currentStep.whatChanged.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>

            {/* Anchored Back & Single Green Next */}
            <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
              <button
                type="button"
                className="btn-secondary"
                disabled={stepIdx === 0}
                onClick={() => {
                  setAutoplay(false);
                  setPaused(false);
                  setStepIdx((p) => Math.max(0, p - 1));
                }}
              >
                <SkipBack size={15} /> Back
              </button>

              {nextStep ? (
                <button
                  type="button"
                  className="btn-primary"
                  style={{ flex: 1, justifyContent: 'space-between' }}
                  onClick={() => {
                    setAutoplay(false);
                    setPaused(false);
                    setStepIdx((p) => Math.min(activeSteps.length - 1, p + 1));
                  }}
                >
                  <span>Next: {nextStep.shortLabel}</span>
                  <SkipForward size={15} />
                </button>
              ) : activeLesson === 'request-travels' ? (
                <button
                  type="button"
                  className="btn-primary"
                  style={{ flex: 1, justifyContent: 'space-between' }}
                  onClick={() => switchLesson('latency-throughput')}
                >
                  <span>Next Lesson: Latency &amp; Throughput</span>
                  <ChevronRight size={15} />
                </button>
              ) : (
                <Link href="/modules/introduction-to-apis" className="btn-primary" style={{ flex: 1, justifyContent: 'space-between' }}>
                  <span>Open Module 1 Live Lab</span>
                  <ChevronRight size={15} />
                </Link>
              )}
            </div>

            <div style={{ fontSize: '10.5px', color: 'var(--color-text-secondary)', textAlign: 'center' }}>
              Keys: ← / → step · R replay · Space pause
            </div>
          </div>

          {/* Quieter Learning Objectives Card */}
          <div className="paper-panel" style={{ padding: '12px', fontSize: '11.5px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
              <strong style={{ fontSize: '10.5px', letterSpacing: '0.06em' }}>LEARNING OBJECTIVES</strong>
              <span style={{ color: 'var(--color-text-secondary)' }}>{currentStep.completedObjectives.length} of {objectives.length}</span>
            </div>
            <ul style={{ margin: 0, paddingLeft: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              {objectives.map((obj, i) => {
                const done = currentStep.completedObjectives.includes(i);
                return (
                  <li key={obj} style={{ color: done ? '#1E5B2C' : 'var(--color-text-secondary)', fontWeight: done ? 600 : 400 }}>
                    {done ? '☑ ' : '☐ '}
                    {obj}
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Collapsible Code, Headers & Live Backend Inspector */}
          <details className="paper-panel" style={{ padding: '10px 12px', fontSize: '11.5px' }}>
            <summary style={{ cursor: 'pointer', fontWeight: 700 }}>
              Code, Payload &amp; Live Backend Inspector
            </summary>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px' }}>
              <pre style={{ margin: 0, padding: '8px', background: 'var(--color-surface-code)', border: '1px solid var(--color-border-subtle)', borderRadius: '4px', fontSize: '11px', overflowX: 'auto' }}>
                {currentStep.codeLine}
              </pre>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '10.5px', color: 'var(--color-text-secondary)' }}>
                  Diagram timings above are simulated; test live server below:
                </span>
                <button type="button" className="btn-secondary" style={{ minHeight: '30px', padding: '4px 10px', fontSize: '11px' }} onClick={runLiveHealthCheck} disabled={liveLoading}>
                  {liveLoading ? 'Sending...' : 'Execute Live GET /api/health'}
                </button>
              </div>
              {liveResult && (
                <pre style={{ margin: 0, padding: '8px', background: '#1D1B18', color: '#F7EFE4', borderRadius: '4px', fontSize: '10.5px', overflowX: 'auto' }}>
                  {`Measured Status: HTTP ${liveResult.status} (${liveResult.durationMs} ms real)\n${liveResult.body}`}
                </pre>
              )}
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <Link href="/modules/introduction-to-apis" className="btn-secondary" style={{ minHeight: '30px', padding: '4px 10px', fontSize: '11px' }} onClick={() => markModuleComplete(1)}>
                  Module 1 Exercises
                </Link>
                <Link href="/playground" className="btn-secondary" style={{ minHeight: '30px', padding: '4px 10px', fontSize: '11px' }}>
                  API Playground
                </Link>
              </div>
            </div>
          </details>
        </aside>
      </div>
    </div>
  );
}
