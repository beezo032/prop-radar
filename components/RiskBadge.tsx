import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface RiskBadgeProps {
  riskLevel: string;
}

const RiskBadge: React.FC<RiskBadgeProps> = ({ riskLevel }) => {
  const getBadgeStyle = () => {
    switch (riskLevel) {
      case 'High':
        return styles.highRisk;
      case 'Medium':
        return styles.mediumRisk;
      case 'Low':
        return styles.lowRisk;
      default:
        return styles.defaultRisk;
    }
  };

  return (
    <View style={[styles.badge, getBadgeStyle()]}>
      <Text style={styles.text}>{riskLevel}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    padding: 8,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  highRisk: {
    backgroundColor: 'red',
  },
  mediumRisk: {
    backgroundColor: 'orange',
  },
  lowRisk: {
    backgroundColor: 'green',
  },
  defaultRisk: {
    backgroundColor: 'gray',
  },
  text: {
    color: 'white',
    fontWeight: 'bold',
  },
});

export default RiskBadge;