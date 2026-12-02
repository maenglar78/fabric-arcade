# Blackout Milano — Golden 500

An English, single-player Microsoft Fabric decision game. Keep Milano running
through five rounds, each with three strategies:

1. **The Data Storm** — ingestion, retention and operational reads.
2. **Phantom Blackout** — trustworthy diagnosis.
3. **Recovery Under Pressure** — dependencies and orchestration.
4. **The Last Megawatts** — energy allocation objectives.
5. **Ninety Seconds** — bounded automation and human authorization.

Enter the Control Room, read the scene, select **Make a decision**, then choose
an option. Decisions reveal their consequences, requirement comparisons,
Fabric architecture and compute/storage trade-offs. The optional timer starts
only with **Resume**; analysis pauses it. New sessions require confirmation.
Progress is held in memory and resets on reload.

The original fifteen-option score matrix, indicators and four final ranks are
preserved. The best path is **B / C / A / C / B = 500 / 500**.

## Synthetic, independent gameplay

All scenario data and metrics are explicitly synthetic. The charts are
illustrative, not measured Fabric utilization, live grid telemetry, cost
estimates or predictions. Compute profiles retain twelve ten-second samples,
aggregated into thirty-second utilization timepoints against an F32 reference.
Storage uses explicit per-dataset volume and retention assumptions, independent
of CU. No additional workload execution, evidence query or live data connection
is required to play.

Prepared evidence items can be explored separately from the installed
instructions notebook. They do not gate decisions or scoring.

The production entry point contains only this game. Historical alternative
source files remain in the repository but are not imported by the shipped app.

## Sources and generation

- `packages/frontend/src/round-stories.ts`: English scenes and decision text.
- `packages/frontend/src/teaching.ts`: item responsibilities and explanations.
- `packages/frontend/src/capacity-model.ts`: compute/storage calculations.
- `scripts/product-content.json`: complete English engine content and finales.
- `scripts/sync_game.py`: preserves the shared engine matrix and identifiers,
  applies complete English product content, and copies the existing Judge.
- `scripts/architecture-model.mjs`: authoritative labels and structure for all
  fifteen diagrams. Regenerate with `npm run diagrams:build`; do not edit SVGs.

## Local checks

Run serially from this directory:

```powershell
npm run typecheck
npm run build
npm run lint
npm test
npm run validate:visual
```

The deployable output is `packages/frontend/dist`. Build and typecheck are
separate gates. The app preserves protected assets, dynamic authentication,
the provider and `AuthGate`; local gameplay never bypasses sign-in.

For a portable release, supply empty process-environment overrides for
`VITE_RAYFIN_API_URL`, `VITE_RAYFIN_PUBLISHABLE_KEY`,
`VITE_FABRIC_WORKSPACE_ID`, `VITE_FABRIC_ITEM_ID`,
`VITE_FABRIC_PORTAL_URL` and `VITE_FABRIC_TENANT_ID`. The installer supplies
the target-specific `/rayfin.config.json`; do not package a development
workspace configuration. After generation/typecheck, an
`npm_config_ignore_scripts=true` build can skip the environment-writing
prebuild hook without modifying local deployment environment files.

Deployment and final hosted-browser validation are separate, explicitly
authorized operations.
