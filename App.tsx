import React, { useEffect, useState } from 'react';
import { Button, FlatList, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import FilterChip from './components/FilterChip';
import PropertyCard from './components/PropertyCard';
import RiskBadge from './components/RiskBadge';
import StatBox from './components/StatBox';
import { appProperties } from './data/appProperties';
import { Property } from './types/property';
import { readJson, writeJson } from './utils/localPersistence';
import { formatMoney } from './utils/formatMoney';

type ScreenName = 'home' | 'search' | 'saved' | 'profile' | 'detail';
interface ApiMetadata {
  count?: number;
  latestSourceUpdatedAt?: string | null;
  servedAt?: string;
  source?: string;
}

const SAVED_DEALS_KEY = 'propRadar.savedDealIds';
const PROPERTY_NOTES_KEY = 'propRadar.propertyNotes';
const API_BASE_URL = 'http://localhost:3001';
const USE_PUBLIC_DEMO = process.env.EXPO_PUBLIC_SAFE_PUBLIC === 'true';

const propertyTypes = ['Tax Lien', 'Foreclosure', 'Vacant Land', 'Sheriff Sale', 'Distressed'];

export default function App() {
  const [screen, setScreen] = useState<ScreenName>('home');
  const [selectedPropertyId, setSelectedPropertyId] = useState<string | null>(null);
  const [properties, setProperties] = useState<Property[]>(appProperties);
  const [savedIds, setSavedIds] = useState<string[]>(() => readJson<string[]>(SAVED_DEALS_KEY, []));
  const [notes, setNotes] = useState<Record<string, string>>(() => readJson<Record<string, string>>(PROPERTY_NOTES_KEY, {}));
  const [apiMetadata, setApiMetadata] = useState<ApiMetadata | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  useEffect(() => {
    writeJson(SAVED_DEALS_KEY, savedIds);
  }, [savedIds]);

  useEffect(() => {
    writeJson(PROPERTY_NOTES_KEY, notes);
  }, [notes]);

  const refreshProperties = async () => {
    if (USE_PUBLIC_DEMO) {
      setProperties(appProperties);
      setApiMetadata({
        count: appProperties.length,
        source: 'public-safe demo data',
        servedAt: new Date().toISOString(),
      });
      setApiError(null);
      return;
    }

    setIsRefreshing(true);
    setApiError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/api/properties`);

      if (!response.ok) {
        throw new Error(`API returned ${response.status}`);
      }

      const payload = await response.json() as { data?: Property[]; metadata?: ApiMetadata };

      if (!Array.isArray(payload.data)) {
        throw new Error('API response did not include a property list');
      }

      setProperties(payload.data.length > 0 ? payload.data : appProperties);
      setApiMetadata(payload.metadata ?? null);
    } catch (error) {
      setApiError(error instanceof Error ? error.message : 'Unable to load API data');
      setProperties(current => current.length > 0 ? current : appProperties);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    refreshProperties();
  }, []);

  const selectedProperty = properties.find(property => property.id === selectedPropertyId);
  const savedDeals = properties.filter(property => savedIds.includes(property.id));

  const openProperty = (id: string) => {
    setSelectedPropertyId(id);
    setScreen('detail');
  };

  const toggleDeal = (id: string) => {
    setSavedIds(current =>
      current.includes(id)
        ? current.filter(savedId => savedId !== id)
        : [...current, id]
    );
  };

  const removeDeal = (id: string) => {
    setSavedIds(current => current.filter(savedId => savedId !== id));
  };

  const isSaved = (id: string) => savedIds.includes(id);

  return (
    <View style={styles.app}>
      <View style={styles.nav}>
        <Button title="Home" onPress={() => setScreen('home')} />
        <Button title="Search" onPress={() => setScreen('search')} />
        <Button title="Saved" onPress={() => setScreen('saved')} />
        <Button title="Profile" onPress={() => setScreen('profile')} />
      </View>

      {screen === 'home' && (
        <HomeScreen
          apiError={apiError}
          apiMetadata={apiMetadata}
          isSaved={isSaved}
          isRefreshing={isRefreshing}
          onOpenProperty={openProperty}
          onRefresh={refreshProperties}
          onSave={toggleDeal}
          onSearch={() => setScreen('search')}
          onSaved={() => setScreen('saved')}
          onProfile={() => setScreen('profile')}
          properties={properties}
        />
      )}
      {screen === 'search' && (
        <SearchScreen isSaved={isSaved} onOpenProperty={openProperty} onSave={toggleDeal} properties={properties} />
      )}
      {screen === 'saved' && (
        <SavedScreen deals={savedDeals} onOpenProperty={openProperty} onRemove={removeDeal} />
      )}
      {screen === 'profile' && <ProfileScreen />}
      {screen === 'detail' && selectedProperty && (
        <PropertyDetail
          property={selectedProperty}
          isSaved={isSaved(selectedProperty.id)}
          note={notes[selectedProperty.id] ?? ''}
          onBack={() => setScreen('search')}
          onNoteChange={note => setNotes(current => ({ ...current, [selectedProperty.id]: note }))}
          onSave={() => toggleDeal(selectedProperty.id)}
        />
      )}
    </View>
  );
}

function HomeScreen({
  apiError,
  apiMetadata,
  isSaved,
  isRefreshing,
  onOpenProperty,
  onProfile,
  onRefresh,
  onSave,
  onSaved,
  onSearch,
  properties,
}: {
  apiError: string | null;
  apiMetadata: ApiMetadata | null;
  isSaved: (id: string) => boolean;
  isRefreshing: boolean;
  onOpenProperty: (id: string) => void;
  onProfile: () => void;
  onRefresh: () => void;
  onSave: (id: string) => void;
  onSaved: () => void;
  onSearch: () => void;
  properties: Property[];
}) {
  const featuredProperties = properties.slice(0, 5);
  const updatedAt = apiMetadata?.latestSourceUpdatedAt ?? apiMetadata?.servedAt;

  return (
    <ScrollView>
      <View style={styles.container}>
        <Text style={styles.title}>PropRadar</Text>
        <Text style={styles.subtitle}>Find hidden property opportunities before the crowd.</Text>
        <View style={styles.refreshRow}>
          <Button title={isRefreshing ? 'Refreshing...' : 'Refresh Data'} onPress={onRefresh} disabled={isRefreshing} />
          <Text style={styles.refreshText}>
            {USE_PUBLIC_DEMO ? 'Public demo: sensitive scraper data is not included.' : apiError ? `Using fallback data: ${apiError}` : updatedAt ? `Last updated: ${new Date(updatedAt).toLocaleString()}` : 'Loading live scraper data...'}
          </Text>
        </View>

        <View style={styles.stats}>
          <StatBox label="Deals" value={properties.length} />
          <StatBox label="States" value={new Set(properties.map(property => property.state)).size} />
          <StatBox label="Counties" value={new Set(properties.map(property => property.county)).size} />
        </View>

        <Text style={styles.sectionTitle}>Featured Opportunities</Text>
        {featuredProperties.map(property => (
          <PropertyCard
            key={property.id}
            property={property}
            onPress={onOpenProperty}
            onSave={onSave}
            saved={isSaved(property.id)}
          />
        ))}

        <Button title="Explore Deals" onPress={onSearch} />
        <Button title="Saved Deals" onPress={onSaved} />
        <Button title="Profile" onPress={onProfile} />
      </View>
    </ScrollView>
  );
}

function SearchScreen({
  isSaved,
  onOpenProperty,
  onSave,
  properties,
}: {
  isSaved: (id: string) => boolean;
  onOpenProperty: (id: string) => void;
  onSave: (id: string) => void;
  properties: Property[];
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFilters, setSelectedFilters] = useState<string[]>([]);

  const filteredProperties = properties.filter(property => {
    const searchValue = `${property.address} ${property.city} ${property.county} ${property.state}`.toLowerCase();
    const matchesSearchTerm = searchValue.includes(searchTerm.toLowerCase());
    const matchesFilter = selectedFilters.length === 0 || selectedFilters.includes(property.opportunityType);
    return matchesSearchTerm && matchesFilter;
  });

  const toggleFilter = (filter: string) => {
    setSelectedFilters(current =>
      current.includes(filter) ? current.filter(item => item !== filter) : [...current, filter]
    );
  };

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.searchBar}
        placeholder="Search properties..."
        value={searchTerm}
        onChangeText={setSearchTerm}
      />
      <View style={styles.filterContainer}>
        {propertyTypes.map(type => (
          <FilterChip
            key={type}
            label={type}
            selected={selectedFilters.includes(type)}
            onPress={() => toggleFilter(type)}
          />
        ))}
      </View>
      <FlatList
        data={filteredProperties}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <PropertyCard
            property={item}
            onPress={onOpenProperty}
            onSave={onSave}
            saved={isSaved(item.id)}
          />
        )}
      />
    </View>
  );
}

function SavedScreen({
  deals,
  onOpenProperty,
  onRemove,
}: {
  deals: Property[];
  onOpenProperty: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  return (
    <View style={styles.container}>
      {deals.length === 0 ? (
        <Text style={styles.emptyMessage}>No saved deals yet.</Text>
      ) : (
        <FlatList
          data={deals}
          keyExtractor={item => item.id}
          renderItem={({ item }) => (
            <PropertyCard property={item} onPress={onOpenProperty} onSave={onRemove} saved />
          )}
        />
      )}
    </View>
  );
}

function ProfileScreen() {
  const [isBeginnerMode, setIsBeginnerMode] = useState(false);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>User Profile</Text>
      <View style={styles.setting}>
        <Text style={styles.label}>Beginner Mode</Text>
        <Switch value={isBeginnerMode} onValueChange={setIsBeginnerMode} />
      </View>
      <View style={styles.setting}>
        <Text style={styles.label}>Subscription</Text>
        <Text style={styles.placeholder}>Subscription details will be here.</Text>
      </View>
      <View style={styles.setting}>
        <Text style={styles.label}>Saved Counties</Text>
        <Text style={styles.placeholder}>List of saved counties will be here.</Text>
      </View>
      <View style={styles.setting}>
        <Text style={styles.label}>Alerts</Text>
        <Text style={styles.placeholder}>Alert settings will be here.</Text>
      </View>
    </View>
  );
}

function PropertyDetail({
  isSaved,
  note,
  onBack,
  onNoteChange,
  onSave,
  property,
}: {
  isSaved: boolean;
  note: string;
  onBack: () => void;
  onNoteChange: (note: string) => void;
  onSave: () => void;
  property: Property;
}) {
  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>{property.address}</Text>
      <Text>{property.city}, {property.state}</Text>
      <Text style={styles.propertyType}>{property.opportunityType}</Text>
      <RiskBadge riskLevel={property.riskLevel} />
      <Text>Opening Bid: {formatMoney(property.openingBid)}</Text>
      <Text>Estimated Value: {formatMoney(property.estimatedValue)}</Text>
      <Text>County: {property.county}</Text>
      {!USE_PUBLIC_DEMO && property.ownerName && <Text>Owner: {property.ownerName}</Text>}
      {!USE_PUBLIC_DEMO && property.parcelNumber && <Text>Parcel: {property.parcelNumber}</Text>}
      <Text>Sale Date: {property.saleDate}</Text>
      {property.taxYear && <Text>Tax Year: {property.taxYear}</Text>}
      {property.redemptionPeriod && <Text>Redemption Period: {property.redemptionPeriod}</Text>}
      {!USE_PUBLIC_DEMO && property.sourceUrl && <Text>Source: {property.sourceUrl}</Text>}
      <Text style={styles.summary}>{property.aiSummary}</Text>
      <Text style={styles.riskFlags}>Risk Flags: {property.riskFlags.join(', ')}</Text>
      <Text>Notes:</Text>
      <TextInput
        style={styles.notesInput}
        multiline
        placeholder="Add your notes here..."
        value={note}
        onChangeText={onNoteChange}
      />
      <Button title={isSaved ? 'Remove Saved Property' : 'Save Property'} onPress={onSave} />
      <Button title="Back to Search" onPress={onBack} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  app: {
    backgroundColor: '#f5f7fb',
    flex: 1,
  },
  nav: {
    backgroundColor: '#fff',
    borderBottomColor: '#ddd',
    borderBottomWidth: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    padding: 10,
  },
  container: {
    flex: 1,
    padding: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  subtitle: {
    color: 'gray',
    fontSize: 16,
    marginBottom: 16,
  },
  stats: {
    flexDirection: 'row',
    marginHorizontal: -5,
  },
  refreshRow: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 12,
  },
  refreshText: {
    color: '#555',
  },
  sectionTitle: {
    fontSize: 20,
    marginVertical: 16,
  },
  searchBar: {
    borderColor: '#ccc',
    borderRadius: 8,
    borderWidth: 1,
    height: 40,
    marginBottom: 16,
    paddingHorizontal: 10,
  },
  filterContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
  },
  emptyMessage: {
    color: '#888',
    fontSize: 18,
    marginTop: 20,
    textAlign: 'center',
  },
  setting: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  label: {
    fontSize: 18,
  },
  placeholder: {
    color: '#888',
  },
  propertyType: {
    color: '#555',
    fontSize: 18,
    marginBottom: 8,
  },
  summary: {
    fontStyle: 'italic',
    marginVertical: 12,
  },
  riskFlags: {
    color: 'red',
    marginVertical: 12,
  },
  notesInput: {
    borderColor: '#ddd',
    borderRadius: 8,
    borderWidth: 1,
    minHeight: 90,
    padding: 10,
    textAlignVertical: 'top',
  },
});
