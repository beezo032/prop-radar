export interface Property {
    id: string;
    address: string;
    city: string;
    state: string;
    county: string;
    opportunityType: string;
    openingBid: number;
    estimatedValue: number;
    saleDate: string;
    riskLevel: string;
    redemptionPeriod?: string | null;
    aiSummary: string;
    riskFlags: string[];
    ownerName?: string;
    parcelNumber?: string;
    sourceUrl?: string;
    taxYear?: number | null;
}
