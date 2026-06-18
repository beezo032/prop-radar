import { mockProperties } from './mockProperties';
import { publicProperties } from './publicProperties';
import { scraperProperties } from './scraperProperties';
import { Property } from '../types/property';

const usePublicDemoData = process.env.EXPO_PUBLIC_SAFE_PUBLIC === 'true';

export const appProperties: Property[] = usePublicDemoData
  ? publicProperties
  : scraperProperties.length > 0
    ? scraperProperties
    : mockProperties;
