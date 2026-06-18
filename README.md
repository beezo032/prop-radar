# PropRadar

## Overview
PropRadar is a mobile-first real estate opportunity app designed to help users discover hidden property deals such as tax liens, foreclosure auctions, distressed properties, vacant land, and sheriff sales. The app aims to provide a clean and beginner-friendly interface for users to explore off-market real estate opportunities.

This repository is the public portfolio version of the project. It includes the Expo/React Native source, local API and data-sync scripts, sanitized demo data, and a static GitHub Pages build in `docs/`.

## Features
- **Home Screen**: Displays featured opportunity cards, quick stats, and a button to explore deals.
- **Search Screen**: Lists mock property opportunities with filter chips for various property types and a search bar.
- **Saved Deals**: Persists saved deals and notes in browser/local device storage.
- **Property Detail Page**: Provides detailed information about each property, including address, opportunity type, opening bid, estimated value, and more.
- **User Profile**: Contains a beginner mode toggle and placeholders for subscription options, saved counties, and alerts.
- **Local API Mode**: Can read scraper JSON exports locally through `npm run api`.
- **Public Demo Mode**: Exports a sanitized GitHub Pages build with no private scraper records.

## Tech Stack
- **Framework**: Expo
- **Language**: TypeScript
- **Library**: React Native

## Project Structure
```
prop-radar
├── App.tsx
├── components
│   ├── PropertyCard.tsx
│   ├── FilterChip.tsx
│   ├── RiskBadge.tsx
│   └── StatBox.tsx
├── data
│   ├── appProperties.ts
│   ├── mockProperties.ts
│   └── scraperProperties.ts
├── scripts
│   └── syncScraperData.js
├── types
│   └── property.ts
├── utils
│   └── formatMoney.ts
├── package.json
├── tsconfig.json
├── app.json
├── babel.config.js
└── README.md
```

## Getting Started
1. **Open the app folder**:
   ```bash
   cd prop-radar
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Run the app**:
   ```bash
   npm start
   ```

4. **Run on web**:
   ```bash
   npm run web
   ```

5. **Run the local API**:
   ```bash
   npm run api
   ```

   The API serves scraper-backed property data at:

   ```text
   http://localhost:3001/api/properties
   ```

## Data
The public repository keeps `data/scraperProperties.ts` as an empty safe placeholder. If that generated file is empty, the app falls back to `data/mockProperties.ts`.

The app fetches live data from the local API when it is running. To refresh the generated static fallback from the scraper JSON exports:

```bash
npm run sync:scraper
```

Private scraper exports and generated records should stay local. Do not commit raw scraper data, `.env` files, logs, local databases, or generated owner/parcel/source records.

## Public GitHub Pages Build
Use the public export when publishing the app as a static GitHub Pages site:

```bash
npm run export:public
```

This writes a public-safe build to `public-page`. The public build uses sanitized demo properties, skips the local scraper API, temporarily excludes generated scraper records during bundling, and removes source maps from the published output.

For this portfolio repository, the sanitized static build is copied into `docs/` so GitHub Pages can serve it from the `main` branch using the `/docs` folder.

Keep local scraper exports, databases, logs, `.env` files, `node_modules`, and raw `taxlienscraper/data` files private.

The mock fallback includes properties from:
- Georgia
- South Carolina
- Florida
- Texas
- Arizona

Each property includes:
- id
- address
- city
- state
- county
- opportunityType
- openingBid
- estimatedValue
- saleDate
- riskLevel
- redemptionPeriod
- aiSummary
- riskFlags

## Future Enhancements
- Implement backend services for real data.
- Replace generated static scraper data with a live API.
- Add user authentication and payment processing.
- Integrate scheduled scraping for near-real-time data.

## License
This project is licensed under the MIT License.
