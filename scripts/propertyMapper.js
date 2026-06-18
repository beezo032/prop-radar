const fs = require('fs');
const path = require('path');

function asNumber(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function asString(value, fallback = '') {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

function titleCase(value) {
  return value
    .toLowerCase()
    .split(/\s+/)
    .map(part => part ? part[0].toUpperCase() + part.slice(1) : part)
    .join(' ');
}

function riskLevelFor(lienAmount) {
  if (lienAmount >= 50000) return 'High';
  if (lienAmount >= 25000) return 'Medium';
  return 'Low';
}

function mapLienToProperty(record) {
  const lienAmount = asNumber(record.lien_amount);
  const city = asString(record.property_city, 'Unknown City');
  const state = asString(record.property_state, asString(record.state, ''));
  const county = asString(record.county, 'Unknown County');
  const status = asString(record.lien_status, 'active');
  const taxYear = record.tax_year == null ? null : asNumber(record.tax_year, null);
  const parcelNumber = asString(record.parcel_number);
  const ownerName = asString(record.owner_name);
  const sourceUrl = asString(record.source_url);

  const riskFlags = [
    `Lien status: ${titleCase(status)}`,
    taxYear ? `Tax year: ${taxYear}` : '',
    parcelNumber ? 'Parcel available' : 'Parcel unavailable',
  ].filter(Boolean);

  return {
    id: asString(record.lien_id, `${state}-${county}-${record.property_address}`).replace(/\s+/g, '-'),
    address: asString(record.property_address, 'Address unavailable'),
    city,
    state,
    county,
    opportunityType: 'Tax Lien',
    openingBid: lienAmount,
    estimatedValue: Math.round(lienAmount * 4),
    saleDate: asString(record.lien_date, 'TBD'),
    riskLevel: riskLevelFor(lienAmount),
    redemptionPeriod: 'Varies by jurisdiction',
    aiSummary: `Tax lien record in ${county}, ${state}. Lien amount is ${new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(lienAmount)}${ownerName ? ` for owner ${ownerName}` : ''}. Confirm redemption rules, auction status, and payoff details with the county before bidding.`,
    riskFlags,
    ownerName,
    parcelNumber,
    sourceUrl,
    taxYear,
  };
}

function extractRecords(json) {
  if (Array.isArray(json)) {
    return json.flatMap(item => Array.isArray(item?.data) ? item.data : item);
  }

  if (Array.isArray(json?.data)) {
    return json.data;
  }

  return [];
}

function loadPropertiesFromJsonDir(scraperJsonDir) {
  if (!fs.existsSync(scraperJsonDir)) {
    return { properties: [], sourceFiles: [], latestSourceUpdatedAt: null };
  }

  const files = fs.readdirSync(scraperJsonDir)
    .filter(file => file.endsWith('.json'))
    .sort();

  const recordsById = new Map();
  let latestSourceUpdatedAt = null;

  for (const file of files) {
    const filePath = path.join(scraperJsonDir, file);
    const stat = fs.statSync(filePath);
    const modifiedAt = stat.mtime.toISOString();
    latestSourceUpdatedAt = latestSourceUpdatedAt && latestSourceUpdatedAt > modifiedAt
      ? latestSourceUpdatedAt
      : modifiedAt;

    const json = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    const records = extractRecords(json);

    for (const record of records) {
      const property = mapLienToProperty(record);
      recordsById.set(property.id, property);
    }
  }

  const properties = Array.from(recordsById.values())
    .sort((a, b) => `${a.state}-${a.county}-${a.address}`.localeCompare(`${b.state}-${b.county}-${b.address}`));

  return {
    properties,
    sourceFiles: files,
    latestSourceUpdatedAt,
  };
}

module.exports = {
  loadPropertiesFromJsonDir,
  mapLienToProperty,
};
