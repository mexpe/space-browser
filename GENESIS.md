# Genesis 0.2
Independent browser lab. Twelve finite sites with known distances, initially unknown ore except site zero. Survey reveals deterministic deposits at execution, not during planning; the planner models survey as knowledge acquisition and replans after observation. Threat toggle is global, with local remembered risk; sites at risk >= 0.8 are avoided. Fuel reserve protects return trips. Idle caches unchanged state to avoid repeated searches. Bounded GOAP (400 pops per goal), 100 log entries. No backend, worker, autonomous pirates, reproduction or astronomical integration yet. Finite environment can still be exhausted. No measured scalability claims.

## 0.3 modular evolution
Tank, cargo, miner and engine upgrades affect fuel capacity, hold, extraction and travel fuel cost. Hull expansion unlocks module tiers up to S5. Credits pay for upgrades, with a reserve of four credits. Finite ore, fixed-price bootstrap market and global manual threat remain; station sales are permitted during threat. Station transformation, material production, reproduction and adaptive scheduling remain future work. Utility weights and costs are provisional.

## 0.4 industry
Industrial modules unlock from S1, shipyard from S3 with five manufactured parts. Refining consumes two ore and one credit; manufacturing consumes two materials and one credit. Fixed price external market remains. Investment reserves are heuristic. Frontier generates one new finite deposit candidate when accessible sites run out at station, up to 120 total IDs; exhausted sites are pruned from active memory. Warehouse/reactor are prerequisites, not physical storage/energy simulation. Shipyard cannot reproduce yet. No worker or server.

## 0.4.1 tactical planning
Utility goals use restricted GOAP action sets and incremental ore acquisition. Shipyard components are reserved from sales until installation. Budget exhaustion is distinguished from empty search and retried after 100 ticks. Strategic target is displayed; this is a heuristic hierarchy, not a general HTN engine. Drones remain future work.

## 0.4.2 project resources
Derived reservations protect ore, materials and parts at sale execution, including simulated GOAP actions. Fixed-price external purchases cost 6/18/45 credits respectively; procurement goals currently serve the shipyard only. Cash reserve is a planning target, not a hard lock on operating expenses. Project production gets priority over routine revenue; selected state changes invalidate pending plans. Planner reports cumulative expanded nodes and elapsed planning milliseconds. External market supply is unlimited in this prototype.

## 0.5 fleet prototype
Scheduled subordinate scout, miner and merchant roles share the parent inventory and deposits. One unit per role, costs 300/300/400 credits, heuristic construction thresholds. Scout extends frontier to 4096; miner extracts five units and delivers on a later event when parent is docked; merchant sells five ore at base price. No independent GOAP, fuel accounting, travel geometry or market purchases for drones yet. Global danger pauses fleet. Planner telemetry accumulation corrected.

## 0.6 organizational prototype
Fleet review every 100 ticks when docked; heuristic capacity demand, 12-unit cap, 500-credit construction buffer, miner upgrades up to level 3. Mining assignments are exclusive among traveling drones, distance determines trip delay, extraction happens on arrival, delivery when docked. Operating costs abstract fuel and maintenance; scout and merchant operations remain simplified. Revenue counts direct merchant sales only, not indirect mining value. No independent drone GOAP. Profit optimization and retirement remain future work.

## 0.7 station prototype
S5 may convert permanently to S6 with shipyard, 25k credits, two miners, one scout and 1000 delivered ore. Conversion costs 15k, preserves identity and fleet, disables travel and ship upgrades, adds 80 cargo capacity. Station infrastructure review every 200 ticks: storage, industry, trade and shipyard modules based on demand, with 10k cash buffer. Scheduled batch refining, manufacturing and sales coexist with tactical actions. Fleet cap 18–24 depending on shipyard infrastructure. Specialization reflects installed modules; military/science and independent offspring not implemented. Thresholds provisional.

## 0.7.1 modular foundation
Separate state types, primordial state factory and module/action catalog from the existing decision engine. Capability reporting is derived from state. Refining/manufacturing actions are registered only when installed; stationary entities omit travel actions. Existing progression rules and fleet/station scheduling remain for compatibility. No population, module removal or energy budget yet.

## 0.7.2
Adaptive replanning cadence: 1/2/4/12 ticks by hull class; threat changes, structural conversion and new survey signals wake the scheduler. Existing plans execute without cadence delay. Fleet and station operations retain their schedules. Telemetry counts new decision rounds and skipped ticks. Learning is not yet implemented.

## 0.7.3
Bounded individual learning: 32 goal profiles, 64 sampled episodes, exponentially smoothed action rewards, preference adjustment ±12 every 100 ticks, inactivity decay, deterministic 5% eligible exploration. Rewards are heuristic action outcomes, not full strategy profit. Observatory learning tab and JSON diagnostics. No forced evolution boost.

## 0.7.4
Learned exact GOAP sequences (2–8 actions), five completed observations, 16 skills and 32 candidates. Replay checks current action availability, goal satisfaction and inventory-valued economic delta. No speculative state mutation. Rewards now use cash plus inventory value for ordinary actions. Exact site IDs are retained; no generalized skills yet. Observatory skill library.

## 0.7.5
Travel IDs abstracted into a site parameter in learned sequences. Replay binds up to four known productive safe sites, nearest first, and validates all actions and the goal. Generalization and validation counters exposed. Other parameter types and skill composition remain future work.
