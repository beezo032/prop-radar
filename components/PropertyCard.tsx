import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { formatMoney } from '../utils/formatMoney';
import { Property } from '../types/property';
import RiskBadge from './RiskBadge';

interface PropertyCardProps {
  property: Property;
  onPress?: (id: string) => void;
  onSave?: (id: string) => void;
  saved?: boolean;
}

const PropertyCard: React.FC<PropertyCardProps> = ({ property, onPress, onSave, saved = false }) => {
  return (
    <TouchableOpacity
      activeOpacity={onPress ? 0.85 : 1}
      onPress={() => onPress?.(property.id)}
      style={styles.card}
    >
      <Text style={styles.address}>{property.address}</Text>
      <Text style={styles.location}>{`${property.city}, ${property.state}`}</Text>
      <Text style={styles.type}>{property.opportunityType}</Text>
      <Text style={styles.bid}>Opening Bid: {formatMoney(property.openingBid)}</Text>
      <Text style={styles.value}>Estimated Value: {formatMoney(property.estimatedValue)}</Text>
      <Text style={styles.date}>Sale Date: {property.saleDate}</Text>
      <View style={styles.riskRow}>
        <Text style={styles.riskLabel}>Risk Level</Text>
        <RiskBadge riskLevel={property.riskLevel} />
      </View>
      {onSave && (
        <TouchableOpacity style={styles.saveButton} onPress={() => onSave(property.id)}>
          <Text style={styles.saveButtonText}>{saved ? 'Saved' : 'Save'}</Text>
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  address: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  location: {
    fontSize: 14,
    color: '#666',
  },
  type: {
    fontSize: 14,
    color: '#007BFF',
  },
  bid: {
    fontSize: 14,
    marginTop: 4,
  },
  value: {
    fontSize: 14,
    marginTop: 4,
  },
  date: {
    fontSize: 14,
    marginTop: 4,
  },
  riskRow: {
    alignItems: 'flex-start',
    gap: 6,
    marginTop: 8,
  },
  riskLabel: {
    color: '#555',
    fontSize: 13,
  },
  saveButton: {
    marginTop: 12,
    backgroundColor: '#007BFF',
    padding: 10,
    borderRadius: 5,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
});

export default PropertyCard;
